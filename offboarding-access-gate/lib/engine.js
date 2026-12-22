'use strict';
const {enter}=require('./adapters'),{adapt}=require('./channels'),{collectText}=require('./text'),{check}=require('./checks'),{accumulate}=require('./router'),{classify}=require('./jev'),{render}=require('./card'),audit=require('./audit'),{id}=require('./schema');
function switches(env={}){return {GATE_ENABLED:env.GATE_ENABLED===undefined||env.GATE_ENABLED==='true',JUDGE_ENABLED:env.JUDGE_ENABLED===undefined||env.JUDGE_ENABLED==='true'};}
async function run(raw,deps={}){
 let text=[],originalText='Unreadable request; person review required.',reasons=[],judge={judge_state:'NOT_NEEDED',advisory_labels:[],provenance:'none',calls:0,usage:null,cost:0,latencyMs:0},value,ref='unattributed',inputDigest=null;
 const env=deps.env||{},sw=switches(env),now=deps.now??new Date().toISOString();
 try{
  if(!sw.GATE_ENABLED){try{originalText=enter(raw).raw;text=collectText(originalText);}catch{}reasons=['GATE_DISABLED'];}
  else{
   let e;try{e=enter(raw);}catch{e={raw:null,input:null};reasons.push('SCHEMA_INVALID');}
   value=e.input;originalText=e.raw;text=collectText(e.raw);inputDigest=audit.hash(value);if(id(value?.ref))ref=value.ref;
   if(text.length)reasons.push('FREE_TEXT_NEEDS_PERSON');
   try{if(deps.snapshot&&await deps.snapshot(value)!==value)throw Error('snapshot must preserve the normalised input');reasons.push(...check(value,value,undefined,now));if(!adapt(value?.channel,value).known)reasons.push('UNKNOWN_CHANNEL');}catch{reasons.push('INTERNAL_ERROR');}
   judge=await classify(text,{transport:deps.transport,budget:deps.budget,mode:deps.mode??'off',enabled:sw.JUDGE_ENABLED,key:deps.key,endpoint:deps.endpoint});
   reasons.push(...judge.reasons);
  }
 }catch{reasons.push('INTERNAL_ERROR');}
 let decision=accumulate(reasons),record;
 const finish=()=>({ref,...decision,judge_state:judge.judge_state,advisory_labels:judge.advisory_labels,card:render(decision,originalText),audit_ref:record?'audit-'+record.hash.slice(0,32):'audit-unavailable'});
 try{
  record=audit.append({ref,at:now,inputDigest,sourceDigest:deps.sourceDigest??audit.sourceDigest(),configDigest:audit.hash([require('../config/gate.json'),require('../config/sources.json'),require('../config/rules.json')]),mode:deps.mode??'off',switches:sw,source_coverage:Array.isArray(value?.exports)?value.exports.map(e=>({source_system:['DIRECTORY','APPS','CREDENTIALS','AUTOMATIONS'].includes(e?.source_system)?e.source_system:null,coverage:['COMPLETE','PARTIAL','FAILED'].includes(e?.coverage)?e.coverage:null})):[],reasons:decision.reasons,judge_state:judge.judge_state,provenance:judge.provenance,latencyMs:judge.latencyMs,usage:judge.usage,cost:judge.cost},deps.previousHash);
  if(!deps.persist||await deps.persist(record)!==true)throw Error('audit persistence');
 }catch{record=null;if(sw.GATE_ENABLED)reasons.push('INTERNAL_ERROR');decision=accumulate(reasons);}
 const output=finish();if(deps.observe)try{deps.observe({audit:record,judge,switches:sw});}catch{}
 return output;
}
module.exports={run,switches};
