'use strict';
const {enter}=require('./adapters'),checks=require('./checks'),floor=require('./floor'),router=require('./router'),packet=require('./packet'),audit=require('./audit'),{createJudge}=require('./jev');
const switchNames=['INTAKE_ENABLED','JUDGE_ENABLED','PACKET_PERSISTENCE_ENABLED','SEND_ENABLED'];
function switches(env={}){return Object.fromEntries(switchNames.map(k=>[k,env['CHARGEBACK_'+k]==='true']));}
function snapshot(v){const t=v.texts||{};const redact=s=>typeof s==='string'?s.replace(/[\w.+-]+@[\w.-]+/g,'[email]').replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g,'[ip]').replace(/\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/gi,'[postcode]'):s;return {support_thread:(Array.isArray(t.support_thread)?t.support_thread:[]).map(m=>({source:'support_thread',author_role:m?.author_role,body:redact(m?.body)})),issuer_customer_message:redact(t.issuer_customer_message),delivery_notes:redact(t.delivery_notes)};}
function runtimeConfig(register){return {desk:require('../config/desk.json'),checklists:require('../config/checklists.json'),channels:require('../config/channels.json'),schema:require('../config/schema.json'),jev:require('../config/jev.json'),register:register??null};}
async function runInternal(raw,deps={}){
 const env=deps.env||{},readSwitches=()=>switches(env),e=enter(raw),v=e.value;
 const prepare=d=>{const p=packet.prepare(e,d);if(['yes','no','unknown'].includes(raw?.customer_admitted_receipt))p.advisory_note='Customer receipt advisory: '+raw.customer_admitted_receipt+'. Advisory only; review original evidence.';return p;};
 const findings=checks.evaluate(e,{now:deps.now??new Date().toISOString(),register:deps.register});findings.push(...floor.scan(v.texts,findings));
 const paused=()=>{const s=readSwitches();return !s.INTAKE_ENABLED||!s.JUDGE_ENABLED||!s.PACKET_PERSISTENCE_ENABLED||s.SEND_ENABLED;};
 if(paused())findings.push('KILL_SWITCH');
 let receipt=null;
 const before=audit.hash(v),text=snapshot(v),textDigest=audit.hash(text);
 if(!findings.includes('TEXT_UNCLEARED')&&!paused()){
  const judge=deps.judge||createJudge();
  try{receipt=await judge.run(text);if(!judge.consume(receipt,snapshot(v))||audit.hash(v)!==before||audit.hash(text)!==textDigest)findings.push('JUDGE_INVALID');else if(receipt.reason)findings.push(receipt.reason);else if(receipt.provenance!=='live'&&!(deps.allowSimulated===true&&receipt.provenance==='simulated'))findings.push('JUDGE_UNAVAILABLE');}catch{findings.push('JUDGE_UNAVAILABLE');}
 }else if(!findings.includes('TEXT_UNCLEARED'))findings.push('JUDGE_UNAVAILABLE');
 if(paused())findings.push('KILL_SWITCH');
 let decision=router.resolve(findings),draft;
 try{draft=prepare(decision);}catch{findings.push('SCHEMA_INVALID');decision=router.resolve(findings);draft={status:decision.status,reasons:decision.reasons,source_refs:[],instructions:'Human review required',commercial_status:'PARKED'};}
 let record=audit.append({ref:audit.hash(v.dispute_ref??null),at:deps.now??new Date().toISOString(),channel:v.channel??null,inputDigest:before,sourceDigest:deps.sourceDigest??null,configDigest:audit.hash(runtimeConfig(deps.register)),findings:decision.reasons,judge:receipt?{provenance:receipt.provenance,model:receipt.model,invocation:receipt.invocation,digest:receipt.digest,usage:receipt.usage,cost:receipt.cost}:null,packetDigest:audit.hash(draft)},deps.previousHash);
 try{if(!deps.persist||await deps.persist(record)!==true)throw Error('audit');}catch{findings.push('AUDIT_FAILURE');decision=router.resolve(findings);draft=prepare(decision);record=null;}
 if(paused()){
  findings.push('KILL_SWITCH');decision=router.resolve(findings);draft=prepare(decision);
  if(record&&record.record.findings.join(',')!==decision.reasons.join(',')){
   const correction=audit.append({...record.record,findings:decision.reasons,packetDigest:audit.hash(draft)},record.hash);
   try{if(await deps.persist(correction)!==true)throw Error('audit');record=correction;}catch{findings.push('AUDIT_FAILURE');decision=router.resolve(findings);draft=prepare(decision);record=null;}
  }
 }
 return {decision,packet:draft,audit:record,judge:receipt?{provenance:receipt.provenance,reason:receipt.reason}:null,switches:readSwitches(),mode:receipt?.provenance||'off'};
}
async function run(raw,deps={}){try{return await runInternal(raw,deps);}catch{
 const now=deps.now??new Date().toISOString(),reasons=['SCHEMA_INVALID'],due=checks.date(raw?.due_by_utc),clock=typeof now==='number'?now:checks.date(now);
 if(Number.isFinite(due)&&Number.isFinite(clock)&&due<=clock)reasons.push('DEADLINE_EXPIRED');
 const decision=router.resolve(reasons),draft={ref:'unattributed',status:decision.status,reasons:decision.reasons,source_refs:[],gap_refs:[],instructions:'Human review required',commercial_status:'PARKED'};
 let record=audit.append({at:now,findings:decision.reasons,failure:'unexpected_engine_error',packetDigest:audit.hash(draft)},deps.previousHash);
 try{if(!deps.persist||await deps.persist(record)!==true)throw Error('audit');}catch{reasons.push('AUDIT_FAILURE');Object.assign(decision,router.resolve(reasons));draft.reasons=decision.reasons;record=null;}
 return {decision,packet:draft,audit:record,judge:null,switches:switches(deps.env),mode:'off'};
}}
module.exports={run,switches,switchNames,snapshot,runtimeConfig};
