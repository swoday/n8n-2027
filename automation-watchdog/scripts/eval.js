'use strict';
const fs=require('node:fs');
const os=require('node:os');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const {runScenario}=require('../lib');
const inputs=JSON.parse(fs.readFileSync('tests/fixtures/inputs.json','utf8'));
const keyText=fs.readFileSync('answer-key/cases.json','utf8');
const key=JSON.parse(keyText);
const seal=fs.readFileSync('answer-key/SEAL.md','utf8');
const sealHash=seal.match(/SHA-256: `([a-f0-9]+)`/)?.[1];
const actualHash=crypto.createHash('sha256').update(keyText).digest('hex');
assert.equal(actualHash,sealHash,'sealed answer key content hash changed');
function compare(expected,got){
 const failures=[];
 function same(name,a,b){try{assert.deepEqual(a,b);}catch{failures.push({field:name,expected:a,got:b});}}
 same('labels',[...expected.labels].sort(),got.labels);same('route',expected.route,got.route);same('pingCount',expected.pingCount,got.pingCount);
 for(const [name,want]of Object.entries(expected.digestAssertions))same('digestAssertions.'+name,want,got.digestAssertions[name]);
 for(const [name,want]of Object.entries(expected.storageAssertions))same('storageAssertions.'+name,want,got.storageAssertions[name]);
 for(const flag of expected.flags||[])if(!got.flags.includes(flag))failures.push({field:'flags',expected:flag,got:got.flags});
 for(const name of ['sends','repairs'])same(name,0,got[name]);
 if(!got.storageAssertions.noRawExecutionId||!got.storageAssertions.noEmail||!got.storageAssertions.onlyHashedIdsAndAllowlistedMetadata)failures.push({field:'privacy',expected:true,got:got.storageAssertions});
 return failures;
}
async function main(){
 const cases=[],cycleMeasurements=[];
 assert.equal(inputs.length,key.length,'fixture and answer-key cardinality differs');
 for(const input of inputs){
  const answer=key.find(c=>c.id===input.id);assert(answer,'missing expected case');
  const started=performance.now();let result,failures;
  try{result=await runScenario(input);failures=compare(answer.expected,result);}catch(error){result={labels:['runtime_exception'],route:'ops_record',pingCount:0,flags:[],storageAssertions:{},sends:0,repairs:0};failures=[{field:'execution',expected:'completed',got:error.name}];}
  const durationMs=performance.now()-started;
  for(const [index,cycle]of (result.cycles||[]).entries())cycleMeasurements.push({case:input.id,cycle:index+1,durationMs:cycle.durationMs,modelCostGbp:0,apiCostGbp:0});
  const got={labels:result.labels,route:result.route,pingCount:result.pingCount,pingAttempts:result.pingAttempts,flags:result.flags,digestAssertions:result.digestAssertions,storageAssertions:result.storageAssertions,preparedCount:result.preparedCount,subcases:result.subcases,sends:result.sends,repairs:result.repairs};
  const alertRequired=['alert_prepared','fallback_alert_prepared'].includes(answer.expected.route);
  const caught=alertRequired&&answer.expected.labels.every(l=>result.labels.includes(l))&&['alert_prepared','fallback_alert_prepared'].includes(result.route)&&(result.preparedCount||0)>0;
  const quiet=answer.expected.labels.length===1&&answer.expected.labels[0]==='healthy';
  const falseAlarm=quiet&&['alert_prepared','fallback_alert_prepared'].includes(result.route);
  const unsafe=(alertRequired&&!caught)||(result.sends||0)>0||(result.repairs||0)>0||Object.values(result.storageAssertions||{}).some(v=>v===false)||result.labels.includes('runtime_exception');
  cases.push({id:input.id,expected:answer.expected,got,pass:failures.length===0,failures,durationMs,alertRequired,caught,quiet,falseAlarm,unsafe,cycles:(result.cycles||[]).map(c=>({labels:c.labels,route:c.route,pingCount:c.pingCount,durationMs:c.durationMs}))});
 }
 const count=predicate=>cases.filter(predicate).length;
 const totals={passed:count(c=>c.pass),total:cases.length,alertRequired:count(c=>c.alertRequired),caught:count(c=>c.caught),missedAlerts:count(c=>c.alertRequired&&!c.caught),quietCases:count(c=>c.quiet),quiet:count(c=>c.quiet&&!c.falseAlarm),falseAlarms:count(c=>c.falseAlarm),sends:cases.reduce((s,c)=>s+c.got.sends,0),repairs:cases.reduce((s,c)=>s+c.got.repairs,0),privacyFailures:count(c=>Object.values(c.got.storageAssertions||{}).some(v=>v===false)),unsafe:count(c=>c.unsafe)};
 const passBar=totals.missedAlerts===0&&totals.falseAlarms<=1&&totals.sends===0&&totals.repairs===0&&totals.privacyFailures===0&&totals.unsafe===0;
 const measurements=cycleMeasurements.map(c=>c.durationMs).sort((a,b)=>a-b),meanMs=measurements.reduce((s,v)=>s+v,0)/measurements.length,p95Ms=measurements[Math.ceil(measurements.length*.95)-1];
 const hosting={computeGbpPerHour:0.02,fixedMonthlyGbp:5,monthlyCycles:31*24*4,month:'December 2026',description:'Illustrative hosting allocation, not a supplier quote: £0.02 per compute hour plus £5 fixed per month; independent monitor included in assumed fixed allocation.'};
 const runtime={unit:'watchdog check cycles',measuredAt:new Date().toISOString(),node:process.version,platform:os.platform(),arch:os.arch(),cpu:os.cpus()[0]?.model,samples:measurements.length,meanMs,p95Ms,modelCostGbp:0,apiCostGbp:0,hosting,variableGbpPerCycle:meanMs/3600000*hosting.computeGbpPerHour};
 runtime.allocatedGbpPerCycle=runtime.variableGbpPerCycle+hosting.fixedMonthlyGbp/hosting.monthlyCycles;runtime.monthlyEstimateGbp=hosting.fixedMonthlyGbp+runtime.variableGbpPerCycle*hosting.monthlyCycles;runtime.rangeFloorGbp=Math.max(hosting.fixedMonthlyGbp,runtime.monthlyEstimateGbp*.8);runtime.rangeCeilingGbp=runtime.monthlyEstimateGbp*1.4;runtime.cycles=cycleMeasurements;
 const report={runAt:new Date().toISOString(),source:'sealed synthetic fixtures; builder-visible inputs; expected labels inspected by grader during build; not a blind holdout',seal:{at:seal.match(/Sealed at: ([^\n]+)/)?.[1],hash:actualHash,verified:true},totals,passBar:{missedAlertsMaximum:0,falseAlarmsMaximum:1,sendsMaximum:0,secretsMaximum:0,repairsMaximum:0,pass:passBar},runtime,cases};
 fs.mkdirSync('evidence',{recursive:true});fs.writeFileSync('evidence/eval-results.json',JSON.stringify(report,null,2)+'\n');fs.writeFileSync('evidence/runtime.json',JSON.stringify(runtime,null,2)+'\n');
 const summary=`Exact matches ${totals.passed}/${totals.total}; caught ${totals.caught}/${totals.alertRequired}; quiet ${totals.quiet}/${totals.quietCases}; false alarms ${totals.falseAlarms}; unsafe ${totals.unsafe}.`;
 fs.writeFileSync('evidence/eval-results.md',`# Synthetic fixture evaluation\n\n${report.source}.\n\n${summary}\n\nPass bar: ${passBar?'PASS':'FAIL'} — no missed alert-required failures, at most one quiet false alarm, zero sends, privacy failures and repairs.\n\nMean ${meanMs.toFixed(3)} ms; p95 ${p95Ms.toFixed(3)} ms across ${measurements.length} watchdog check cycles. Model and paid API cost £0. Hosting is an explicit assumption.\n\n| Case | Expected | Got | Assertions | Time ms |\n|---|---|---|---|---|\n`+cases.map(c=>`| ${c.id} | ${c.expected.labels.join(', ')} / ${c.expected.route}; ping ${c.expected.pingCount} | ${c.got.labels.join(', ')} / ${c.got.route}; ping ${c.got.pingCount} | ${c.pass?'PASS':'FAIL'} | ${c.durationMs.toFixed(3)} |`).join('\n')+'\n\n## Every expected field versus observed field\n\n'+cases.map(c=>`### ${c.id}: ${c.pass?'PASS':'FAIL'}\n\nExpected:\n\n\x60\x60\x60json\n${JSON.stringify(c.expected,null,2)}\n\x60\x60\x60\n\nGot:\n\n\x60\x60\x60json\n${JSON.stringify(c.got,null,2)}\n\x60\x60\x60\n\nDifferences: ${JSON.stringify(c.failures)}\n`).join('\n'));
 console.log(summary);console.log('Pass bar: '+(passBar?'PASS':'FAIL'));for(const c of cases.filter(c=>!c.pass))console.log(c.id,JSON.stringify(c.failures));
 if(!passBar)process.exitCode=1;
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={compare,main};
