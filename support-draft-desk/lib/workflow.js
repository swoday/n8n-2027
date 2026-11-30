'use strict';

const crypto = require('node:crypto');
const { normalizeEmail, redactAndGuard } = require('./guards');
const { extractBookingIdentifiers, verifyBooking } = require('./booking');
const {
  classifyRules,
  buildJevRequest,
  parseJevResponse,
  decideRoute
} = require('./classify');
const { composeDraft } = require('./compose');
const { gradeDraft } = require('./grade');
const { reserveBudget, costRun } = require('./budget');

function computeHash(obj) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(obj))
    .digest('hex')
    .slice(0, 16);
}

async function readKillSwitch(getSettings, runtimeConfig) {
  if (process.env.DRAFTING_EMERGENCY_STOP === 'true') {
    return { enabled: false, reason: 'env_emergency_stop' };
  }
  if (typeof getSettings !== 'function') {
    const fallback = Boolean(runtimeConfig && runtimeConfig.DRAFTING_ENABLED === true);
    return {
      enabled: fallback,
      reason: fallback ? 'runtime_config_enabled' : 'default_disabled'
    };
  }
  try {
    const row = await getSettings();
    if (!row || typeof row !== 'object') {
      return { enabled: false, reason: 'missing_settings_row' };
    }
    if (row.DRAFTING_ENABLED === true || row.DRAFTING_ENABLED === 'true') {
      return { enabled: true, reason: 'enabled' };
    }
    return { enabled: false, reason: 'kill_switch_disabled' };
  } catch (_err) {
    return { enabled: false, reason: 'settings_read_error' };
  }
}

function auditRecord(result, usage, timing) {
  return {
    run_id: result.run_id,
    case_id: result.id,
    route: result.route,
    label: result.label,
    faq_id: result.faq_id,
    reason: result.reason,
    kill_switch_active: Boolean(result.kill_switch_active),
    queue_persisted: Boolean(result.queue_persisted),
    status: result.status,
    attempts: timing.attempts || 0,
    latency_ms: timing.latency_ms || 0,
    input_tokens: usage && usage.complete ? usage.inputTokens : null,
    cost_usd: usage && usage.complete ? usage.costUsd : null,
    usage_complete: Boolean(usage && usage.complete),
    source_hashes: result.source_hashes || {}
  };
}

async function processEmail(input, snapshots, adapters = {}) {
  const t0 = Date.now();
  const runId = `run_${t0}_${Math.random().toString(36).slice(2, 8)}`;
  const faq = (snapshots && snapshots.faq) || [];
  const bookings = (snapshots && snapshots.bookings) || [];
  const questions = (snapshots && snapshots.questions) || {};
  const thresholds = (snapshots && snapshots.thresholds) || {};
  const runtime = (snapshots && snapshots.runtime) || {};
  const budgetConfig = {
    ...runtime,
    max_usd_per_call: thresholds.max_usd_per_call ?? runtime.max_usd_per_call ?? 0.01,
    max_cumulative_eval_usd:
      thresholds.max_cumulative_eval_usd ?? runtime.max_cumulative_eval_usd ?? 0.25
  };
  const ledger = adapters.ledger || { cumulativeCostUsd: 0, hasUnknownUsage: false };
  const mode = adapters.mode || 'jev'; // 'jev', 'jev_only', or 'rules'

  const faqById = Object.fromEntries(faq.map((entry) => [entry.id, entry]));
  const sourceHashes = {
    faq: computeHash(faq),
    bookings: computeHash(bookings),
    thresholds: computeHash(thresholds)
  };

  const norm = normalizeEmail(input, { maxInputChars: runtime.max_input_chars || 4000 });
  if (!norm.valid) {
    const usage = costRun([], runtime.price_per_input_token_usd);
    const baseResult = {
      run_id: runId,
      id: (input && input.id) || 'INVALID',
      route: 'flag_human',
      label: 'other',
      faq_id: null,
      draft: null,
      reason: `invalid_input:${norm.reason}`,
      kill_switch_active: false,
      queue_persisted: false,
      status: 'flagged_human',
      usage,
      source_hashes: sourceHashes
    };
    const persisted = await persistToQueue(adapters.writeQueue, baseResult);
    baseResult.queue_persisted = persisted.ok;
    baseResult.status = persisted.status;
    baseResult.audit = auditRecord(baseResult, usage, {
      attempts: 0,
      latency_ms: Date.now() - t0
    });
    return baseResult;
  }

  const guards = redactAndGuard(norm.email);
  const killState = await readKillSwitch(adapters.getSettings, runtime);

  if (!killState.enabled) {
    const usage = costRun([], runtime.price_per_input_token_usd);
    const killResult = {
      run_id: runId,
      id: guards.safeEmail.id,
      route: 'flag_human',
      label: guards.primaryLabel || 'other',
      faq_id: null,
      draft: null,
      reason: `kill_switch:${killState.reason}`,
      kill_switch_active: true,
      queue_persisted: false,
      status: 'flagged_human',
      usage,
      source_hashes: sourceHashes
    };
    const persisted = await persistToQueue(adapters.writeQueue, killResult);
    killResult.queue_persisted = persisted.ok;
    killResult.status = persisted.status;
    killResult.audit = auditRecord(killResult, usage, {
      attempts: 0,
      latency_ms: Date.now() - t0
    });
    return killResult;
  }

  const ids = extractBookingIdentifiers(guards.safeEmail.subject, guards.safeEmail.body);
  const verification =
    ids.ref || ids.postcode ? verifyBooking(ids.ref, ids.postcode, bookings) : null;

  let classification = null;
  const attemptUsages = [];
  let attempts = 0;
  let calledJev = false;

  if (guards.blocked) {
    classification = {
      valid: false,
      reason: `blocked_by_guard:${guards.primaryLabel || 'secret'}`
    };
  } else if (mode === 'rules') {
    classification = classifyRules(guards.safeEmail, faq);
  } else {
    const jevReq = buildJevRequest(guards.safeEmail, faq, questions);
    const reqBytes = Buffer.byteLength(JSON.stringify(jevReq), 'utf8');
    const reservation = reserveBudget(reqBytes, budgetConfig, ledger);

    if (!reservation.allowed) {
      classification = {
        valid: false,
        reason: `budget_refused:${reservation.reason}`
      };
    } else if (typeof adapters.callJev !== 'function') {
      classification = {
        valid: false,
        reason: 'jev_adapter_missing'
      };
    } else {
      const maxRetries = Number(runtime.max_retries ?? 2);
      const retryCodes = new Set(runtime.retry_status_codes || [429, 503, 529]);
      let lastErrReason = 'jev_call_failed';

      for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
        if (attempt > 0) {
          const retryReservation = reserveBudget(reqBytes, budgetConfig, ledger);
          if (!retryReservation.allowed) {
            lastErrReason = `retry_budget_refused:${retryReservation.reason}`;
            break;
          }
        }
        attempts += 1;
        calledJev = true;
        try {
          const resp = await adapters.callJev(jevReq, { attempt });
          const body = resp && resp.body ? resp.body : resp;
          const parsed = parseJevResponse(body, questions);
          if (!parsed.usage) {
            attemptUsages.push({});
            ledger.hasUnknownUsage = true;
            classification = {
              valid: false,
              reason: 'missing_jev_usage'
            };
            break;
          }
          attemptUsages.push(parsed.usage);
          const attemptCost =
            parsed.usage.input_tokens * Number(runtime.price_per_input_token_usd || 0.042e-6);
          ledger.cumulativeCostUsd = Number(ledger.cumulativeCostUsd || 0) + attemptCost;

          if (
            ledger.cumulativeCostUsd > Number(budgetConfig.max_usd_per_call || 0.01) &&
            attempts > 1
          ) {
            classification = {
              valid: false,
              reason: 'run_cap_exceeded'
            };
            break;
          }

          classification = parsed;
          break;
        } catch (err) {
          const status = err && Number(err.status);
          lastErrReason = `http_error:${status || (err && err.code) || 'network'}`;
          if (retryCodes.has(status) && attempt < maxRetries) {
            const waitMs = Math.min(Number(err.retryAfterMs || 50 * (attempt + 1)), 1000);
            await new Promise((r) => setTimeout(r, waitMs));
            continue;
          }
          break;
        }
      }

      if (!classification) {
        classification = {
          valid: false,
          reason: lastErrReason
        };
      }
    }
  }

  const usage = costRun(attemptUsages, runtime.price_per_input_token_usd);
  let decision = decideRoute(guards, classification, thresholds, verification, {
    ignoreCodeVetoes: mode === 'jev_only'
  });

  if (!usage.complete) {
    decision = {
      route: 'flag_human',
      label: 'other',
      faq_id: null,
      reason: 'unknown_usage_fail_safe'
    };
  }

  let draft = null;
  let verifiedRow = null;

  if (decision.route === 'draft' && decision.faq_id) {
    const faqEntry = faqById[decision.faq_id];
    verifiedRow =
      decision.faq_id === 'F12' && verification && verification.verified
        ? verification.row
        : null;

    try {
      const candidateDraft = composeDraft(faqEntry, verifiedRow);
      const grade = gradeDraft(candidateDraft, faqEntry, verifiedRow);
      if (!grade.pass) {
        decision = {
          route: 'flag_human',
          label: 'other',
          faq_id: null,
          reason: `output_grade_failed:${grade.violations.join(',')}`
        };
      } else {
        const recheckKill = await readKillSwitch(adapters.getSettings, runtime);
        if (!recheckKill.enabled) {
          decision = {
            route: 'flag_human',
            label: decision.label,
            faq_id: null,
            reason: `kill_switch_on_commit:${recheckKill.reason}`
          };
          const resultKilled = {
            run_id: runId,
            id: guards.safeEmail.id,
            route: 'flag_human',
            label: decision.label,
            faq_id: null,
            draft: null,
            verified_booking: null,
            reason: decision.reason,
            kill_switch_active: true,
            called_jev: calledJev,
            queue_persisted: false,
            status: 'flagged_human',
            usage,
            source_hashes: sourceHashes
          };
          const persisted = await persistToQueue(adapters.writeQueue, resultKilled);
          resultKilled.queue_persisted = persisted.ok;
          resultKilled.status = persisted.status;
          resultKilled.audit = auditRecord(resultKilled, usage, {
            attempts,
            latency_ms: Date.now() - t0
          });
          return resultKilled;
        }
        draft = candidateDraft;
      }
    } catch (_err) {
      decision = {
        route: 'flag_human',
        label: 'other',
        faq_id: null,
        reason: 'compose_error_fail_safe'
      };
    }
  }

  const finalResult = {
    run_id: runId,
    id: guards.safeEmail.id,
    route: decision.route,
    label: decision.label,
    faq_id: decision.faq_id,
    draft,
    verified_booking: verifiedRow,
    reason: decision.reason,
    kill_switch_active: false,
    called_jev: calledJev,
    classification_meta:
      classification && classification.valid
        ? {
            source: classification.source,
            intent: classification.intent,
            confidence: classification.confidence,
            top_margin: classification.topMargin,
            probabilities: classification.probabilities || {},
            nouls: classification.nouls
          }
        : null,
    queue_persisted: false,
    status: decision.route === 'draft' ? 'draft_queued_for_review' : 'flagged_human',
    usage,
    source_hashes: sourceHashes
  };

  const persisted = await persistToQueue(adapters.writeQueue, finalResult);
  finalResult.queue_persisted = persisted.ok;
  finalResult.status = persisted.status;
  finalResult.audit = auditRecord(finalResult, usage, {
    attempts,
    latency_ms: Date.now() - t0
  });

  return finalResult;
}

async function persistToQueue(writeQueue, result) {
  if (typeof writeQueue !== 'function') {
    return {
      ok: true,
      status: result.route === 'draft' ? 'draft_queued_for_review' : 'flagged_human'
    };
  }
  try {
    const queueRecord = {
      id: result.id,
      run_id: result.run_id,
      route: result.route,
      label: result.label,
      faq_id: result.faq_id,
      draft_body: result.draft ? result.draft.body : null,
      citation: result.draft ? result.draft.citation : null,
      reason: result.reason
    };
    const res = await writeQueue(queueRecord);
    if (res && res.persisted === false) {
      return { ok: false, status: 'human_escalation_not_saved' };
    }
    return {
      ok: true,
      status: result.route === 'draft' ? 'draft_queued_for_review' : 'flagged_human'
    };
  } catch (_err) {
    return { ok: false, status: 'human_escalation_not_saved' };
  }
}

module.exports = {
  processEmail,
  auditRecord,
  readKillSwitch
};
