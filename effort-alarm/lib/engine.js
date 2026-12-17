'use strict';
const schema=require('./schema'),channels=require('./channels'),history=require('./history'),trading=require('./trading'),score=require('./score'),floor=require('./floor'),jev=require('./jev'),templates=require('./templates'),audit=require('./audit');
const policy=require('../config/policy.json');
const configManifest={policy,accounts:require('../config/accounts.json'),channels:require('../config/channels.json'),jev:require('../config/jev.json'),templates:require('../config/templates.json')};
const sourceManifest=require('../config/source-digests.json');
async function handleEvent(raw,deps={}){
 const clock=deps.clock||Date.now,env=()=>typeof deps.env==='function'?deps.env():deps.env||{},paused=()=>env().EFFORT_ALARM_PAUSED!=='false',judgePaused=()=>paused()||env().EFFORT_ALARM_JUDGE_PAUSED!=='false';
 let d={ref:schema.ref(raw?.ref)?raw.ref:'invalid',ticketRef:schema.ref(raw?.ticketRef)?raw.ticketRef:null,score:null,tier:'TRIAGE',scoreAvailability:'unknown',reasons:[],contributions:{},metrics:null,trading:{state:'unknown',errors:[]},judge:{status:'not_run',provenance:'off'},effects:{customerWrites:0,ticketWrites:0},customerWrites:0,ticketWrites:0,scoresLoweredByText:0,paused:false,mockPost:null,mockDestination:'none',completed:false};
 let linked={events:[],errors:[]};
 const hold=reason=>{d=score.raise(d,{tier:'TRIAGE',reasons:[reason]});};
 try{
  if(paused()){d.paused=true;hold('paused');}
  else{
   const valid=schema.validateEvent(raw);for(const e of valid.errors)hold(e);
   if(!channels.resolve(raw?.channel))hold('unknown_channel');
   linked=history.link(raw,deps.history);for(const e of linked.errors)hold(e);
   const now=deps.now||new Date(clock()).toISOString(),m=history.metrics(linked.events,now);
   for(const e of m.errors)hold(e);
   d.metrics=m.metrics;
   d.reasons.push(...m.reasons);
   if(valid.ok&&!linked.errors.length&&!m.errors.length){const computed=score.compute(m.metrics);d={...d,...computed,scoreAvailability:'complete',reasons:[...new Set([...d.reasons,...computed.reasons])]};}
   else if([...valid.errors,...linked.errors].length&&[...valid.errors,...linked.errors].every(e=>e==='unknown_author')&&!m.errors.length){
    // Attribution gaps cannot make an observed wait interval trustworthy.
    // All references/history are otherwise validated by the gates above.
    d.metrics={...m.metrics,waitMs:0};
    const computed=score.compute(d.metrics);
    if(computed.score>0)d={...score.raise(d,computed),contributions:computed.contributions,scoreAvailability:'lower_bound'};
   }
   const account=Array.isArray(deps.accounts)?deps.accounts.find(a=>a?.ref===raw?.accountRef):null;
   if(!account)hold('setup_error_missing_account');
   for(const e of trading.preflight(deps.accounts).errors)hold(e);
   const processed=trading.status(account,now),reported=trading.status(account,raw?.at);
   d.trading={...processed,state:processed.state==='open'||reported.state==='open'?'open':processed.state,processingState:processed.state,eventState:reported.state};
   for(const e of d.trading.errors)hold(e);
   const evidence=[...linked.events,...(raw&&!linked.events.some(e=>e.ref===raw.ref)?[raw]:[])];
   // Enforce semantic limits before the floor. Accepted long bodies are still
   // scanned in full by its bounded-state matcher; no body is truncated.
   const contextLimited=evidence.length>policy.maxBodies||evidence.some(e=>typeof e?.body==='string'&&e.body.length>policy.maxBodyChars);
   if(contextLimited){hold('judge_failure');d.judge={status:'judge_context_limit',provenance:'off'};}
   const floorBodies=evidence.filter(e=>typeof e?.body==='string'&&e.body.length<=100000);
   d=score.raise(d,floor.assess(floorBodies,d.trading));
   if(contextLimited){/* Judge remains held; floor additions are retained. */}
   else if(!valid.ok||linked.errors.length||m.errors.length){hold('judge_failure');d.judge={status:'judge_input_incomplete',provenance:'off'};}
   else{
    const context={version:policy.version,inputHash:audit.hash(raw),historyHash:audit.hash(deps.history),configHash:audit.hash(configManifest),sourceHash:audit.hash(sourceManifest),accountRef:raw.accountRef,issueRef:raw.issueRef,requesterRef:raw.requesterRef,trading:d.trading,metrics:d.metrics,messages:linked.events.map(e=>({ref:e.ref,authorType:e.authorType,origin:e.origin,at:e.at,body:e.body}))};
    const judge=deps.judge||jev.createJudge();
    const result=await judge.run(context,{paused:judgePaused});
    const consumed=jev.consume(judge,result,context,clock);
    const scores=consumed.receipt?.scores,cfg=configManifest.jev;
    const status=scores&&scores.topic_relevant<cfg.flag?'judge_topic_conflict':scores&&Object.values(scores).some(x=>x>cfg.clear&&x<cfg.flag)?'judge_low_confidence':'validated';
    d.judge=consumed.ok?{...consumed.receipt,status}:{status:consumed.reason,provenance:result?.provenance||'off'};
    d=score.raise(d,jev.additions(consumed,d.trading));
   }
  }
 }catch{hold('processing_failure');}
 if(paused()){d.paused=true;hold('paused_before_persistence');}
 if(judgePaused()&&!d.paused)hold('judge_failure');
 if(d.score!==null&&d.scoreAvailability==='unknown')d.scoreAvailability='lower_bound';
 d.mockPost=templates.prepare(d);
 if(!templates.guard(d.mockPost)){hold('template_guard');d.mockPost=null;}
 d.mockDestination=d.mockPost?.destination||'none';
 const provenance={inputHash:audit.hash(raw??null),historyHash:audit.hash(deps.history??null),configHash:audit.hash(configManifest),sourceHash:audit.hash(sourceManifest)};
 d.provenance=provenance;
 d.decisionHash=audit.hash({provenance,score:d.score,tier:d.tier,reasons:d.reasons,judge:d.judge.status,paused:d.paused});
 const record={kind:'decision',ref:d.ref,...provenance,score:d.score,scoreAvailability:d.scoreAvailability,tier:d.tier,reasons:d.reasons,contributions:d.contributions,metrics:d.metrics,trading:d.trading,judge:d.judge,destination:d.mockDestination,postHash:d.mockPost?audit.hash(d.mockPost):null,effects:d.effects,paused:d.paused};
 try{
  const persisted=await deps.store.persist(d,record);d.auditHead=persisted.head;d.completed=true;
  if(persisted.duplicate){d.mockPost=null;d.mockDestination='none';d.duplicate=true;}
 }catch{hold('audit_persistence_failure');d.mockPost=null;d.mockDestination='none';d.completed=false;}
 if(paused()){d.paused=true;hold('paused_after_persistence');d.mockPost=null;d.mockDestination='none';}
 return d;
}
module.exports={handleEvent};
