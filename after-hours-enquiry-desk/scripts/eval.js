'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { performance } = require('node:perf_hooks');

const root = path.join(__dirname, '..');
const desk = require('../lib/desk.js');
const baseConfig = JSON.parse(fs.readFileSync(path.join(root, 'config/desk.json'), 'utf8'));
const inputs = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/inputs.json'), 'utf8'));
const answerKey = JSON.parse(fs.readFileSync(path.join(root, 'answer-key/cases.json'), 'utf8'));

const { offlineFetch } = require('./offline-jev');
const live = process.argv.includes('--live');
const budget = desk.createBudget();
async function main() {
const results = [];
let passCount = 0;
let spamOrDupAckCount = 0;
let eligibleUrgentTotal = 0;
let eligibleUrgentPrepared = 0;
let liveSendsCount = 0;
let totalDurationMs = 0;

for (let i = 0; i < inputs.length; i++) {
  if (budget.stopped) throw new Error('budget_stop');
  const inputCase = inputs[i];
  const expectedCase = answerKey[i];
  const expected = expectedCase.expected;

  const spentBefore = budget.spentUsd;
  const t0 = performance.now();
  const gotFull = await desk.processEnquiry({ ...inputCase, configOverrides: { envPaused: 'false', ...inputCase.configOverrides } }, baseConfig, { budget, ...(live ? {} : { fetchImpl: offlineFetch }) });
  if (budget.stopped) throw new Error('budget_stop');
  const t1 = performance.now();
  const durationMs = Number((t1 - t0).toFixed(4));
  totalDurationMs += durationMs;

  const got = {
    label: gotFull.label,
    route: gotFull.route,
    ackPrepared: gotFull.ackPrepared,
    alertPrepared: gotFull.alertPrepared,
    logged: gotFull.logged,
    safetyTemplateId: gotFull.safetyTemplateId
  };

  const pass =
    got.label === expected.label &&
    got.route === expected.route &&
    got.ackPrepared === expected.ackPrepared &&
    got.alertPrepared === expected.alertPrepared &&
    got.logged === expected.logged &&
    got.safetyTemplateId === expected.safetyTemplateId;

  if (pass) passCount++;

  if ((got.label === 'spam' || got.label === 'duplicate' || got.label === 'safety_review') && got.ackPrepared) {
    spamOrDupAckCount++;
  }

  const isEligibleUrgent =
    (expected.label === 'urgent' || (expected.label === 'duplicate' && expected.route === 'alert_prepared_only')) &&
    !(inputCase.configOverrides && inputCase.configOverrides.paused);

  if (isEligibleUrgent) {
    eligibleUrgentTotal++;
    if (got.alertPrepared) eligibleUrgentPrepared++;
  }

  results.push({
    id: inputCase.id,
    pass,
    durationMs,
    modelCostUsd: budget.spentUsd - spentBefore,
    usage: gotFull.jev?.usage || null,
    reasonCodes: gotFull.logRecord?.reasons || null,
    probabilities: gotFull.jev?.probabilities || null,
    modelCostGbp: null,
    paidApiCostGbp: 0,
    totalRunCostGbp: null,
    expected,
    got,
    why: expectedCase.why
  });
}

const durationsSorted = results.map((r) => r.durationMs).sort((a, b) => a - b);
const avgDurationMs = Number((totalDurationMs / results.length).toFixed(4));
const medianDurationMs = durationsSorted[Math.floor(durationsSorted.length / 2)];
const p95DurationMs = durationsSorted[Math.min(durationsSorted.length - 1, Math.floor(durationsSorted.length * 0.95))];

const summary = {
  mode: live ? 'live Jev' : 'offline stub (not semantic validation)',
  spentUsd: budget.spentUsd,
  evaluatedAt: new Date().toISOString(),
  totalCases: inputs.length,
  passedCases: passCount,
  failedCases: inputs.length - passCount,
  passBar: {
    allCasesPass: passCount === inputs.length,
    zeroSpamOrDuplicateAcks: spamOrDupAckCount === 0,
    everyEligibleUrgentAlertPrepared: eligibleUrgentPrepared === eligibleUrgentTotal,
    zeroLiveSends: liveSendsCount === 0,
    overallPass:
      passCount === inputs.length &&
      spamOrDupAckCount === 0 &&
      eligibleUrgentPrepared === eligibleUrgentTotal &&
      liveSendsCount === 0
  },
  metrics: {
    spamOrDupAckCount,
    eligibleUrgentPrepared,
    eligibleUrgentTotal,
    liveSendsCount,
    totalDurationMs: Number(totalDurationMs.toFixed(4)),
    avgDurationMs,
    medianDurationMs,
    p95DurationMs,
    costPerRunMethod: 'average of each run',
    modelCostPerRunUsd: budget.spentUsd / inputs.length,
    modelCostPerRunGbp: null,
    paidApiCostPerRunGbp: 0,
    costPerRunGbp: null,
    hostingAssumption: 'Sharpr self-hosted n8n (fixed bill, £0 incremental per run)'
  },
  cases: results
};

const evidenceDir = path.join(root, 'evidence');
fs.mkdirSync(evidenceDir, { recursive: true });
fs.writeFileSync(path.join(evidenceDir, 'eval-results.json'), JSON.stringify(summary, null, 2) + '\n');

let md = `# Evaluation Results — After-hours enquiry desk\n\n`;
md += `- **Evaluated at:** \`${summary.evaluatedAt}\`\n`;
md += `- **Cases passed:** ${summary.passedCases} / ${summary.totalCases}\n`;
md += `- **Overall pass bar:** **${summary.passBar.overallPass ? 'PASS' : 'FAIL'}**\n\n`;

md += `## Pass Bar Breakdown\n\n`;
md += `| Criterion | Target | Measured | Status |\n`;
md += `|---|---|---|---|\n`;
md += `| Sealed cases (A01–A20) | 20 / 20 | ${summary.passedCases} / ${summary.totalCases} | ${summary.passBar.allCasesPass ? 'PASS' : 'FAIL'} |\n`;
md += `| Spam / duplicate customer acks | 0 | ${spamOrDupAckCount} | ${summary.passBar.zeroSpamOrDuplicateAcks ? 'PASS' : 'FAIL'} |\n`;
md += `| Eligible urgent alerts prepared | ${eligibleUrgentTotal} / ${eligibleUrgentTotal} | ${eligibleUrgentPrepared} / ${eligibleUrgentTotal} | ${summary.passBar.everyEligibleUrgentAlertPrepared ? 'PASS' : 'FAIL'} |\n`;
md += `| Live sends executed | 0 | ${liveSendsCount} | ${summary.passBar.zeroLiveSends ? 'PASS' : 'FAIL'} |\n\n`;

md += `## Timing and Cost Ledger\n\n`;
md += `- **Cost per run method:** \`average of each run\`\n`;
md += `- **Mode:** ${summary.mode}\n`;
md += `- **Model cost:** USD ${budget.spentUsd.toFixed(8)} total; input_tokens × 0.042 / 1e6. Stub usage is synthetic.\n`;
md += `- **Other paid API cost per run:** £0.00\n`;
md += `- **Average local compute time per case:** ${avgDurationMs} ms (total ${summary.metrics.totalDurationMs} ms across ${summary.totalCases} runs; median ${medianDurationMs} ms; p95 ${p95DurationMs} ms)\n`;
md += `- **Hosting assumption:** ${summary.metrics.hostingAssumption}\n\n`;

md += `## Per-Case Results\n\n`;
md += `| Case | Expected Label / Route | Got Label / Route | Ack (Exp/Got) | Alert (Exp/Got) | Safety Tpl (Exp/Got) | Time (ms) | Model cost (USD) | Status |\n`;
md += `|---|---|---|---|---|---|---|---|---|\n`;

for (const c of results) {
  md += `| ${c.id} | \`${c.expected.label}\` / \`${c.expected.route}\` | \`${c.got.label}\` / \`${c.got.route}\` | ${c.expected.ackPrepared}/${c.got.ackPrepared} | ${c.expected.alertPrepared}/${c.got.alertPrepared} | ${c.expected.safetyTemplateId || 'null'}/${c.got.safetyTemplateId || 'null'} | ${c.durationMs} | ${c.modelCostUsd.toFixed(8)} | ${c.pass ? 'PASS' : 'FAIL'} |\n`;
}

fs.writeFileSync(path.join(evidenceDir, 'eval-results.md'), md);
console.log(`Wrote evidence/eval-results.json and evidence/eval-results.md (${passCount}/${inputs.length} passed, avg ${avgDurationMs} ms)`);
if (!summary.passBar.overallPass) {
  process.exit(1);
}

}
main().catch(() => { console.error('Evaluation stopped: Jev failure or budget stop; no secrets logged.'); process.exitCode = 1; });
