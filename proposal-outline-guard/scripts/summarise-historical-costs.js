'use strict';
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const rows=fs.readFileSync(path.join(root,'evidence/eval-runs.jsonl'),'utf8').trim().split('\n').map(JSON.parse).filter(r=>r.split==='e2e');
const runs=new Map();
for(const row of rows) {
  const run=runs.get(row.runId)||{runId:row.runId,caseId:row.caseId,costUsd:0,attempts:0};
  if(!Number.isFinite(row.cost_usd)) throw new Error('Historical usage incomplete');
  run.costUsd+=row.cost_usd;run.attempts++;runs.set(row.runId,run);
}
const cases=[...runs.values()];
const summary={provenance:'Historical ledger before fix round 1; not a new live run or current performance measurement',source:'evidence/eval-runs.jsonl',method:'average of each run',runs:cases,meanRunCostUsd:Number((cases.reduce((sum,r)=>sum+r.costUsd,0)/cases.length).toFixed(9))};
fs.writeFileSync(path.join(root,'evidence/historical-cost-summary.json'),JSON.stringify(summary,null,2)+'\n');
console.log(`Historical run-cost mean: ${summary.meanRunCostUsd} USD (${cases.length} runs)`);
