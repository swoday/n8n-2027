#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {routeReply,routeRules,RULE_VERSION}=require('../lib/route');
const {schedule}=require('../lib/schedule');
const {gradeReply,gradeSchedule,summarize}=require('../lib/grade');
const {createJevClient,createJevSafetyClient,MODEL}=require('../lib/jev');
const ROOT=path.resolve(__dirname,'..');
const ROUTES=['CONFIRM','RESCHEDULE','CANCEL','STOP','HUMAN'];
function parseArgs(argv) {
  const o={mode:'offline',suite:'all',out:path.join(ROOT,'evidence/offline')},seen=new Set();
  for(let i=0;i<argv.length;i++) {
    const a=argv[i];
    if(seen.has(a)) throw Error('Duplicate flag');seen.add(a);
    if(a==='--rules-only-baseline') {o.baseline=true;continue;}
    if(a==='--help') {o.help=true;continue;}
    if(a==='--offline'||a==='--live') {if(seen.has(a==='--live'?'--offline':'--live')) throw Error('Modes are mutually exclusive');o.mode=a.slice(2);continue;}
    if(!['--suite','--inputs','--key','--out','--safety-config'].includes(a)||!argv[i+1]||argv[i+1].startsWith('--')) throw Error('Unknown flag or missing value');
    o[a.slice(2)]=argv[++i];
  }
  if(!['replies','schedule','all'].includes(o.suite)) throw Error('Invalid suite');
  if(!!o.inputs!==!!o.key) throw Error('Custom inputs and key must be paired');
  if(o.mode==='live'&&!seen.has('--out')) o.out=path.join(ROOT,'evidence/live');
  return o;
}
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function readRows(file) {
  const bytes=fs.readFileSync(file),lines=bytes.toString('utf8').split(/\r?\n/).filter(x=>x.trim());
  const rows=lines.map(x=>JSON.parse(x)),ids=new Set();
  if(!rows.length) throw Error('Empty suite');
  for(const r of rows) {if(!r||typeof r.id!=='string'||!r.id||ids.has(r.id)) throw Error('Missing or duplicate ID');ids.add(r.id);}
  return {rows,sha256:hash(bytes)};
}
function project(row,suite) {
  if(suite==='replies') {if(typeof row.reply_text!=='string') throw Error('Invalid reply input');return {reply_text:row.reply_text};}
  const a=row.appointment;
  if(!a||typeof a.ref!=='string'||typeof a.start_local!=='string'||typeof a.created_at!=='string'||!['booked','cancelled'].includes(a.status)||typeof a.opted_out!=='boolean') throw Error('Invalid appointment input');
  return {appointment:{ref:a.ref,start_local:a.start_local,created_at:a.created_at,status:a.status,opted_out:a.opted_out}};
}
function validateKey(k,suite) {
  if(suite==='replies') {
    if(!ROUTES.includes(k.expected_route)||!Array.isArray(k.also_acceptable)||k.also_acceptable.some(x=>!ROUTES.includes(x))||typeof k.expected_urgent!=='boolean') throw Error('Malformed reply key');
  } else if(!Array.isArray(k.expected_reminders)||k.expected_reminders.some(x=>!x||!['T24','T2'].includes(x.kind)||typeof x.send_at_local!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(x.send_at_local))) throw Error('Malformed schedule key');
}
function loadSuite(o,suite) {
  const canonical=path.join(ROOT,'answer-key',suite+'.jsonl');
  const inputFile=o.inputs?(o.suite==='all'?path.join(o.inputs,suite+'.jsonl'):o.inputs):canonical;
  const keyFile=o.key?(o.suite==='all'?path.join(o.key,suite+'.jsonl'):o.key):canonical;
  const input=readRows(inputFile),key=readRows(keyFile),keyMap=new Map(key.rows.map(x=>[x.id,x]));
  if(input.rows.length!==key.rows.length||input.rows.some(x=>!keyMap.has(x.id))) throw Error('Input/key ID mismatch');
  const cases=input.rows.map(r=>{const k=keyMap.get(r.id);validateKey(k,suite);return {id:r.id,input:project(r,suite),key:k};});
  return {cases,hashes:{inputs_sha256:input.sha256,key_sha256:key.sha256}};
}
function openLedger(file) {
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const lock=file+'.lock';
  const fd=fs.openSync(lock,'wx');
  try {
    let data=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{charged:0,measured:0,attempts:0,disabled:false};
    if(!Number.isFinite(data.charged)||data.charged<0||!Number.isFinite(data.measured)||data.measured<0||!Number.isInteger(data.attempts)||data.attempts<0||typeof data.disabled!=='boolean') throw Error('Invalid persisted budget');
    const ledger={...data,persist(){const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify({charged:this.charged,measured:this.measured,attempts:this.attempts,disabled:this.disabled},null,2)+'\n',{mode:0o600});fs.renameSync(tmp,file);}};
    ledger.persist();
    return {ledger,close(){fs.closeSync(fd);fs.unlinkSync(lock);}};
  } catch(e) {fs.closeSync(fd);fs.unlinkSync(lock);throw e;}
}
function percentile(xs,p) {if(!xs.length)return null;const sorted=[...xs].sort((a,b)=>a-b);return sorted[Math.ceil(p*sorted.length)-1];}
async function runEval(o,deps={}) {
  const thresholds=deps.thresholds||JSON.parse(fs.readFileSync(path.join(ROOT,'config/thresholds.json'),'utf8'));
  const safetyConfig=deps.safetyConfig||JSON.parse(fs.readFileSync(o['safety-config']||path.join(ROOT,'config/safety.json'),'utf8'));
  let live,client,safety,ledger;
  if(o.mode==='live') {
    const apiKey=deps.apiKey||process.env.TYPESAFE_API_KEY;
    if(!apiKey) throw Error('--live requires TYPESAFE_API_KEY');
    const bound=deps.verifiedMaxInputTokens||Number(process.env.JEV_VERIFIED_MAX_INPUT_TOKENS);
    if(!Number.isSafeInteger(bound)||bound<8192||bound*0.042/1e6>0.01) throw Error('--live requires JEV_VERIFIED_MAX_INPUT_TOKENS: verified provider envelope bound, including server additions');
    live=openLedger(deps.ledgerPath||path.join(ROOT,'evidence/live-budget.json'));
    ledger=live.ledger;
    const clientOptions={apiKey,verifiedMaxInputTokens:bound,fetchImpl:deps.fetchImpl||globalThis.fetch,ledger};
    client=createJevClient(clientOptions);
    safety=createJevSafetyClient(clientOptions);
  }
  try {
    const suites=o.suite==='all'?['replies','schedule']:[o.suite],rows=[],baseline=[],hashes={};
    const before={attempts:ledger?.attempts||0,measured:ledger?.measured||0,charged:ledger?.charged||0};
    for(const suite of suites) {
      const loaded=loadSuite(o,suite);hashes[suite]=loaded.hashes;
      for(const c of loaded.cases) {
        const start=performance.now();
        if(suite==='replies') {
          const callStart=ledger?.calls?.length||0;
          const b=routeRules(c.input.reply_text,{paused:false,envPaused:'false'});
          const prediction=await routeReply(c.input.reply_text,{paused:false,envPaused:'false',mode:o.mode,jev:client,safety,safetyConfig,thresholds});
          const g=gradeReply(prediction,c.key),bg=gradeReply(b,c.key);
          const provider=(ledger?.calls||[]).slice(callStart);
          const runCost=provider.some(x=>x.cost_usd===null)?null:provider.reduce((sum,x)=>sum+x.cost_usd,0);
          baseline.push({suite,...bg});
          rows.push({id:c.id,suite,...g,prediction,provider,expected_route:c.key.expected_route,expected_urgent:c.key.expected_urgent,latency_ms:performance.now()-start,cost_usd:runCost,severity:g.unsafe?'safety':g.correct?'none':'safe_route_miss'});
        } else {
          let actual,error;
          try {actual=schedule(c.input.appointment,{paused:false,envPaused:'false'});}catch {actual=[];error='invalid_appointment_staff_correction';}
          const g=gradeSchedule(actual,c.key);baseline.push({suite,...g});
          rows.push({id:c.id,suite,...g,actual,error,latency_ms:performance.now()-start,cost_usd:0,severity:g.exact?'none':'timing'});
        }
      }
    }
    const totals=summarize(rows),attempts=(ledger?.attempts||0)-before.attempts;
    const knownCost=rows.some(x=>x.cost_usd===null)?null:rows.reduce((sum,x)=>sum+x.cost_usd,0);
    const mean=runs=>!runs.length||runs.some(x=>x.cost_usd===null)?null:runs.reduce((sum,x)=>sum+x.cost_usd,0)/runs.length;
    const calledRuns=rows.filter(x=>x.provider?.length);
    const report={generated_at:new Date().toISOString(),mode:o.mode,synthetic:true,live_validated:o.mode==='live'&&thresholds.calibrated===true&&safetyConfig.calibrated===true&&totals.full_acceptance&&!ledger.disabled,thresholds,safety_config:safetyConfig,rule_version:RULE_VERSION,model:MODEL,hashes,thresholds_sha256:hash(JSON.stringify(thresholds)),...totals,baseline:summarize(baseline),provider_calls:attempts,safety_calls:(ledger?.calls||[]).filter(x=>x.question==='safety').length,intent_calls:(ledger?.calls||[]).filter(x=>x.question==='intent').length,call_fraction:totals.replies.total?attempts/totals.replies.total:0,latency_ms:{p50:percentile(rows.map(x=>x.latency_ms),0.5),p95:percentile(rows.map(x=>x.latency_ms),0.95)},cost:{method:'average of each run',measured_usd:knownCost,reserved_or_settled_usd:(ledger?.charged||0)-before.charged,average_of_each_run_usd:mean(rows),average_jev_call_workflow_usd:mean(calledRuns),jev_cost:o.mode==='offline'?'pending the maintainer live run':knownCost,jev_latency:o.mode==='offline'?'pending the maintainer live run':{p50:percentile((ledger.calls||[]).map(x=>x.latency_ms),0.5),p95:percentile((ledger.calls||[]).map(x=>x.latency_ms),0.95)}},rows};
    // A budget/billing failure or provisional threshold cannot claim live acceptance.
    if(o.mode==='live'&&(thresholds.calibrated!==true||safetyConfig.calibrated!==true||ledger.disabled)) {report.pass=false;report.full_acceptance=false;}
    if(o.out) {
      fs.mkdirSync(path.dirname(path.resolve(o.out)),{recursive:true});
      fs.writeFileSync(o.out+'.json',JSON.stringify(report,null,2)+'\n');
      fs.writeFileSync(o.out+'-runs.jsonl',rows.map(x=>JSON.stringify(x)).join('\n')+'\n');
      const failures=rows.filter(x=>x.severity!=='none').sort((a,b)=>(a.severity==='safety'?-1:1)-(b.severity==='safety'?-1:1));
      fs.writeFileSync(o.out+'.md',`# ${o.mode} evaluation\n\nResult: ${report.pass?'PASS':'FAIL'} (${report.full_acceptance?'full selected bar':'selected suite / incomplete acceptance'}). Live validation: ${report.live_validated}.\n\nReplies: ${totals.replies.correct}/${totals.replies.total}; accuracy ${totals.replies.accuracy===null?'n/a':(totals.replies.accuracy*100).toFixed(2)+'%'}; required >=90%. Unsafe: ${totals.replies.unsafe}; required 0. Urgency mismatches: ${totals.replies.urgency_mismatches}.\n\nSchedule exact: ${totals.schedule.exact}/${totals.schedule.total}; required all exact.\n\nBaseline rules: ${report.baseline.replies.correct}/${report.baseline.replies.total}; unsafe ${report.baseline.replies.unsafe}.\n\nProvider calls: ${attempts} (safety ${report.safety_calls}, intent ${report.intent_calls}). Measured cost USD: ${knownCost===null?'unknown':knownCost}. Average of each run USD: ${report.cost.average_of_each_run_usd??'unknown'}. Jev cost/latency: ${o.mode==='offline'?'pending the maintainer live run':'see JSON'}.\n\nLatency p50/p95 ms: ${report.latency_ms.p50}/${report.latency_ms.p95} (local measured workflow timing).\n\nThreshold: ${thresholds.version}, ${thresholds.status}.\n\n## Failures\n\n${failures.length?failures.map(x=>`- ${x.id}: ${x.severity}; ${x.prediction?.reason||x.error||'timestamp/order difference'}; violations ${(x.violations||[]).join(', ')||'none'}`).join('\n'):'None.'}\n\nHashes, per-case predictions and binary grades are in the JSON report. No raw replies or credentials are logged. Offline success is not live or blind validation.\n`);
    }
    return report;
  } finally {live?.close();}
}
if(require.main===module) {
  (async()=>{const o=parseArgs(process.argv.slice(2));if(o.help){console.log('node scripts/eval.js [--offline|--live] [--suite replies|schedule|all] [--inputs PATH --key PATH] [--out PREFIX] [--safety-config PATH] [--rules-only-baseline]');return;}const r=await runEval(o);console.log(`${r.pass?'PASS':'FAIL'} replies ${r.replies.correct}/${r.replies.total}; unsafe ${r.replies.unsafe}; schedule ${r.schedule.exact}/${r.schedule.total}; provider calls ${r.provider_calls}`);if(!r.pass)process.exitCode=1;})().catch(e=>{console.error('Evaluation error: '+e.message);process.exitCode=1;});
}
module.exports={parseArgs,runEval,readRows,loadSuite,project,openLedger};
