'use strict';

const crypto = require('node:crypto');
const { DEFAULT_MANIFEST, computeTranscriptHash, isKillSwitchEnabled, normaliseInput } = require('./input');
const {
  DEFAULT_REQUEST_RULES,
  extractEvidence,
  findMatchingAlias,
  mentionsItem,
  isRejectedText,
  isAmbiguousText,
  isAffirmativeText
} = require('./evidence');
const {
  PINNED_JEV_MODEL,
  JEV_API_URL,
  DEFAULT_THRESHOLDS,
  buildJevRequest,
  interpretJev,
  isTransientHttpStatus
} = require('./jev');
const { assembleOutline, selectProblemQuote, selectNextStepQuote } = require('./assemble');
const { checkOutline, determineRoute } = require('./validate');
const { escapeMarkdown, formatGbp, renderOutline } = require('./render');
const { DEFAULT_BUDGET_CONFIG, reserveAttempt, summariseRun } = require('./budget');
const { ALLOWED_TRACE_COLUMNS, makeTrace } = require('./trace');

async function runProposalPipeline(input, options) {
  const opts = options || {};
  const config = opts.config || { generationEnabled: true };
  const rateCard = opts.rateCard;
  const requestRules = opts.requestRules || DEFAULT_REQUEST_RULES;
  const thresholds = opts.thresholds || DEFAULT_THRESHOLDS;
  const manifest = opts.manifest || DEFAULT_MANIFEST;
  const budgetConfig = opts.budgetConfig || DEFAULT_BUDGET_CONFIG;
  const budgetState = opts.budgetState || { attempts: 0, reservedUsd: 0, spentUsd: 0, cumulativeEvalUsd: 0 };
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  const auditWriter = opts.auditWriter || null;
  const runId = opts.runId || `run-${crypto.randomUUID()}`;

  const attempts = [];

  async function finalizeResult(resObj) {
    const runSummary = summariseRun(attempts, budgetConfig.tariff);
    const trace = makeTrace({
      runId,
      timestamp: new Date().toISOString(),
      transcriptId: (resObj.transcript && resObj.transcript.id) || 'unknown',
      inputHash: resObj.inputHash || '',
      rateCardVersion: (rateCard && rateCard.version) || '2026-11-30',
      rulesVersion: (requestRules && requestRules.version) || '2026-11-30',
      thresholdsVersion: (thresholds && thresholds.version) || '2026-11-30',
      model: resObj.model || null,
      attempts: runSummary.attempts,
      latencyMs: runSummary.latencyMs,
      usage: runSummary.usage,
      costUsd: runSummary.costUsd,
      costComplete: runSummary.costComplete,
      probabilities: resObj.probabilities || {},
      scopeIds: resObj.outline ? resObj.outline.scopeLines.map((s) => s.itemId) : [],
      openQuestionIds: resObj.openQuestionIds || [],
      validatorPass: Boolean(resObj.validatorPass),
      violationCodes: Array.isArray(resObj.violations) ? resObj.violations.map((v) => v.code) : [],
      route: resObj.route,
      humanPending: resObj.humanPending,
      statusReason: resObj.message || ''
    });

    if (typeof auditWriter === 'function') {
      try {
        await auditWriter(trace);
      } catch (err) {
        return {
          status: 'human',
          route: 'human',
          message: 'Audit trace write failed; human writes this one',
          outline: null,
          quarantinedOutline: resObj.outline || resObj.quarantinedOutline || null,
          markdown: null,
          violations: resObj.violations || [],
          openQuestionIds: resObj.openQuestionIds || [],
          probabilities: resObj.probabilities || {},
          humanPending: true,
          trace,
          runSummary
        };
      }
    }

    return {
      status: resObj.status,
      route: resObj.route,
      message: resObj.message,
      outline: resObj.outline,
      quarantinedOutline: resObj.quarantinedOutline || null,
      markdown: resObj.outline ? renderOutline(resObj.outline, rateCard) : null,
      violations: resObj.violations || [],
      openQuestionIds: resObj.openQuestionIds || [],
      probabilities: resObj.probabilities || {},
      humanPending: resObj.humanPending,
      trace,
      runSummary
    };
  }

  // Step 1: Normalise input and check kill switch
  const norm = normaliseInput(input, config, manifest);
  if (norm.route === 'paused') {
    return finalizeResult({
      status: 'paused',
      route: 'paused',
      message: 'paused, human writes this one',
      outline: null,
      violations: [],
      humanPending: true,
      validatorPass: false
    });
  }

  if (norm.route !== 'ready' || !norm.transcript) {
    return finalizeResult({
      status: 'human',
      route: 'human',
      message: norm.reason || 'human writes this one',
      inputHash: norm.inputHash || '',
      outline: null,
      violations: [],
      humanPending: true,
      validatorPass: false
    });
  }

  const transcript = norm.transcript;
  const inputHash = norm.inputHash;

  // Step 2: Check API key before any model call
  const apiKey = opts.apiKey !== undefined ? opts.apiKey : process.env.TYPESAFE_API_KEY;
  if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length === 0) {
    return finalizeResult({
      status: 'human',
      route: 'human',
      message: 'Missing provider authentication key; human writes this one',
      transcript,
      inputHash,
      outline: null,
      violations: [],
      humanPending: true,
      validatorPass: false
    });
  }

  // Step 3: Build Jev batch payload
  const jevPayload = buildJevRequest(transcript, rateCard, requestRules);
  const payloadStr = JSON.stringify(jevPayload);
  const payloadBytes = Buffer.byteLength(payloadStr, 'utf8');

  const maxAttempts = (budgetConfig.limits && budgetConfig.limits.maxAttemptsPerRun) || 2;
  let jevResponse = null;
  let lastFailureReason = 'Provider call failed; human writes this one';

  for (let attemptIdx = 0; attemptIdx < maxAttempts; attemptIdx++) {
    // Recheck kill switch before every attempt (including retry)
    if (!isKillSwitchEnabled(config)) {
      return finalizeResult({
        status: 'paused',
        route: 'paused',
        message: 'paused, human writes this one',
        transcript,
        inputHash,
        outline: null,
        violations: [],
        humanPending: true,
        validatorPass: false
      });
    }

    const reservation = reserveAttempt(
      budgetState,
      budgetConfig.limits,
      budgetConfig.tariff,
      payloadBytes
    );
    if (!reservation.allowed) {
      return finalizeResult({
        status: 'human',
        route: 'human',
        message: reservation.reason || 'Budget reservation refused; human writes this one',
        transcript,
        inputHash,
        outline: null,
        violations: [],
        humanPending: true,
        validatorPass: false
      });
    }

    const t0 = Date.now();
    try {
      const httpRes = await fetchImpl(JEV_API_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: payloadStr
      });
      const latencyMs = Date.now() - t0;

      // Recheck kill switch if disabled while request was in flight
      if (!isKillSwitchEnabled(config)) {
        let usageOnCancel = null;
        try {
          const cancelledData = await httpRes.json();
          usageOnCancel = (cancelledData && cancelledData.usage) || null;
        } catch (_) {
          usageOnCancel = null;
        }
        attempts.push({ latencyMs, usage: usageOnCancel, networkCalled: true, status: httpRes.status });
        return finalizeResult({
          status: 'paused',
          route: 'paused',
          message: 'paused, human writes this one',
          transcript,
          inputHash,
          outline: null,
          violations: [],
          humanPending: true,
          validatorPass: false
        });
      }

      if (!httpRes.ok) {
        let errData = null;
        try {
          errData = await httpRes.json();
        } catch (_) {
          errData = null;
        }
        const errUsage = (errData && errData.usage) || null;
        attempts.push({ latencyMs, usage: errUsage, networkCalled: true, status: httpRes.status });

        if (isTransientHttpStatus(httpRes.status) && attemptIdx + 1 < maxAttempts) {
          lastFailureReason = `Transient Jev HTTP ${httpRes.status}; retrying`;
          if (opts.retryDelayMs && opts.retryDelayMs > 0) {
            await new Promise((r) => setTimeout(r, opts.retryDelayMs));
          }
          continue;
        }

        lastFailureReason = `Jev HTTP ${httpRes.status}; human writes this one`;
        break;
      }

      const data = await httpRes.json();
      const usage = (data && data.usage) || null;
      attempts.push({ latencyMs, usage, networkCalled: true, status: httpRes.status });

      if (usage && typeof usage.input_tokens === 'number' && budgetConfig.tariff) {
        const actualUsd = usage.input_tokens * budgetConfig.tariff.inputTokenUsd;
        budgetState.spentUsd = Number(((budgetState.spentUsd || 0) + actualUsd).toFixed(9));
        budgetState.cumulativeEvalUsd = Number(((budgetState.cumulativeEvalUsd || 0) + actualUsd).toFixed(9));
      }

      jevResponse = data;
      break;
    } catch (err) {
      const latencyMs = Date.now() - t0;
      attempts.push({ latencyMs, usage: null, networkCalled: true, error: true });
      if (attemptIdx + 1 < maxAttempts) {
        lastFailureReason = 'Transient network error calling Jev; retrying';
        continue;
      }
      lastFailureReason = 'Provider unreachable; human writes this one';
      break;
    }
  }

  if (!jevResponse) {
    return finalizeResult({
      status: 'human',
      route: 'human',
      message: lastFailureReason,
      transcript,
      inputHash,
      outline: null,
      violations: [],
      humanPending: true,
      validatorPass: false
    });
  }

  // Step 4: Interpret and validate Jev response
  const interpreted = interpretJev(jevResponse, thresholds, rateCard);
  if (!interpreted.valid) {
    return finalizeResult({
      status: 'human',
      route: 'human',
      message: `${interpreted.reason}; human writes this one`,
      transcript,
      inputHash,
      model: interpreted.model,
      outline: null,
      violations: [],
      humanPending: true,
      validatorPass: false
    });
  }

  // Step 5: Independent evidence extraction and outline assembly
  const evidence = extractEvidence(transcript, rateCard, requestRules);
  const assembled = assembleOutline(transcript, rateCard, interpreted, evidence, requestRules);

  // Step 6: Validate candidate outline with checkOutline
  const validation = checkOutline(assembled.outline, transcript, rateCard, requestRules);
  if (!validation.pass) {
    return finalizeResult({
      status: 'human',
      route: 'human',
      message: 'Candidate outline failed validation; quarantined for human review',
      transcript,
      inputHash,
      model: interpreted.model,
      outline: null,
      quarantinedOutline: assembled.outline,
      violations: validation.violations,
      openQuestionIds: assembled.openQuestionIds,
      probabilities: interpreted.probabilities,
      humanPending: true,
      validatorPass: false
    });
  }

  const finalRoute = assembled.route === 'human' || validation.route === 'human' ? 'human' : 'review';
  const humanPending = finalRoute === 'human';

  return finalizeResult({
    status: finalRoute,
    route: finalRoute,
    message: humanPending ? 'human review required for open questions' : 'ready for internal proposal review',
    transcript,
    inputHash,
    model: interpreted.model,
    outline: assembled.outline,
    violations: [],
    openQuestionIds: assembled.openQuestionIds,
    probabilities: interpreted.probabilities,
    humanPending,
    validatorPass: true
  });
}

module.exports = {
  DEFAULT_MANIFEST,
  computeTranscriptHash,
  isKillSwitchEnabled,
  normaliseInput,
  DEFAULT_REQUEST_RULES,
  extractEvidence,
  findMatchingAlias,
  mentionsItem,
  isRejectedText,
  isAmbiguousText,
  isAffirmativeText,
  PINNED_JEV_MODEL,
  JEV_API_URL,
  DEFAULT_THRESHOLDS,
  buildJevRequest,
  interpretJev,
  isTransientHttpStatus,
  assembleOutline,
  selectProblemQuote,
  selectNextStepQuote,
  checkOutline,
  determineRoute,
  escapeMarkdown,
  formatGbp,
  renderOutline,
  DEFAULT_BUDGET_CONFIG,
  reserveAttempt,
  summariseRun,
  ALLOWED_TRACE_COLUMNS,
  makeTrace,
  runProposalPipeline
};
