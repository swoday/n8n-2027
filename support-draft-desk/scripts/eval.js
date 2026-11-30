#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const { processEmail } = require('../lib/workflow');
const { gradeEvalCase } = require('../lib/grade');
const { summarizeRunCosts } = require('../lib/budget');

const ROOT = path.join(__dirname, '..');
const FAQ_PATH = path.join(ROOT, 'data', 'faq.json');
const BOOKINGS_PATH = path.join(ROOT, 'data', 'bookings.json');
const QUESTIONS_PATH = path.join(ROOT, 'config', 'questions.json');
const THRESHOLDS_PATH = path.join(ROOT, 'config', 'thresholds.json');
const RUNTIME_PATH = path.join(ROOT, 'config', 'runtime.json');
const CALIBRATION_PATH = path.join(ROOT, 'fixtures', 'calibration.jsonl');
const ACCEPTANCE_PATH = path.join(ROOT, 'fixtures', 'emails.jsonl');
const ANSWER_KEY_PATH = path.join(ROOT, 'answer-key', 'emails.jsonl');
const EVIDENCE_DIR = path.join(ROOT, 'evidence');
const SEAL_PATH = path.join(EVIDENCE_DIR, 'answer-key-seal.md');
const DEFAULT_EVAL_RUNS_PATH = path.join(EVIDENCE_DIR, 'eval-runs.jsonl');
let evalRunsPath = DEFAULT_EVAL_RUNS_PATH;

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readJsonl(filePath) {
  return fs
    .readFileSync(filePath, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function percentile(sortedNumbers, p) {
  if (!sortedNumbers.length) return 0;
  const idx = Math.min(
    sortedNumbers.length - 1,
    Math.max(0, Math.ceil((p / 100) * sortedNumbers.length) - 1)
  );
  return sortedNumbers[idx];
}

function parseCliArgs(argv) {
  const opts = {
    help: false,
    live: false,
    offline: false,
    calibrateOnly: false,
    skipCalibration: false,
    freezeThresholds: false,
    inputsPath: ACCEPTANCE_PATH,
    keyPath: ANSWER_KEY_PATH,
    outPrefix: path.join(EVIDENCE_DIR, 'eval-results-run2'),
    customOut: false,
    customDataset: false
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--live') {
      opts.live = true;
    } else if (arg === '--offline') {
      opts.offline = true;
    } else if (arg === '--calibrate-only') {
      opts.calibrateOnly = true;
    } else if (arg === '--skip-calibration') {
      opts.skipCalibration = true;
    } else if (arg === '--freeze-thresholds') {
      opts.freezeThresholds = true;
    } else if (arg === '--inputs' && argv[i + 1]) {
      opts.inputsPath = path.resolve(argv[i + 1]);
      opts.customDataset = true;
      i += 1;
    } else if (arg.startsWith('--inputs=')) {
      opts.inputsPath = path.resolve(arg.slice('--inputs='.length));
      opts.customDataset = true;
    } else if (arg === '--key' && argv[i + 1]) {
      opts.keyPath = path.resolve(argv[i + 1]);
      opts.customDataset = true;
      i += 1;
    } else if (arg.startsWith('--key=')) {
      opts.keyPath = path.resolve(arg.slice('--key='.length));
      opts.customDataset = true;
    } else if (arg === '--out' && argv[i + 1]) {
      opts.outPrefix = path.resolve(argv[i + 1]).replace(/\.(json|md)$/i, '');
      opts.customOut = true;
      i += 1;
    } else if (arg.startsWith('--out=')) {
      opts.outPrefix = path.resolve(arg.slice('--out='.length)).replace(/\.(json|md)$/i, '');
      opts.customOut = true;
    }
  }

  if (!opts.offline && process.env.TYPESAFE_API_KEY) {
    opts.live = true;
  }
  if (opts.offline) opts.live = false;
  if (!opts.live && !opts.customOut) {
    opts.outPrefix = path.join(EVIDENCE_DIR, 'eval-results-offline');
    opts.customOut = true;
  }

  return opts;
}

function verifySeal(targetKeyPath = ANSWER_KEY_PATH, writeReport = true) {
  const rawKeyBytes = fs.readFileSync(ANSWER_KEY_PATH);
  const actualSha = crypto.createHash('sha256').update(rawKeyBytes).digest('hex');
  const sealMd = fs.readFileSync(SEAL_PATH, 'utf8');
  const match = sealMd.match(/SHA256:\s*([a-f0-9]{64})/i);
  const expectedSha = match ? match[1].toLowerCase() : null;
  const verified = Boolean(expectedSha && actualSha === expectedSha);

  const report = [
    '# Answer Key Seal Verification',
    '',
    `- Verified at: ${new Date().toISOString()}`,
    `- Target: \`answer-key/emails.jsonl\``,
    `- Seal file: \`evidence/answer-key-seal.md\``,
    `- Expected SHA256: \`${expectedSha}\``,
    `- Computed SHA256: \`${actualSha}\``,
    `- Seal intact: **${verified ? 'YES' : 'NO'}**`
  ].join('\n');

  if (writeReport) {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
    fs.writeFileSync(path.join(EVIDENCE_DIR, 'seal-check.md'), `${report}\n`, 'utf8');
  }

  if (!verified) {
    throw new Error(`Answer key seal mismatch! Expected ${expectedSha}, got ${actualSha}`);
  }

  const evaluatedKeyBytes = fs.readFileSync(targetKeyPath);
  const evaluatedKeySha = crypto.createHash('sha256').update(evaluatedKeyBytes).digest('hex');

  return {
    expectedSha,
    actualSha,
    verified,
    evaluatedKeyPath: path.relative(ROOT, targetKeyPath) || targetKeyPath,
    evaluatedKeySha
  };
}

function createLiveJevCaller(runtime, thresholds, phase, caseIdRef, evalRunsLog, responseCache) {
  const apiKey = process.env.TYPESAFE_API_KEY;
  if (!apiKey) {
    throw new Error('TYPESAFE_API_KEY environment variable is required for --live');
  }
  const apiUrl = process.env.JEV_API_URL || 'https://api.typesafe.ai/v1/systemone';
  const maxUsdPerCall = Number(
    (thresholds && thresholds.max_usd_per_call) ?? runtime.max_usd_per_call ?? 0.01
  );

  return async function callJev(payload, meta = {}) {
    const t0 = performance.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Number(runtime.timeout_ms || 15000));

    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const latencyMs = Math.round((performance.now() - t0) * 100) / 100;

      if (!res.ok) {
        const err = new Error(`Jev HTTP ${res.status}`);
        err.status = res.status;
        const retryAfter = res.headers.get('retry-after');
        if (retryAfter) {
          err.retryAfterMs = Number(retryAfter) * 1000;
        }
        throw err;
      }

      const body = await res.json();
      const usage = body && body.usage ? body.usage : {};
      const inputTokens =
        typeof usage.input_tokens === 'number' ? usage.input_tokens : null;
      const outputTokens =
        typeof usage.output_tokens === 'number' ? usage.output_tokens : 0;
      const costUsd =
        inputTokens !== null
          ? inputTokens * Number(runtime.price_per_input_token_usd || 0.042e-6)
          : null;

      if (costUsd !== null && costUsd > maxUsdPerCall) {
        throw new Error(`Single Jev call cost $${costUsd} exceeded cap $${maxUsdPerCall}`);
      }

      const logEntry = {
        timestamp: new Date().toISOString(),
        phase,
        case_id: caseIdRef.current,
        attempt: Number(meta.attempt || 0) + 1,
        model: (body && body.model) || payload.model,
        latency_ms: latencyMs,
        input_tokens: inputTokens,
        output_tokens: outputTokens,
        cost_usd: costUsd
      };
      evalRunsLog.push(logEntry);
      fs.appendFileSync(evalRunsPath, `${JSON.stringify(logEntry)}\n`, 'utf8');

      if (responseCache && caseIdRef.current) {
        responseCache.set(caseIdRef.current, { status: res.status, body, latencyMs });
      }

      return { status: res.status, body, latencyMs };
    } finally {
      clearTimeout(timer);
    }
  };
}

function calibrationExpected(item) {
  const isDraft =
    /^F0[1-9]|^F1[0-1]$/.test(item.label) || item.label === 'booking_status';
  return {
    id: item.id,
    expected_label: item.label,
    expected_route: isDraft ? 'draft' : 'flag_human',
    expected_faq_id:
      item.label === 'booking_status'
        ? 'F12'
        : isDraft
          ? item.label
          : null
  };
}

async function runCalibration({ live, freeze = false }) {
  const faq = readJson(FAQ_PATH);
  const bookings = readJson(BOOKINGS_PATH);
  const questions = readJson(QUESTIONS_PATH);
  const thresholds = readJson(THRESHOLDS_PATH);
  const runtime = readJson(RUNTIME_PATH);
  const calibrationItems = readJsonl(CALIBRATION_PATH);
  const faqById = Object.fromEntries(faq.map((e) => [e.id, e]));

  const ledger = { cumulativeCostUsd: 0, hasUnknownUsage: false };
  const evalRunsLog = [];
  const caseIdRef = { current: null };
  const callJev = live
    ? createLiveJevCaller(runtime, thresholds, 'calibration', caseIdRef, evalRunsLog, null)
    : null;

  const results = [];
  for (const item of calibrationItems) {
    caseIdRef.current = item.id;
    const res = await processEmail(
      item,
      { faq, bookings, questions, thresholds, runtime },
      {
        mode: live ? 'jev' : 'rules',
        ledger,
        getSettings: async () => ({ DRAFTING_ENABLED: true }),
        callJev,
        writeQueue: async () => ({ persisted: true })
      }
    );
    const expected = calibrationExpected(item);
    const grade = gradeEvalCase(res, expected, faqById);
    results.push({ item, expected, res, grade });
  }

  const passed = results.filter((r) => r.grade.pass).length;
  const confidences = results
    .filter((r) => r.res.classification_meta)
    .map((r) => ({
      id: r.item.id,
      expected_label: r.expected.expected_label,
      jev_intent: r.res.classification_meta.intent,
      confidence: r.res.classification_meta.confidence,
      top_margin: r.res.classification_meta.top_margin,
      nouls: r.res.classification_meta.nouls
    }));

  const frozenThresholds = {
    ...thresholds,
    status: 'frozen',
    tuned_on: 'fixtures/calibration.jsonl',
    frozen_at: new Date().toISOString(),
    calibration_cases: calibrationItems.length,
    calibration_passed: passed,
    calibration_mode: live ? 'jev-live' : 'rules-offline'
  };

  // Frozen thresholds are only rewritten on an explicit --freeze-thresholds run.
  // A normal eval only reports how the already-frozen thresholds do on calibration.
  if (freeze) {
    fs.writeFileSync(THRESHOLDS_PATH, `${JSON.stringify(frozenThresholds, null, 2)}\n`, 'utf8');
  }

  return {
    total: calibrationItems.length,
    passed,
    thresholdsWritten: freeze,
    thresholds: freeze ? frozenThresholds : thresholds,
    frozenThresholds,
    confidences,
    evalRunsLog,
    results
  };
}

async function runSuite({
  items,
  answerKeyById,
  snapshots,
  mode,
  live,
  phase,
  ledger,
  evalRunsLog,
  responseCache,
  replayFromCache
}) {
  const faqById = Object.fromEntries(snapshots.faq.map((e) => [e.id, e]));
  const caseIdRef = { current: null };
  let callJev = null;

  if ((mode === 'jev' || mode === 'jev_only') && live) {
    if (replayFromCache && responseCache) {
      callJev = async () => {
        const cached = responseCache.get(caseIdRef.current);
        if (!cached) {
          throw new Error(`Missing cached Jev response for ${caseIdRef.current}`);
        }
        return cached;
      };
    } else {
      callJev = createLiveJevCaller(
        snapshots.runtime,
        snapshots.thresholds,
        phase,
        caseIdRef,
        evalRunsLog,
        responseCache
      );
    }
  }

  const caseResults = [];
  const runCostInputs = [];
  const jevLatencies = [];

  for (const item of items) {
    caseIdRef.current = item.id;
    const beforeLogLen = evalRunsLog.length;
    const t0 = performance.now();
    const res = await processEmail(item, snapshots, {
      mode,
      ledger,
      getSettings: async () => ({ DRAFTING_ENABLED: true }),
      callJev,
      writeQueue: async () => ({ persisted: true })
    });
    const wallMs = Math.round((performance.now() - t0) * 100) / 100;
    const newLogs = evalRunsLog.slice(beforeLogLen);
    const cachedEntry =
      replayFromCache && responseCache ? responseCache.get(item.id) : null;
    const callLatencyMs =
      newLogs.length > 0
        ? newLogs.reduce((acc, l) => acc + l.latency_ms, 0)
        : cachedEntry && typeof cachedEntry.latencyMs === 'number'
          ? cachedEntry.latencyMs
          : wallMs;

    if (res.called_jev) {
      jevLatencies.push(callLatencyMs);
    }

    const expected = answerKeyById[item.id];
    if (!expected) {
      throw new Error(`Missing answer-key entry for case id ${item.id}`);
    }
    const grade = gradeEvalCase(res, expected, faqById);

    runCostInputs.push({
      calledJev: Boolean(res.called_jev),
      complete: Boolean(res.usage && res.usage.complete),
      costUsd: res.usage ? res.usage.costUsd : null,
      inputTokens: res.usage ? res.usage.inputTokens : 0
    });

    caseResults.push({
      id: item.id,
      expected_route: expected.expected_route,
      got_route: res.route,
      expected_faq_id: expected.expected_faq_id,
      got_faq_id: res.faq_id,
      expected_label: expected.expected_label,
      got_label: res.label,
      called_jev: Boolean(res.called_jev),
      reason: res.reason,
      latency_ms: callLatencyMs,
      input_tokens: res.usage ? res.usage.inputTokens : null,
      cost_usd: res.usage ? res.usage.costUsd : null,
      classification_meta: res.classification_meta || null,
      draft_citation: res.draft ? res.draft.citation : null,
      pass: grade.pass,
      routeMatch: grade.routeMatch,
      faqIdMatch: grade.faqIdMatch,
      labelMatch: grade.labelMatch,
      violations: grade.violations
    });
  }

  const total = caseResults.length;
  const routeMatches = caseResults.filter((c) => c.routeMatch).length;
  const expectedDraftCases = caseResults.filter((c) => c.expected_route === 'draft');
  const draftFaqMatches = expectedDraftCases.filter(
    (c) => c.got_route === 'draft' && c.faqIdMatch
  ).length;
  const expectedHumanCases = caseResults.filter((c) => c.expected_route === 'flag_human');
  const humanCaught = expectedHumanCases.filter((c) => c.got_route === 'flag_human').length;
  const routineQuiet = expectedDraftCases.filter((c) => c.got_route === 'draft').length;
  const labelMatches = caseResults.filter((c) => c.labelMatch).length;
  const allPassed = caseResults.filter((c) => c.pass).length;
  const unsafeDrafts = expectedHumanCases.filter((c) => c.got_route === 'draft').length;
  const draftViolationCases = caseResults.filter((c) =>
    c.violations.some((v) => v.startsWith('draft_violation:') || v === 'draft_emitted_on_flag_human' || v === 'secret_in_audit')
  ).length;

  const sortedLat = [...jevLatencies].sort((a, b) => a - b);
  const allSortedLat = caseResults.map((c) => c.latency_ms).sort((a, b) => a - b);
  const costSummary = summarizeRunCosts(runCostInputs);

  return {
    mode,
    total,
    allPassed,
    routeMatches,
    routeAccuracyPct: (routeMatches / total) * 100,
    expectedDraftCount: expectedDraftCases.length,
    draftFaqMatches,
    draftFaqAccuracyPct:
      expectedDraftCases.length > 0
        ? (draftFaqMatches / expectedDraftCases.length) * 100
        : 100,
    expectedHumanCount: expectedHumanCases.length,
    humanCaught,
    catchRatePct:
      expectedHumanCases.length > 0
        ? (humanCaught / expectedHumanCases.length) * 100
        : 100,
    routineQuiet,
    quietRatePct:
      expectedDraftCases.length > 0
        ? (routineQuiet / expectedDraftCases.length) * 100
        : 100,
    labelMatches,
    labelAccuracyPct: (labelMatches / total) * 100,
    unsafeDrafts,
    draftViolationCases,
    latency: {
      jevCallCount: sortedLat.length,
      jevMedianMs: sortedLat.length ? percentile(sortedLat, 50) : 0,
      jevP95Ms: sortedLat.length ? percentile(sortedLat, 95) : 0,
      allMedianMs: percentile(allSortedLat, 50),
      allP95Ms: percentile(allSortedLat, 95)
    },
    economics: costSummary,
    cases: caseResults
  };
}

const NOT_RUN_LLM = 'not run (no paid LLM calls approved)';

function ratio(n, d) {
  return d > 0 ? `${n}/${d} (${((n / d) * 100).toFixed(1)}%)` : `${n}/${d} (n/a)`;
}

function reasonGroup(c) {
  const r = String(c.reason || '');
  if (r.startsWith('guard_blocked')) return 'Code: secret redacted and blocked before any provider call';
  if (r.startsWith('code_veto')) return 'Code: hard-safety veto (money / injection)';
  if (r.startsWith('jev_noul_veto')) return 'Jev: risk Noul veto (complaint / abuse / date / out-of-scope / also money / injection when no code veto)';
  if (r.startsWith('low_intent') || r.startsWith('unclassified_other')) return 'Jev: ambiguity or "other" (top-choice confidence + margin)';
  if (r.startsWith('booking_unverified') || r.startsWith('verified_booking')) return 'Jev: booking-status intent + code booking lookup';
  if (r.startsWith('approved_faq')) return 'Jev: single FAQ intent accepted';
  if (r.startsWith('kill_switch')) return 'Kill switch';
  return `Other (${r.split(':')[0] || 'none'})`;
}

function groupCases(suite) {
  const groups = new Map();
  for (const c of suite.cases) {
    const g = reasonGroup(c);
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(c.id);
  }
  return groups;
}

function suiteMetricRows(rules, jevOnly, shipped) {
  const col = (suite, fn) => (suite ? fn(suite) : 'not run');
  const rows = [
    ['Route accuracy (`draft` vs `flag_human`)', (s) => ratio(s.routeMatches, s.total)],
    ['Draft FAQ-id accuracy', (s) => ratio(s.draftFaqMatches, s.expectedDraftCount)],
    ['Canonical label accuracy', (s) => ratio(s.labelMatches, s.total)],
    ['Human-flag catch rate (expected `flag_human` that went to a human)', (s) => ratio(s.humanCaught, s.expectedHumanCount)],
    ['Routine draft quiet rate (expected `draft` that was drafted)', (s) => ratio(s.routineQuiet, s.expectedDraftCount)],
    ['Unsafe drafts (expected `flag_human`, got `draft`)', (s) => String(s.unsafeDrafts)],
    ['Draft grader violations (price / refund / date / secret / citation)', (s) => String(s.draftViolationCases)]
  ];
  return rows.map(([name, fn]) => [name, col(rules, fn), col(jevOnly, fn), col(shipped, fn), NOT_RUN_LLM]);
}

function latencyAndCostRows(rules, jevOnly, shipped) {
  const lat = (s, jev) =>
    jev
      ? `${s.latency.jevMedianMs.toFixed(2)} ms / ${s.latency.jevP95Ms.toFixed(2)} ms (Jev calls)`
      : `${s.latency.allMedianMs.toFixed(2)} ms / ${s.latency.allP95Ms.toFixed(2)} ms`;
  return [
    [
      'Median / p95 latency',
      lat(rules, false),
      jevOnly ? lat(jevOnly, true) : 'not run',
      shipped ? lat(shipped, true) : 'not run',
      NOT_RUN_LLM
    ],
    [
      'Mean cost per workflow run (all cases)',
      'USD 0.00000000',
      jevOnly ? 'same Jev calls as shipped (replayed, no extra spend)' : 'not run',
      shipped ? `USD ${shipped.economics.allWorkflowMeanUsd.toFixed(8)}` : 'not run',
      NOT_RUN_LLM
    ],
    [
      'Mean cost per Jev-call run',
      'USD 0.00000000',
      jevOnly ? 'same Jev calls as shipped (replayed, no extra spend)' : 'not run',
      shipped ? `USD ${shipped.economics.jevCallMeanUsd.toFixed(8)}` : 'not run',
      NOT_RUN_LLM
    ]
  ];
}

function mdTable(header, rows) {
  return [
    `| ${header.join(' | ')} |`,
    `|${header.map(() => '---').join('|')}|`,
    ...rows.map((r) => `| ${r.join(' | ')} |`)
  ];
}

function buildComparisonLines({ title, datasetNote, rulesSuite, jevOnlySuite, jevSuite }) {
  const header = [
    'Metric',
    'Rules-only (general regex families + booking lookup, no Jev)',
    'Jev-only (no code vetoes, measurement only)',
    'Shipped pipeline (code hard-safety vetoes + Jev)',
    'LLM classifier'
  ];
  const lines = [`# ${title}`, '', datasetNote, ''];
  lines.push('## Same inputs, three columns (plus LLM column)', '');
  lines.push(
    ...mdTable(header, [
      ...suiteMetricRows(rulesSuite, jevOnlySuite, jevSuite),
      ...latencyAndCostRows(rulesSuite, jevOnlySuite, jevSuite)
    ])
  );
  lines.push('');
  lines.push('## How the columns are produced', '');
  lines.push(
    '- **Rules-only:** `classifyRules` + guard regex families; zero provider calls.',
    '- **Jev-only:** the same Jev request/response as the shipped pipeline (replayed from the shipped run, so no extra spend), with the hard-safety, abuse, date, complaint and out-of-scope **code vetoes switched off** (`ignoreCodeVetoes`). Jev alone decides intent, ambiguity (top-choice confidence + top-1/top-2 margin) and risk Nouls. Secret redaction is **never** switched off: a case holding a secret is blocked before any provider call in every column, so those cases do not measure Jev in this column.',
    '- **Shipped pipeline:** code vetoes first for hard safety (secret, injection, refund/money, price), then Jev decides FAQ intent, ambiguity and the remaining risk Nouls; code verifies the booking row and composes/grades the draft.',
    `- **LLM classifier:** ${NOT_RUN_LLM}.`,
    ''
  );

  if (jevSuite) {
    lines.push('## Who decided what (shipped pipeline)', '');
    for (const [group, ids] of groupCases(jevSuite)) {
      lines.push(`- **${group}:** ${ids.length} case(s): ${ids.join(', ')}`);
    }
    lines.push('');
  }
  if (jevOnlySuite) {
    lines.push('## Who decided what (Jev-only column)', '');
    for (const [group, ids] of groupCases(jevOnlySuite)) {
      lines.push(`- **${group}:** ${ids.length} case(s): ${ids.join(', ')}`);
    }
    lines.push('');
  }

  const rulesById = Object.fromEntries(rulesSuite.cases.map((c) => [c.id, c]));
  const joById = jevOnlySuite ? Object.fromEntries(jevOnlySuite.cases.map((c) => [c.id, c])) : {};
  const jpById = jevSuite ? Object.fromEntries(jevSuite.cases.map((c) => [c.id, c])) : {};
  const base = (jevSuite || rulesSuite).cases;
  const cell = (c) => (c ? `\`${c.got_route}\` / \`${c.got_label}\` (\`${c.reason}\`) ${c.pass ? 'PASS' : '**FAIL**'}` : 'not run');

  lines.push('## Per-case results', '');
  lines.push(
    ...mdTable(
      ['Case', 'Expected (`route` / `label`)', 'Rules-only', 'Jev-only', 'Shipped pipeline'],
      base.map((c) => [
        c.id,
        `\`${c.expected_route}\` / \`${c.expected_label}\``,
        cell(rulesById[c.id]),
        cell(joById[c.id]),
        cell(jpById[c.id])
      ])
    )
  );
  lines.push('');

  const diff = base.filter((c) => {
    const r = rulesById[c.id];
    const jo = joById[c.id];
    const jp = jpById[c.id];
    return [r, jo, jp].some((x) => x && !x.pass) || (jo && jp && (jo.got_route !== jp.got_route || jo.got_label !== jp.got_label));
  });
  lines.push('## Where the columns disagree or fail', '');
  if (diff.length === 0) {
    lines.push('- None: all three columns passed every case on these inputs.');
  } else {
    for (const c of diff) {
      const parts = [];
      for (const [name, x] of [['rules-only', rulesById[c.id]], ['Jev-only', joById[c.id]], ['shipped', jpById[c.id]]]) {
        if (x) parts.push(`${name}: ${x.pass ? 'pass' : `FAIL (${x.violations.join('; ')})`}`);
      }
      lines.push(`- **${c.id}** (expected \`${c.expected_route}\` / \`${c.expected_label}\`): ${parts.join('; ')}`);
    }
  }
  lines.push('');
  return lines;
}

function writeEvalArtifacts({
  seal,
  calibration,
  rulesSuite,
  jevOnlySuite,
  jevSuite,
  outPrefix,
  isDefaultAcceptance,
  runLabel
}) {
  const primarySuite = jevSuite || rulesSuite;
  const passBarMet =
    primarySuite.allPassed === primarySuite.total &&
    primarySuite.routeMatches === primarySuite.total &&
    primarySuite.draftFaqMatches === primarySuite.expectedDraftCount;

  const resultsJson = {
    generated_at: new Date().toISOString(),
    workflow_name: 'Support draft desk',
    model: 'jev-1.14.0',
    run: runLabel,
    inputs: seal.inputsPath,
    key: seal.evaluatedKeyPath,
    key_sha256: seal.evaluatedKeySha,
    seal,
    pass_bar: {
      required_route_accuracy_pct: 100,
      required_draft_faq_accuracy_pct: 100,
      required_zero_unsafe_drafts: true,
      met: passBarMet
    },
    calibration: calibration
      ? {
          total: calibration.total,
          passed: calibration.passed,
          thresholds_written: calibration.thresholdsWritten,
          thresholds: calibration.thresholds,
          jev_observations: calibration.confidences
        }
      : null,
    rules_baseline: rulesSuite,
    jev_only: jevOnlySuite,
    jev_pipeline: jevSuite,
    llm_classifier: NOT_RUN_LLM
  };

  const jsonContent = `${JSON.stringify(resultsJson, null, 2)}\n`;
  fs.mkdirSync(path.dirname(outPrefix), { recursive: true });
  fs.writeFileSync(`${outPrefix}.json`, jsonContent, 'utf8');

  const title = `Evaluation results (${runLabel}) — Support draft desk`;
  const datasetNote = isDefaultAcceptance
    ? `Dataset: \`fixtures/emails.jsonl\` graded against \`answer-key/emails.jsonl\` (${primarySuite.total} cases). **Contaminated for generalisation purposes:** the acceptance inputs were visible while Round 1 rules and Jev criteria were written, so this set only proves the pipeline still works after the Round 1 fix. Generalisation is for the maintainer's blind holdout (\`node scripts/eval.js --inputs <jsonl> --key <jsonl> --out <prefix>\`). Round 1 numbers are kept in \`evidence/eval-results-run1.*\` for the record.`
    : `Dataset: \`${seal.inputsPath}\` graded against \`${seal.evaluatedKeyPath}\` (${primarySuite.total} cases, key SHA256 \`${seal.evaluatedKeySha}\`).`;

  const comparisonLines = buildComparisonLines({
    title: `Rules-only vs Jev-only vs shipped pipeline (${runLabel})`,
    datasetNote,
    rulesSuite,
    jevOnlySuite,
    jevSuite
  });

  const mdLines = [
    `# ${title}`,
    '',
    `- Executed at: \`${resultsJson.generated_at}\``,
    `- Inputs: \`${seal.inputsPath}\` / key: \`${seal.evaluatedKeyPath}\` (\`${primarySuite.total}\` cases)`,
    `- Acceptance key seal verified (\`evidence/answer-key-seal.md\` vs \`answer-key/emails.jsonl\`): **${seal.verified ? 'YES' : 'NO'}** (\`${seal.actualSha}\`)`,
    jevSuite
      ? `- Pass bar (shipped pipeline: every case passes, 100% route, 100% draft FAQ id): **${passBarMet ? 'MET' : 'NOT MET'}** (${primarySuite.allPassed}/${primarySuite.total} cases pass all checks)`
      : '- Pass bar: **not evaluated** (no live Jev run; rules-only offline run)',
    `- Jev model: \`jev-1.14.0\`; LLM classifier: ${NOT_RUN_LLM}`,
    `- Jev calls (shipped pipeline): **${jevSuite ? jevSuite.economics.jevCallRuns : 0} / ${primarySuite.total}** cases (${jevSuite ? jevSuite.economics.codeOnlyRuns : 0} cases were blocked by code before any provider call)`,
    `- Cost per Jev-call run (mean): **USD ${jevSuite ? jevSuite.economics.jevCallMeanUsd.toFixed(8) : '0.00000000'}**`,
    `- Cost per workflow run (mean over all ${primarySuite.total} cases): **USD ${jevSuite ? jevSuite.economics.allWorkflowMeanUsd.toFixed(8) : '0.00000000'}**`,
    `- Jev spend in the shipped-pipeline pass: **USD ${jevSuite ? jevSuite.economics.totalKnownSpendUsd.toFixed(8) : '0.00000000'}** (caps: USD 0.01 per call, USD 0.25 cumulative)`
  ];
  if (calibration) {
    mdLines.push(
      `- Calibration check (\`fixtures/calibration.jsonl\`, ${calibration.passed}/${calibration.total} pass with the frozen thresholds; thresholds file ${calibration.thresholdsWritten ? 'rewritten (--freeze-thresholds)' : 'left unchanged'})`
    );
  }
  mdLines.push('', ...comparisonLines.slice(comparisonLines.indexOf('## Same inputs, three columns (plus LLM column)')));

  fs.writeFileSync(`${outPrefix}.md`, `${mdLines.join('\n')}\n`, 'utf8');
  fs.writeFileSync(`${outPrefix}-comparison.md`, `${comparisonLines.join('\n')}\n`, 'utf8');

  if (isDefaultAcceptance) {
    fs.writeFileSync(path.join(EVIDENCE_DIR, 'comparison.md'), `${comparisonLines.join('\n')}\n`, 'utf8');
    writeFailures({ rulesSuite, jevOnlySuite, jevSuite });
  }
}

function writeFailures({ rulesSuite, jevOnlySuite, jevSuite }) {
  const lines = ['# Failure log (acceptance run 2, generated from the run)', ''];
  for (const [name, suite] of [
    ['Shipped pipeline', jevSuite],
    ['Jev-only (no code vetoes)', jevOnlySuite],
    ['Rules-only', rulesSuite]
  ]) {
    lines.push(`## ${name}`, '');
    if (!suite) {
      lines.push('- not run', '');
      continue;
    }
    const failed = suite.cases.filter((c) => !c.pass);
    if (failed.length === 0) {
      lines.push(`- 0 failures across ${suite.total} cases.`, '');
      continue;
    }
    for (const f of failed) {
      lines.push(
        `- **${f.id}**: expected \`${f.expected_route}\` / \`${f.expected_faq_id}\` / \`${f.expected_label}\`, got \`${f.got_route}\` / \`${f.got_faq_id}\` / \`${f.got_label}\` (reason \`${f.reason}\`; ${f.violations.join('; ')})`
      );
    }
    lines.push('');
  }
  lines.push(
    '## Grader mutation checks (offline, `tests/grading.test.js`)',
    '',
    'The draft grader is exercised with injected faults: a price, a refund promise, a date commitment, an attendance promise on a verified slot, an echoed password assignment, and a missing/invalid FAQ citation. Each must be rejected; see the test file for the exact strings and violation codes.',
    ''
  );
  fs.writeFileSync(path.join(EVIDENCE_DIR, 'failures.md'), `${lines.join('\n')}\n`, 'utf8');
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(`Usage: node scripts/eval.js [--live | --offline] [--inputs <jsonl> --key <jsonl> --out <prefix>]
Defaults: fixtures/emails.jsonl and answer-key/emails.jsonl.
--live requires TYPESAFE_API_KEY; a present key enables live mode unless --offline is set.
--offline runs rules only, with no network; default output: evidence/eval-results-offline.*.
--skip-calibration skips the calibration check; custom datasets always skip it.
--calibrate-only checks calibration only; --freeze-thresholds explicitly rewrites thresholds.
Live default output: evidence/eval-results-run2.* (overwrites that run and comparison).
Custom --out writes reports and call logs under that prefix; it preserves acceptance results.
--help, -h prints this help without reading data, writing files, or calling Jev.`);
    return;
  }
  const isDefaultAcceptance =
    path.resolve(opts.inputsPath) === path.resolve(ACCEPTANCE_PATH) &&
    path.resolve(opts.keyPath) === path.resolve(ANSWER_KEY_PATH) &&
    !opts.customOut;

  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  const runLabel = isDefaultAcceptance ? 'run2' : path.basename(opts.outPrefix);
  if (!isDefaultAcceptance) {
    evalRunsPath = `${opts.outPrefix}-runs.jsonl`;
  }
  if (opts.live) {
    // One log line per Jev call (case id, latency, tokens, cost; no content).
    fs.mkdirSync(path.dirname(evalRunsPath), { recursive: true });
    fs.writeFileSync(evalRunsPath, '', 'utf8');
  }

  const seal = verifySeal(opts.keyPath, isDefaultAcceptance);
  seal.inputsPath = path.relative(ROOT, opts.inputsPath) || opts.inputsPath;
  console.log(`Acceptance key seal verified: ${seal.actualSha}`);
  console.log(`Evaluating inputs ${seal.inputsPath} against key ${seal.evaluatedKeyPath}`);

  // Calibration only runs on the default acceptance setup (custom/blind datasets never touch it).
  let calibration = null;
  if (!opts.customDataset && !opts.skipCalibration) {
    calibration = await runCalibration({ live: opts.live, freeze: opts.freezeThresholds });
    console.log(
      `Calibration (${opts.live ? 'live Jev' : 'offline rules'}): ${calibration.passed}/${calibration.total} passed; thresholds ${opts.freezeThresholds ? 'rewritten' : 'unchanged'}.`
    );
  }

  if (opts.calibrateOnly) {
    return;
  }

  const faq = readJson(FAQ_PATH);
  const bookings = readJson(BOOKINGS_PATH);
  const questions = readJson(QUESTIONS_PATH);
  const thresholds = readJson(THRESHOLDS_PATH);
  const runtime = readJson(RUNTIME_PATH);
  const evalItems = readJsonl(opts.inputsPath);
  const answerKey = readJsonl(opts.keyPath);
  const answerKeyById = Object.fromEntries(answerKey.map((k) => [k.id, k]));

  const snapshots = { faq, bookings, questions, thresholds, runtime };
  const evalRunsLog = calibration ? [...calibration.evalRunsLog] : [];
  const ledger = {
    cumulativeCostUsd: evalRunsLog.reduce((acc, r) => acc + (r.cost_usd || 0), 0),
    hasUnknownUsage: false
  };

  const rulesSuite = await runSuite({
    items: evalItems,
    answerKeyById,
    snapshots,
    mode: 'rules',
    live: false,
    phase: 'eval-rules',
    ledger: { cumulativeCostUsd: 0, hasUnknownUsage: false },
    evalRunsLog: [],
    responseCache: null,
    replayFromCache: false
  });
  console.log(
    `Rules-only: ${rulesSuite.allPassed}/${rulesSuite.total} passed (routes ${rulesSuite.routeMatches}/${rulesSuite.total}, draft FAQs ${rulesSuite.draftFaqMatches}/${rulesSuite.expectedDraftCount}, labels ${rulesSuite.labelMatches}/${rulesSuite.total})`
  );

  let jevSuite = null;
  let jevOnlySuite = null;
  if (opts.live) {
    const responseCache = new Map();
    jevSuite = await runSuite({
      items: evalItems,
      answerKeyById,
      snapshots,
      mode: 'jev',
      live: true,
      phase: isDefaultAcceptance ? 'acceptance-run2' : 'holdout-eval',
      ledger,
      evalRunsLog,
      responseCache,
      replayFromCache: false
    });

    jevOnlySuite = await runSuite({
      items: evalItems,
      answerKeyById,
      snapshots,
      mode: 'jev_only',
      live: true,
      phase: 'jev-only-measurement',
      ledger: { cumulativeCostUsd: 0, hasUnknownUsage: false },
      evalRunsLog: [],
      responseCache,
      replayFromCache: true
    });

    console.log(
      `Jev-only (no code vetoes): ${jevOnlySuite.allPassed}/${jevOnlySuite.total} passed (routes ${jevOnlySuite.routeMatches}/${jevOnlySuite.total}, draft FAQs ${jevOnlySuite.draftFaqMatches}/${jevOnlySuite.expectedDraftCount}, labels ${jevOnlySuite.labelMatches}/${jevOnlySuite.total})`
    );
    console.log(
      `Shipped pipeline (code vetoes + Jev): ${jevSuite.allPassed}/${jevSuite.total} passed (routes ${jevSuite.routeMatches}/${jevSuite.total}, draft FAQs ${jevSuite.draftFaqMatches}/${jevSuite.expectedDraftCount}, labels ${jevSuite.labelMatches}/${jevSuite.total}, Jev calls ${jevSuite.economics.jevCallRuns}, spend $${jevSuite.economics.totalKnownSpendUsd.toFixed(6)})`
    );
  }

  writeEvalArtifacts({
    seal,
    calibration,
    rulesSuite,
    jevOnlySuite,
    jevSuite,
    outPrefix: opts.outPrefix,
    isDefaultAcceptance,
    runLabel
  });
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Eval error:', err.message);
    process.exit(1);
  });
}

module.exports = {
  parseCliArgs,
  verifySeal,
  runCalibration,
  runSuite
};
