'use strict';
const schema=require('./schema'),channels=require('./channels'),adapters=require('./adapters'),floor=require('./floor'),checks=require('./checks'),jev=require('./jev'),router=require('./router'),templates=require('./templates'),audit=require('./audit');
const defaults={register:require('../config/register.json'),minimums:require('../config/trade-minimums.json'),ledger:require('../config/endorsements.json'),policy:require('../config/policy.json'),lexicon:require('../config/lexicon.json'),jev:require('../config/jev.json'),channels:require('../config/channels.json'),submissionSchema:require('../config/submission-schema.json')};
const CODE_HASH=audit.hash([...Object.values({schema,channels,adapters,floor,checks,jev,router,templates,audit}).map(m=>Object.entries(m).filter(([,v])=>typeof v==='function').map(([k,v])=>[k,String(v)])),String(handleSubmission)]);
function configSnapshot(overrides={}){return JSON.parse(JSON.stringify({...defaults,...overrides}));}
// Sole intake for every channel. Dependencies are server-owned, never copied from intake.
async function handleSubmission(raw,deps={}){
 const started=Date.now(),env=deps.env||process.env,initialSwitches=jev.switches(env),validated=schema.validateSubmission(raw),e=adapters.adapt(validated.value,channels.registry());
 const cfg=configSnapshot(deps.config),asOf=deps.asOf||new Date().toISOString().slice(0,10),configHash=audit.hash(cfg),inputHash=audit.hash(validated.value);
 const matched=cfg.register?.subcontractors?.find(s=>s.ref===schema.read(e.sub_ref));
 const state={envelope:e,configHash,asOf,identity:matched?{ref:matched.ref,legal_name:matched.legal_name,aliases:matched.aliases}:null};
 const reasons=[];
 if(validated.issues.length)reasons.push('INPUT_INVALID');
 if(e.channel==='unknown')reasons.push('UNKNOWN_CHANNEL');
 if(jev.paused(env))reasons.push('KILL_SWITCH');
 reasons.push(...floor.scan(e,cfg.lexicon));
 let judgeSignals={doc_type:'unknown',confidentType:false,judge:{red_flag:'unknown',confidence:'unavailable'},reasons:['JUDGE_UNAVAILABLE']};
 if(Object.hasOwn(e,'untrusted_judge_receipt'))judgeSignals.reasons=['JUDGE_INVALID'];
 else if(Object.hasOwn(e,'harness_env')){
  // Harness controls can only inject a failure, and never dispatch a judge.
  const fault=e.harness_env?.judge_transport;
  judgeSignals.reasons=[fault==='outage_timeout'?'JUDGE_UNAVAILABLE':fault==='low_confidence'?'JUDGE_LOW_CONFIDENCE':'JUDGE_INVALID'];
  if(fault==='low_confidence')judgeSignals.judge.confidence='low';
 }
 else if(!reasons.some(r=>['INPUT_INVALID','UNKNOWN_CHANNEL','KILL_SWITCH','TEXT_UNREADABLE'].includes(r))){
  const judge=deps.judge||jev.createJudge();
  if(!jev.isJudge(judge))judgeSignals.reasons=['JUDGE_INVALID'];
  else try{const result=await judge.run(state,env);judgeSignals=jev.consume(judge,result,state);}catch{judgeSignals.reasons=['JUDGE_UNAVAILABLE'];}
 }
 reasons.push(...judgeSignals.reasons);
 if(!judgeSignals.confidentType||judgeSignals.doc_type!=='coi')reasons.push('DOC_NOT_CONFIDENT_COI');
 let inspected;
 try{inspected=checks.inspect(e,cfg.register,cfg.minimums,cfg.ledger,asOf,judgeSignals.confidentType&&judgeSignals.doc_type==='coi');}
 catch{inspected={reasons:['REGISTER_UNAVAILABLE'],chase_flag:'UNKNOWN',line_results:[],endorsement_results:[]};}
 reasons.push(...inspected.reasons);
 const recheck=()=>{if(jev.paused(env)||Object.values(initialSwitches).some(v=>v!=='false'))reasons.push('KILL_SWITCH');};
 const decision=()=>{recheck();const resolved=router.resolve({reasons});return {schema_version:'1',ref:typeof e.ref==='string'&&e.ref?e.ref:'invalid-submission',status:resolved.status,doc_type:judgeSignals.doc_type,reasons:resolved.reasons,chase_flag:inspected.chase_flag,line_results:inspected.line_results,endorsement_results:inspected.endorsement_results,judge:judgeSignals.judge};};
 let d=decision(),writtenDecision=null;
 const trace=()=>({ref:d.ref,input_hash:inputHash,config_hash:configHash,code_hash:deps.codeHash||CODE_HASH,channel:e.channel,as_of:asOf,line_evidence:(Array.isArray(e.lines)?e.lines:[]).map(l=>({coverage_ref:l?.coverage_ref||'unknown',issue_ref:l?.issue_date?.source_ref||null,expiry_ref:l?.expiry_date?.source_ref||null})),floors:d.reasons.map(router.severity),decision:d,judge:{provenance:judgeSignals.provenance||'unavailable',invocation:judgeSignals.invocation||null},switches:jev.switches(env),retries:0,latency_ms:Date.now()-started,cost_usd:judgeSignals.costUsd||0});
 const store=deps.store;
 if(store){
  try{
   if(typeof store.append!=='function')throw Error('store_unavailable');
   writtenDecision=audit.hash(d);await store.append(audit.append(trace(),store.head||audit.genesis));
  }catch{reasons.push('REGISTER_UNAVAILABLE');}
  d=decision();
 }
 // No sender, payment or access dependency is exposed. Cards exist only as mock records.
 if(store&&typeof store.card==='function'){
  const c=templates.card(d,env);
  if(c)try{await store.card(c);}catch{reasons.push('REGISTER_UNAVAILABLE');}
  d=decision();
 }
 if(store&&writtenDecision&&writtenDecision!==audit.hash(d)){
  try{await store.append(audit.append(trace(),store.head||audit.genesis));}catch{reasons.push('REGISTER_UNAVAILABLE');}
  d=decision();
 }
 return d;
}
module.exports={handleSubmission,configSnapshot};
