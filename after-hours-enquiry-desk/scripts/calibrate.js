'use strict';
const fs = require('node:fs');
const { judgeWithJev, createBudget, decideProbabilities } = require('../lib/desk');
const config = require('../config/desk.json');
const frozen = require('../config/thresholds.json');
const fixtures = require('../tests/fixtures/calibration.json');
const { offlineFetch } = require('./offline-jev');
function suggest(rows) {
  const candidates = [];
  for (const hazard of [0.2,0.35,0.5]) for (const vuln of [0.2,0.35,0.5]) for (const loss of [0.35,0.5,0.65])
    for (const routine of [0.8,0.9,0.95]) for (const low of [0.05,0.1]) for (const spam of [0.9,0.95]) for (const unrelated of [0.35,0.5,0.65]) {
      const t = { T_hazard: hazard, T_vuln: vuln, T_loss: loss, T_routine: routine, T_low: low, T_spam: spam, T_unrelated: unrelated };
      let errors = 0;
      for (const r of rows) {
        const got = decideProbabilities(r.probabilities, t);
        if (got !== r.expectedDecision) errors += got === 'routine' && r.expectedDecision === 'urgent' ? 1000 : r.expectedDecision === 'urgent' ? 100 : 1;
      }
      const distance = Object.keys(t).reduce((n,k) => n + Math.abs(t[k] - frozen[k]), 0);
      candidates.push({ thresholds: t, weightedErrors: errors, distance });
    }
  return candidates.sort((a,b) => a.weightedErrors-b.weightedErrors || a.distance-b.distance)[0];
}
async function main() {
  const live = process.argv.includes('--live');
  const budget = createBudget(), rows = [];
  for (const f of fixtures) {
    if (budget.stopped) throw new Error('budget_stop');
    const judged = await judgeWithJev({ message: f.message }, '2026-11-30T21:00:00Z', config,
      { budget, ...(live ? {} : { fetchImpl: offlineFetch }) });
    rows.push({ ...f, ...judged });
  }
  const report = { mode: live ? 'live' : 'offline stub (not semantic validation)', fixtures: rows,
    suggested: suggest(rows), spentUsd: budget.spentUsd,
    note: 'Suggestions only; config/thresholds.json is never rewritten. Review all errors before freezing live thresholds.' };
  fs.writeFileSync(require('node:path').join(__dirname, '../evidence/calibration-' + (live ? 'live' : 'offline') + '.json'), JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({ mode: report.mode, fixtureCount: rows.length, suggested: report.suggested, spentUsd: report.spentUsd },null,2));
}
if (require.main === module) main().catch(() => { console.error('Calibration stopped: Jev unavailable, invalid response or budget stop. No secrets logged.'); process.exitCode = 1; });
module.exports = { suggest };
