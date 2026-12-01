'use strict';
const {makeConfig,validateConfig,validInstant}=require('./config');
const {normaliseFeed,ping}=require('./adapters');
const {evaluateCycle}=require('./evaluate');
const {prepareRoutes}=require('./routing');
const {buildDigest}=require('./digest');
const {checkMissedCheck}=require('./external');
const {localParts}=require('./windows');
const {sha256}=require('./privacy');
const unique=a=>[...new Set(a)];
const copy=x=>JSON.parse(JSON.stringify(x));
function cleanState(state,flows){
 const validRefs=new Set(flows.map(f=>f.id)),hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
 const out={monitoringStart:validInstant(state.monitoringStart)?state.monitoringStart:null,cursor:validInstant(state.cursor)?state.cursor:null,seen:{},lastSuccess:{},incidents:{},preparedKeys:[],digest:{emittedDates:[],pending:[],cursor:null},errorCount:Number.isSafeInteger(state.errorCount)&&state.errorCount>=0?state.errorCount:0};
 for(const [h,at] of Object.entries(state.seen||{}))if(hex(h)&&validInstant(at))out.seen[h]=at;
 for(const [ref,at] of Object.entries(state.lastSuccess||{}))if(validRefs.has(ref)&&validInstant(at))out.lastSuccess[ref]=at;
 for(const [ref,v] of Object.entries(state.incidents||{}))if(validRefs.has(ref)&&v?.label==='error'&&hex(v.hash)&&validInstant(v.eventAt))out.incidents[ref]={label:'error',hash:v.hash,eventAt:v.eventAt};
 out.preparedKeys=(state.preparedKeys||[]).filter(hex);
 out.digest.emittedDates=(state.digest?.emittedDates||[]).filter(s=>/^\d{4}-\d{2}-\d{2}$/.test(s));
 out.digest.cursor=validInstant(state.digest?.cursor)?state.digest.cursor:null;
 for(const e of state.digest?.pending||[])if(validRefs.has(e.flowRef)&&hex(e.hash)&&['success','error'].includes(e.status)&&validInstant(e.eventAt)&&validInstant(e.observedAt))out.digest.pending.push({flowRef:e.flowRef,hash:e.hash,status:e.status,eventAt:e.eventAt,observedAt:e.observedAt});
 return out;
}
async function runCycle(config,rawFeed,state,now,env={},options={}){
 config=config&&typeof config==='object'?config:{};
 const valid=validateConfig(config),prior=cleanState(state||{},valid.flows);
 const feed=normaliseFeed(rawFeed,{now,flows:valid.flows,requiredFrom:prior.cursor||config.monitoringStart});
 const evaluated=evaluateCycle(config,feed,prior,now);
 const next=evaluated.nextState,findings=[...evaluated.findings],flags=[];
 const routing=prepareRoutes(findings,config.approval,env.WATCHDOG_PAUSED,feed.routeHealth,config.template);
 const ops=[...evaluated.opsRecords];if(routing.opsUnknown)ops.push({label:'ops_unknown',reason:routing.reason});
 const freshPrepared=routing.records.filter(r=>!next.preparedKeys.includes(r.ref));next.preparedKeys.push(...freshPrepared.map(r=>r.ref));
 let labels=unique([...findings.map(f=>f.label),...ops.map(f=>f.label)]);
 // The public verdict is uncertainty whenever an operational precondition is unknown;
 // the underlying execution findings remain visible in the audit history.
 if(labels.includes('ops_unknown'))labels=['ops_unknown'];else if(labels.includes('config_cap'))labels=unique(['config_cap',...findings.map(f=>f.label)]);
 if(!labels.length)labels=['healthy'];
 let timezone=config.timezone;try{new Intl.DateTimeFormat('en-GB',{timeZone:timezone}).format(0);}catch{timezone='Europe/London';}
 const cutoff=typeof config.digestCutoffLocal==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(config.digestCutoffLocal)?config.digestCutoffLocal:'08:00';
 const digest=buildDigest(evaluated.summaries,evaluated.newRecords,{now,timezone,local:cutoff},next.digest);next.digest=digest.nextDigestState;
 flags.push(...routing.flags,'check_recorded');
 let route=routing.route;if(ops.length&&route==='digest_only')route='ops_record';
 const history={ref:sha256('cycle\0'+now),at:now,labels,findings,opsRecords:ops,route,preparations:freshPrepared};
 const stored={history:[history],state:next,digests:digest.digest?[digest.digest]:[]};
 let committed=true;
 try{if(options.commit)await options.commit(copy(stored));}
 catch{committed=false;labels=['ops_unknown'];route='ops_record';stored.state=prior;stored.digests=[];stored.history=[{ref:history.ref,at:now,labels,route,findings,opsRecords:[{label:'ops_unknown',reason:'storage_failed'}],preparations:[]}];flags.push('storage_failed');}
 const result={labels,route,findings,opsRecords:ops,flags:unique(flags),nextState:committed?next:prior,stored,digest:committed?digest.digest:null,pingCount:0,pingAttempts:0,preparedCount:committed?freshPrepared.length:0,watchedFlows:valid.flows.length,excludedFlowIds:valid.excludedFlowIds,sends:0,repairs:0};
 if(!options.deferPing){const checkin=await ping({kind:'stub',...options.pingBehavior},{labels,route});result.pingCount=checkin.ok?1:0;result.pingAttempts=checkin.attempts;if(!checkin.ok){result.flags.push(checkin.reason==='timeout'?'ping_timeout':'ping_failed');if(checkin.attempts===3)result.flags.push('bounded_retries_exhausted');result.stored.history.push({ref:sha256('ping\0'+now),at:now,labels:['ops_unknown'],route:'ops_record',reason:'ping_failed'});}}
 return result;
}
function nextCutoff(now,config){
 let t=Date.parse(now)+12*3600000;for(let i=0;i<1800;i++,t+=60000){const p=localParts(t,config.timezone);if(p.time===config.digestCutoffLocal)return new Date(t).toISOString();}throw Error('no_next_cutoff');
}
async function runScenario(input){
 const fixture=input.fixture||{},config=makeConfig(fixture.configOverrides||{},input.initialState?.monitoringStart),cycles=[];
 if(fixture.templateApproval){const a=fixture.templateApproval;config.approval={...config.approval,approved:a.approved,version:a.version,templateHash:a.hashMatch?config.approval.templateHash:'unapproved'};}
 let state=copy(input.initialState||{}),external=fixture.externalState?copy(fixture.externalState):null;
 const steps=input.clockSteps||[];if(!steps.length)throw Error('missing_clock');
 for(let i=0;i<steps.length;i++){
  if(fixture.skipCheck||fixture.n8nUnavailable||(fixture.pingBehavior?.simulateTimeout&&external&&i>0))continue;
  const started=performance.now();const result=await runCycle(config,fixture.feed,state,steps[i].at,input.env||{},{pingBehavior:fixture.pingBehavior});result.durationMs=performance.now()-started;cycles.push(result);state=result.nextState;
  if(external&&result.pingCount)external.lastPingAt=steps[i].at;
 }
 const last=cycles.at(-1);let labels=last?.labels||[],route=last?.route||'ops_record',flags=unique(cycles.flatMap(c=>c.flags));
 const prepared=cycles.flatMap(c=>c.stored.history.flatMap(h=>h.preparations||[]));
 if(prepared.length)route=prepared.some(p=>p.route==='fallback_alert_prepared')?'fallback_alert_prepared':'alert_prepared';
 const externalResult=external?checkMissedCheck(external,steps.at(-1).at):null;
 if(externalResult?.findings.length){labels=externalResult.findings.map(f=>f.label);route=externalResult.route;flags.push(...externalResult.flags);}
 if(fixture.n8nUnavailable)flags.push('n8n_unavailable');
 const stored={history:cycles.flatMap(c=>c.stored.history),state:last?.nextState||{},digests:cycles.flatMap(c=>c.stored.digests),external:externalResult?.routeRecords||[],externalOpsRecords:externalResult?.opsRecords||[]};
 const text=JSON.stringify(stored),rawExecutions=[...(fixture.feed?.executions||[]),...(fixture.feed?.pages||[]).flatMap(p=>p.executions||[])];
 const allRawAbsent=rawExecutions.every(e=>!e.rawId||!text.includes(e.rawId));
 const lastSuccess=Object.values(state.lastSuccess||{}),now=steps.at(-1).at;
 const following=buildDigest([],[],{now:nextCutoff(now,config),timezone:config.timezone,local:config.digestCutoffLocal},state.digest||{}).digest;
 const late=rawExecutions.filter(e=>localParts(e.observedAt||fixture.feed.observedAt,config.timezone).time>config.digestCutoffLocal);
 const digestAssertions={errorCount:state.errorCount||0,digestCountForDate:stored.digests.filter(d=>d.date===localParts(now,config.timezone).date).length,nextDigestIncludesSuccess:(following?.successCount||0)>0,cutoffDigestExcludedLateRecord:late.every(e=>!stored.digests.some(d=>d.records.some(r=>r.hash===require('./privacy').hashExecutionId(e.flowId,e.rawId)))),freshLastSuccess:lastSuccess.length>0&&lastSuccess.every(at=>Date.parse(now)-Date.parse(at)<config.maxExpectedMinutes*60000),evaluatedFlowCount:last?.watchedFlows||0,excludedFlowIds:last?.excludedFlowIds||[]};
 const result={labels:unique(labels).sort(),route,pingCount:cycles.reduce((s,c)=>s+c.pingCount,0),pingAttempts:cycles.reduce((s,c)=>s+c.pingAttempts,0),flags:unique(flags),digestAssertions,storageAssertions:{noRawExecutionId:allRawAbsent,noEmail:!/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(text),onlyHashedIdsAndAllowlistedMetadata:allRawAbsent&&!/"(?:rawId|payload|email|headers|token|credentials)"\s*:/.test(text)},errorCount:state.errorCount||0,digestCount:stored.digests.length,nextDigestSuccessCount:following?.successCount||0,preparedCount:prepared.length+(externalResult?.routeRecords.length||0),watchedFlows:last?.watchedFlows||0,stored,cycles,sends:0,repairs:0};
 if(fixture.pauseSubcases){result.subcases=[];for(const subcase of fixture.pauseSubcases){const c=copy(input);delete c.fixture.pauseSubcases;c.env={WATCHDOG_PAUSED:subcase.WATCHDOG_PAUSED};const r=await runScenario(c);result.subcases.push({subcase:subcase.subcase,route:r.route,pingCount:r.pingCount,preparedCount:r.preparedCount});}if(result.subcases.every(s=>s.route==='suppressed'&&s.pingCount===1&&s.preparedCount===0))result.flags.push('all_subcases_suppressed');}
 return result;
}
module.exports={runCycle,runScenario,cleanState,nextCutoff};
