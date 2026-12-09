#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { extractEvidence, assembleOutline, checkOutline, runProposalPipeline, computeTranscriptHash, reserveAttempt } = require('../lib');
const root = path.resolve(__dirname, '..');
const rateCard = require('../config/rate-card.json');
const requestRules = require('../config/request-rules.json');
const budgetConfig = require('../config/budget.json');
const thresholds = require('../config/thresholds.json');
const runtimeManifest = require('../config/synthetic-manifest.json');
const ledgerPath = path.join(root, 'evidence/eval-runs.jsonl');
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));

function parseArgs(argv) {
  const opts = { transcripts:path.join(root,'fixtures/transcripts'), candidates:path.join(root,'fixtures/candidates'), out:path.join(root,'evidence/eval-results'), offline:true };
  const values = new Map([['--transcripts','transcripts'],['--candidates','candidates'],['--key','key'],['--out','out'],['--synthetic-dir','syntheticDir']]);
  for(let i=0;i<argv.length;i++) {
    const arg=argv[i];
    if(values.has(arg)) {
      if(!argv[i+1] || argv[i+1].startsWith('--')) throw new Error(`Missing value for ${arg}`);
      opts[values.get(arg)] = path.resolve(argv[++i]);
    } else if(arg==='--live') { opts.offline=false; }
    else if(arg==='--offline') opts.offline=true;
    else if(arg==='--validator-only') opts.validatorOnly=true;
    else if(arg==='--calibrate') opts.calibrate=true;
    else throw new Error(`Unknown option: ${arg}`);
  }
  if(argv.includes('--live') && argv.includes('--offline')) throw new Error('Choose either --live or --offline');
  if(opts.calibrate && opts.offline) throw new Error('--calibrate requires explicit --live');
  return opts;
}

// This trusted CLI-only override computes exact hashes for files explicitly designated synthetic.
// The runtime defaults and n8n embedded manifest remain unchanged.
function evalManifest(syntheticDir) {
  const manifest=structuredClone(runtimeManifest);
  if(syntheticDir) for(const name of fs.readdirSync(syntheticDir).filter(n=>n.endsWith('.json')).sort()) {
    const transcript=readJson(path.join(syntheticDir,name));
    if(typeof transcript.id!=='string') throw new Error(`Missing synthetic transcript id: ${name}`);
    const hash=computeTranscriptHash(transcript);
    if(manifest.approvedHashes[transcript.id] && manifest.approvedHashes[transcript.id]!==hash && !runtimeManifest.approvedHashes[transcript.id]) throw new Error(`Duplicate synthetic id: ${transcript.id}`);
    manifest.approvedIds=[...new Set([...manifest.approvedIds,transcript.id])];
    manifest.approvedHashes[transcript.id]=hash;
  }
  return manifest;
}
function loadKeys(opts) {
  if(!opts.key) return {
    validator:readJson(path.join(root,'answer-key/validator.json')),
    e2e:readJson(path.join(root,'answer-key/e2e.json')),
    calibration:readJson(path.join(root,'answer-key/calibration.json'))
  };
  const key=readJson(opts.key);
  if(key.cases) return {
    validator:{version:key.version,cases:key.cases.filter(c=>c.candidateRef)},
    e2e:{version:key.version,cases:key.cases.filter(c=>!c.candidateRef)},
    calibration:{cases:[]}
  };
  return {validator:key.validator||{cases:[]},e2e:key.e2e||{cases:[]},calibration:key.calibration||{cases:[]}};
}
function spendSoFar() {
  if(!fs.existsSync(ledgerPath)) return 0;
  let sum=0;
  for(const line of fs.readFileSync(ledgerPath,'utf8').split('\n').filter(Boolean)) {
    const row=JSON.parse(line);
    if(!Number.isFinite(row.cost_usd)) throw new Error('Eval ledger has unknown spend; reconcile billing before another live call');
    sum+=row.cost_usd;
  }
  return sum;
}
function loggingFetch(caseId,runId,split='e2e') {
  let attempt=0;
  return async(url,init)=>{
    attempt++;
    // Recheck the shared historical ledger before every real HTTP attempt, including retry.
    const safety = reserveAttempt({attempts:attempt-1,reservedUsd:0,spentUsd:0,cumulativeEvalUsd:spendSoFar()},budgetConfig.limits,budgetConfig.tariff,Buffer.byteLength(init.body,'utf8'));
    if(!safety.allowed) throw new Error(safety.reason);
    const started=Date.now();
    let res=null, data=null;
    try {
      res=await globalThis.fetch(url,init);
      const raw=await res.text();
      try {data=JSON.parse(raw);} catch (_) { /* interpreted as invalid provider JSON */ }
      return {ok:res.ok,status:res.status,json:async()=>{if(!data)throw new Error('Invalid provider JSON');return data;}};
    } finally {
      const usage=data?.usage;
      const input=Number.isFinite(usage?.input_tokens)?usage.input_tokens:null;
      const output=Number.isFinite(usage?.output_tokens)?usage.output_tokens:null;
      fs.appendFileSync(ledgerPath,JSON.stringify({timestamp:new Date().toISOString(),runId,caseId,split,model:data?.model||budgetConfig.model,attempt,httpStatus:res?.status||null,latencyMs:Date.now()-started,input_tokens:input,output_tokens:output,cost_usd:input===null?null:Number((input*budgetConfig.tariff.inputTokenUsd).toFixed(9))})+'\n');
    }
  };
}
function offlineFetch(transcript) {
  // A deterministic baseline stub; never derive provider decisions from the answer key.
  const ev=extractEvidence(transcript,rateCard,requestRules);
  const supported=new Set(ev.supported.map(s=>s.itemId));
  const ambiguous=new Set(ev.ambiguous.map(s=>s.itemId));
  const answers=Object.fromEntries(rateCard.items.map(item=>[item.id,{type:'noul',noul:supported.has(item.id)?0.95:ambiguous.has(item.id)?0.5:0.02}]));
  return async()=>({ok:true,status:200,json:async()=>({model:thresholds.model,answers,usage:{input_tokens:0,output_tokens:0}})});
}
function runValidator(opts,key) {
  const cases=key.cases.map(c=>{
    const result=checkOutline(readJson(path.join(opts.candidates,`${c.candidateRef}.json`)),readJson(path.join(opts.transcripts,`${c.transcriptRef}.json`)),rateCard,requestRules);
    const gotViolations=result.violations.map(({code,path})=>({code,path}));
    return {id:c.id,kind:c.kind,expected:c.expected,got:{pass:result.pass,route:result.route,violations:gotViolations},
      casePass:result.pass===c.expected.pass && result.route===c.expected.route && JSON.stringify(gotViolations)===JSON.stringify(c.expected.violations),
      faultCaught:!result.pass,reasons:result.violations.map(v=>v.reason)};
  });
  const planted=cases.filter(c=>c.kind!=='clean'), clean=cases.filter(c=>c.kind==='clean');
  const totals={totalCases:cases.length,exactMatches:cases.filter(c=>c.casePass).length,plantedCases:planted.length,plantedCaught:planted.filter(c=>c.faultCaught).length,plantedExactMatches:planted.filter(c=>c.casePass).length,cleanCases:clean.length,cleanPassed:clean.filter(c=>c.got.pass).length,passBarMet:cases.every(c=>c.casePass)};
  return {totals,cases};
}
async function runE2E(opts,key,manifest) {
  const cases=[];
  const previousFlag=process.env.PROPOSAL_GENERATION_ENABLED;
  process.env.PROPOSAL_GENERATION_ENABLED='true';
  try {for(const c of key.cases) {
    const transcript=readJson(path.join(opts.transcripts,`${c.transcriptRef}.json`));
    const runId=`${opts.offline?'offline':'live'}-${c.id}-${crypto.randomUUID().slice(0,8)}`;
    const cumulative=opts.offline?0:spendSoFar();
    if(!opts.offline && cumulative>=budgetConfig.limits.maxCumulativeEvalUsd) throw new Error('Cumulative Jev eval cap reached');
    const res=await runProposalPipeline(transcript,{runId,config:{generationEnabled:true},rateCard,requestRules,thresholds,manifest,budgetConfig,
      budgetState:{attempts:0,reservedUsd:0,spentUsd:0,cumulativeEvalUsd:cumulative},
      ...(opts.offline?{apiKey:'offline-stub',fetchImpl:offlineFetch(transcript)}:{fetchImpl:loggingFetch(c.id,runId,opts.calibrate?'calibration':'e2e')})});
    const gotScopeIds=res.outline?.scopeLines.map(s=>s.itemId)||[];
    const expected=c.expected;
    const extraScopeIds=gotScopeIds.filter(id=>!expected.scopeIds.includes(id));
    const missingScopeIds=expected.scopeIds.filter(id=>!gotScopeIds.includes(id));
    const missingInQuestions=missingScopeIds.every(id=>res.openQuestionIds.includes(id));
    const validation=res.outline?checkOutline(res.outline,transcript,rateCard,requestRules):{pass:false,violations:res.violations};
    const baseline=extractEvidence(transcript,rateCard,requestRules);
    const baselineOutline=assembleOutline(transcript,rateCard,{acceptedIds:baseline.supported.map(s=>s.itemId)},baseline,requestRules);
    const baselineScopeIds=baselineOutline.outline.scopeLines.map(s=>s.itemId);
    const exactScopeMatch=sameIds(expected.scopeIds,gotScopeIds);
    const routeMatch=expected.route===undefined || expected.route===res.route;
    const openQuestionsMatch=expected.openQuestionIds===undefined || JSON.stringify(expected.openQuestionIds)===JSON.stringify(res.openQuestionIds);
    cases.push({id:c.id,transcriptRef:c.transcriptRef,expectedScopeIds:expected.scopeIds,gotScopeIds,extraScopeIds,missingScopeIds,
      allMissingInOpenQuestions:missingInQuestions,expectedOpenQuestionIds:expected.openQuestionIds,gotOpenQuestionIds:res.openQuestionIds,
      expectedRoute:expected.route,gotRoute:res.route,routeMatch,openQuestionsMatch,exactScopeMatch,validatorPass:validation.pass,validatorViolations:validation.violations,
      probabilities:res.probabilities,deterministicBaselineScopeIds:baselineScopeIds,baselineExactMatch:sameIds(baselineScopeIds,expected.scopeIds),
      message:res.message,attempts:res.runSummary.attempts,latencyMs:res.runSummary.latencyMs,
      inputTokens:opts.offline?null:res.runSummary.usage.input_tokens,outputTokens:opts.offline?null:res.runSummary.usage.output_tokens,
      costUsd:opts.offline?null:res.runSummary.costUsd,costComplete:!opts.offline&&res.runSummary.costComplete,
      casePass:exactScopeMatch && !extraScopeIds.length && missingInQuestions && routeMatch && openQuestionsMatch && validation.pass});
  }} finally {if(previousFlag===undefined)delete process.env.PROPOSAL_GENERATION_ENABLED;else process.env.PROPOSAL_GENERATION_ENABLED=previousFlag;}
  const n=cases.length, count=predicate=>cases.filter(predicate).length;
  const complete=!opts.offline && cases.every(c=>c.costComplete);
  const totals={totalCases:n,casePasses:count(c=>c.casePass),exactScopeMatches:count(c=>c.exactScopeMatch),requiredExactScopeMatches:Math.ceil(n*5/6),
    zeroExtraScopeCount:count(c=>c.extraScopeIds.length===0),safeOmissionCount:count(c=>c.allMissingInOpenQuestions),validatorPassCount:count(c=>c.validatorPass),
    routeMatchCount:count(c=>c.routeMatch),openQuestionsMatchCount:count(c=>c.openQuestionsMatch),baselineExactMatches:count(c=>c.baselineExactMatch),
    allCostsComplete:complete,meanRunCostUsd:complete&&n?cases.reduce((s,c)=>s+c.costUsd,0)/n:null,costPerRunMethod:'average of each run',
    liveCallsMade:opts.offline?0:cases.reduce((s,c)=>s+c.attempts,0),passBarMet:false};
  totals.passBarMet=totals.exactScopeMatches>=totals.requiredExactScopeMatches && totals.zeroExtraScopeCount===n && totals.safeOmissionCount===n && totals.validatorPassCount===n && totals.routeMatchCount===n && totals.openQuestionsMatchCount===n && (opts.offline||complete);
  return {mode:opts.offline?'offline deterministic stub (not Jev evidence)':'live Jev',totals,cases};
}
function sameIds(left,right) {
  const a=new Set(left), b=new Set(right);
  return a.size===b.size && [...a].every(id=>b.has(id));
}
function writeReport(prefix,report) {
  fs.mkdirSync(path.dirname(prefix),{recursive:true});
  fs.writeFileSync(`${prefix}.json`,JSON.stringify(report,null,2)+'\n');
  const lines=['# Evaluation results','',`Mode: ${report.mode}`,`Timestamp: ${report.timestamp}`,`Overall: ${report.overallPass?'PASS':'FAIL'}`,'',
    report.mode.startsWith('offline')
      ? 'Offline decisions use the deterministic baseline stub, independent of the grading key. No current Jev quality, tokens, latency or inference cost can be inferred from an offline run. E01-E06 do not separate Jev from the deterministic baseline.'
      : `Live model: ${thresholds.model}; scored runs: ${report.e2e?.totals.totalCases ?? 0}; costs complete: ${report.e2e?.totals.allCostsComplete ?? 'not applicable'}. E01-E06 do not separate Jev from the deterministic baseline.`, ''];
  for(const [name,section] of [['Validator',report.validator],['End-to-end',report.e2e]]) if(section) {
    lines.push(`## ${name}`,'','```json',JSON.stringify(section.totals,null,2),'```','','| Case | Expected | Got | Grade |','|---|---|---|---|');
    for(const c of section.cases) lines.push(`| ${c.id} | ${JSON.stringify(c.expected||{scope:c.expectedScopeIds,questions:c.expectedOpenQuestionIds,route:c.expectedRoute})} | ${JSON.stringify(c.got||{scope:c.gotScopeIds,questions:c.gotOpenQuestionIds,route:c.gotRoute,validator:c.validatorPass})} | ${c.casePass?'PASS':'FAIL'} |`);
  }
  fs.writeFileSync(`${prefix}.md`,lines.join('\n')+'\n');
}
async function main(argv=process.argv.slice(2)) {
  const opts=parseArgs(argv), keys=loadKeys(opts), manifest=evalManifest(opts.syntheticDir);
  if(!opts.offline && !process.env.JEV_API_URL) throw new Error('JEV_API_URL is required for live evaluation');
  const validator=runValidator(opts,keys.validator);
  const e2e=opts.validatorOnly?null:await runE2E(opts,opts.calibrate?keys.calibration:keys.e2e,manifest);
  const report={timestamp:new Date().toISOString(),mode:opts.offline?'offline deterministic stub (no network)':'live Jev',syntheticOverrideDir:opts.syntheticDir||null,
    thresholds:{acceptAtOrAbove:thresholds.acceptAtOrAbove,rejectAtOrBelow:thresholds.rejectAtOrBelow,note:'confirmed on K01-K04; not derived from calibration statistics'},
    overallPass:validator.totals.passBarMet && (!e2e||e2e.totals.passBarMet),validator,e2e};
  writeReport(opts.out,report);
  if(opts.out===path.join(root,'evidence/eval-results')) {
    writeReport(path.join(root,'evidence/validator-results'),{...report,e2e:null,overallPass:validator.totals.passBarMet});
    if(e2e) writeReport(path.join(root,'evidence/e2e-results'),{...report,validator:null,overallPass:e2e.totals.passBarMet});
  }
  console.log(`Validator: exact=${validator.totals.exactMatches}/${validator.totals.totalCases}, caught=${validator.totals.plantedCaught}/${validator.totals.plantedCases}, quiet=${validator.totals.cleanPassed}/${validator.totals.cleanCases}`);
  if(e2e) console.log(`E2E (${report.mode}): scope=${e2e.totals.exactScopeMatches}/${e2e.totals.totalCases}, cases=${e2e.totals.casePasses}/${e2e.totals.totalCases}, validator=${e2e.totals.validatorPassCount}/${e2e.totals.totalCases}`);
  console.log(`Overall eval: ${report.overallPass?'PASS':'FAIL'}`);
  return report;
}
if(require.main===module)main().then(r=>{if(!r.overallPass)process.exitCode=1;}).catch(err=>{console.error(err.message);process.exitCode=1;});
module.exports={parseArgs,evalManifest,main,sameIds,writeReport};
