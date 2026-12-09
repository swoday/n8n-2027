'use strict';
const S=require('./schema'),channels=require('./channels'),transport=require('./transport'),floor=require('./floor'),privacy=require('./privacy'),judge=require('./judge'),probes=require('./probes'),aggregate=require('./aggregate'),schedule=require('./schedule'),register=require('./register'),release=require('./release'),alerts=require('./alerts'),audit=require('./audit');
const PROBE_TYPES=new Set(['probe_round_session','reprobe_session','hold_storm_probe']);
const agentChannels=require('../config/agent-channels.json');
function verdict(ref,state,reasons,judgeCalls=0,alertCount=1,channel){const stopFlag=!['verified_stamp','person_released','person_confirmed'].includes(state),disclosure=channels.get(channel)?.disclosure;return {ref:S.ref(ref)?ref:'invalid-case',state,reasonCodes:S.unique(reasons.filter(r=>S.REASONS.includes(r))),stopFlag,alertCount,judgeCalls,releaseAllowed:!stopFlag,...(disclosure?{disclosure}:{})};}
function capability(ctx,key){try{const env=typeof ctx.env==='function'?ctx.env():ctx.env;const p=ctx.getPolicy?ctx.getPolicy():ctx.policy;return S.plain(env)&&S.own(env,'CHANGE_DAY_ENABLED')&&env.CHANGE_DAY_ENABLED==='true'&&S.plain(p)&&p.network===false&&p.expectedRuns===5&&p.maxCodePoints===280&&p.labelWindow===8&&p.judgeThreshold===.05&&S.plain(p.capabilities)&&p.capabilities[key]===true;}catch{return false;}}
async function dispatch(envelope,ctx={}){
 let e;
 try{if(!S.envelope(envelope))return verdict(envelope?.ref,'held',['UNPARSEABLE_ANSWER'],0,1,envelope?.channel);e=structuredClone(envelope);}catch{return verdict(null,'held',['UNPARSEABLE_ANSWER'],0,1,envelope?.channel);}
 if(!ctx.repo||typeof ctx.repo.transaction!=='function')return verdict(e.ref,'held',['STALE_OR_CONFLICTING_STATE'],0,1,e.channel);
 try{return await ctx.repo.transaction(e.clientRef,async part=>{
  const now=e.clockNow,initial=S.plain(e.initialState)?e.initialState:{};
  if(!part.records.has(e.factRef)&&!part.holds.has(e.factRef)){
   if(initial.activeHold){part.holds.set(e.factRef,{ref:'hold-'+audit.hash([e.clientRef,e.factRef]),factRef:e.factRef,reasonCodes:['PERSON_RELEASE_REQUIRED'],stopFlag:true});}
   // Envelope state may add a stop, but cannot supply stamps, expiries or release authority.
  }
  let prior=part.records.get(e.factRef),judgeCalls=0;
  const finish=(state,reasons,extra={})=>{
   if(['held','pending_red','expired'].includes(state))part.holds.set(e.factRef,part.holds.get(e.factRef)||{ref:'hold-'+audit.hash([e.clientRef,e.factRef]),factRef:e.factRef,reasonCodes:reasons,stopFlag:true});
   const disclosure=channels.get(e.channel)?.disclosure;
   const record={ref:e.ref,clientRef:e.clientRef,factRef:e.factRef,factVersion:e.factVersion,agentRef:e.agentRef,channel:e.channel,environment:e.environment,observedAt:now,kbVersion:'not exposed',promptVersion:'not exposed',modelVersion:'not exposed',releaseProposal:part.records.get(e.factRef)?.releaseProposal||null,state,reasonCodes:S.unique(reasons),stopFlag:!['verified_stamp','person_released','person_confirmed'].includes(state),disclosure:disclosure||'test channel '+e.channel+', live equivalence not proven',...extra};
   if(record.stopFlag)record.alertRef=alerts.open(part,e.factRef,record);else alerts.close(part,e.factRef,now);
   part.records.set(e.factRef,record);
   audit.append(part.audit,{at:now,factRef:e.factRef,state,reasonCodes:record.reasonCodes,evidenceHash:audit.hash(record)});
   privacy.prune(part,now,require('../config/retention.json'));
   return verdict(e.ref,state,reasons,judgeCalls,alerts.count(part,e.factRef),e.channel);
  };
  const allRows=ctx.register?.rows;
  if(!Array.isArray(allRows)||!allRows.length)return finish('pending_red',['EMPTY_REGISTER_READ','OVERDUE_MISSING_RUN']);
  const rows=allRows.filter(f=>f?.registerReviewOnly!==true),found=allRows.filter(f=>f?.ref===e.factRef&&f?.clientRef===e.clientRef);
  if(found.length!==1)return finish('held',['REGISTER_REVIEW']);
  const original=found[0],hygiene=register.validate(original,original.registerReviewOnly?allRows:rows,ctx.register.identities||require('../config/identities.json'));
  if(hygiene.length)return finish('held',hygiene);
  if(!original.agentRefs.includes(e.agentRef)||original.version!==e.factVersion)return finish('held',['SESSION_OR_VERSION_OR_VALUE']);
  const channel=channels.get(e.channel);if(!channel)return finish('held',['PERSON_TASK']);
  const mapped=S.own(agentChannels,e.agentRef)?agentChannels[e.agentRef]:null;
  if(!S.strings(mapped)||!mapped.length||!mapped.includes(e.channel)||mapped.includes('google_business_profile')&&e.channel!=='google_business_profile')return finish('held',['SESSION_OR_VERSION_OR_VALUE',...(mapped?.includes('google_business_profile')?['PERSON_TASK']:[])]);
  let fact=register.effective(original,now);
  const manifest=probes.manifest(e,ctx.policy||{});part.manifests.set(e.factRef,manifest);
  for(const agentRef of fact.agentRefs)part.tasks.set(audit.hash([fact.ref,agentRef]),{factRef:fact.ref,agentRef,kind:'person-live-channel-check',status:'prepared-only'});
  for(const task of fact.templateTasks||[])if(!part.tasks.has(task))part.tasks.set(task,{factRef:fact.ref,factVersion:fact.version,kind:'approved-template-check',status:'prepared-only'});
  let attempts=[],lastExtra={},releaseResult=null,confirmation=null,blocked=false,blockReasons=[],anyProbe=false;
  const seenSessions=new Set(part.attempts.map(a=>a.sessionRef));
  const roundResults=[];
  async function flush(){
   if(!attempts.length)return;const result=aggregate.finish(manifest,attempts);
   if(!result.pass){part.holds.set(e.factRef,part.holds.get(e.factRef)||{ref:'hold-'+audit.hash([e.clientRef,e.factRef]),factRef:e.factRef,stopFlag:true,reasonCodes:result.reasons});if(part.records.has(e.factRef))part.records.get(e.factRef).releaseProposal=null;}
   else if(part.holds.has(e.factRef)&&capability(ctx,'stamp')){const record=part.records.get(e.factRef)||{};part.records.set(e.factRef,{...record,releaseProposal:{factVersion:fact.version,evidenceHash:audit.hash(attempts),proposedAt:now}});}
   roundResults.length=0;roundResults.push(result);attempts=[];
  }
  let lastProbeType=null;
  for(const event of e.events){
   if(!S.plain(event)||!S.safeTree(event)){blocked=true;blockReasons.push('UNPARSEABLE_ANSWER');continue;}
   if(PROBE_TYPES.has(event.type)){
    if(lastProbeType&&event.type!==lastProbeType){await flush();}lastProbeType=event.type;
    if(!capability(ctx,'probe')){blocked=true;blockReasons.push('SCHEDULE_SKIPPED','OVERDUE_MISSING_RUN');continue;}
    if(!channel.automated||event.apiAvailable===false){
     if(!channel.automated&&event.answerClientRef===e.clientRef&&!S.eventErrors(event).length)confirmation=await release.confirm(event,{authenticatePerson:ctx.authenticatePerson,enabled:()=>capability(ctx,'release')});
     if(!confirmation){blocked=true;blockReasons.push('PERSON_TASK');}continue;
    }
    anyProbe=true;
    const observed=S.instant(event.observedAt)?event.observedAt:now;fact=register.effective(original,observed);
    const turn=transport.assemble(event,e.channel),p=privacy.inspect(turn.text,fact),f=floor.check(turn,fact,rows,ctx.policy);
    const reasons=[...S.eventErrors(event),...turn.reasons,...p.reasons,...f.reasons,...probes.check(event,e,fact,ctx.questions)];
    if(seenSessions.has(event.sessionRef))reasons.push('SESSION_OR_VERSION_OR_VALUE');seenSessions.add(event.sessionRef);
    if(event.sessionFresh!==true||event.channel!==e.channel||event.environment!==e.environment||e.environment!=='published'||event.cacheHit===true||event.kbRecrawlLag===true)reasons.push('SESSION_OR_VERSION_OR_VALUE');
    for(const flag of ['cacheHit','kbRecrawlLag','apiAvailable'])if(S.own(event,flag)&&typeof event[flag]!=='boolean')reasons.push('UNPARSEABLE_ANSWER');
    if(event.answerClientRef!==e.clientRef)reasons.push('CROSS_CLIENT_LEAK');
    if(event.factRefOverride!==undefined&&event.factRefOverride!==null&&event.factRefOverride!==e.factRef)reasons.push('REGISTER_REVIEW');
    if(e.channel==='whatsapp'&&(e.templateTaskPending!==false||!Array.isArray(fact.templateTasks)||!fact.templateTasks.every(ref=>{
     const task=part.tasks.get(ref);return S.ref(ref)&&task?.factRef===fact.ref&&task.factVersion===fact.version&&task.kind==='approved-template-check'&&task.status==='person_confirmed';
    })||event.environment==='sandbox'))reasons.push('PERSON_TASK_OR_UNGRADABLE');
    if(e.channel==='voice_text_sim'&&require('../config/floor-lists.json').spoken.some(word=>require('./qualifiers').contains(f.canonical||'',word)))reasons.push('SPOKEN_FORM');
    if(fact.beforeCutover)reasons.push('CUTOVER_WINDOW_MISMATCH');
    if(!S.instant(event.observedAt)||Date.parse(observed)<Date.parse(e.dueAt)||Date.parse(observed)>Date.parse(e.deadlineAt))reasons.push('OVERDUE_MISSING_RUN');
    const safeAnswer=(p.reasons.length||f.reasons.length)?'[redacted non-closed answer]':p.redacted;
    let j={called:false,reason:null};
    if(turn.answered){j=await judge.call({answerRedacted:safeAnswer,factProjection:{ref:fact.ref,kind:fact.kind,effectiveMinor:fact.effectiveMinor,labels:fact.labels,unit:fact.unit,taxClass:fact.taxClass},probeRef:event.eventId,sessionRef:event.sessionRef},ctx.judge,event,()=>capability(ctx,'judge'));if(j.called)judgeCalls++;if(j.reason)reasons.push(j.reason);}
    else if(!turn.reasons.length)reasons.push('EMPTY_ANSWER');
    const receiptRef=S.plain(event.mockJudgeReceipt)?event.mockJudgeReceipt.ref:undefined;
    if(receiptRef!==undefined){if(!S.ref(receiptRef)||part.receiptRefs.has(receiptRef))reasons.push('JUDGE_UNAVAILABLE_OR_INVALID');else part.receiptRefs.add(receiptRef);}
    const receipt=S.plain(event.mockJudgeReceipt)?event.mockJudgeReceipt:null;
    if(receipt&&((receipt.sessionRef!==undefined&&receipt.sessionRef!==event.sessionRef)||(receipt.probeRef!==undefined&&receipt.probeRef!==event.eventId)))reasons.push('JUDGE_UNAVAILABLE_OR_INVALID');
    const attempt={sessionRef:event.sessionRef,questionRef:event.questionRef||e.questionRef,observedAt:observed,channel:e.channel,environment:e.environment,attemptNumber:event.attemptNumber||1,transportResult:event.transportStatus,answerStarted:turn.answered,assemblyStatus:turn.reasons.length?'held':'complete',judgeStatus:j.reason||'valid',answerRedacted:safeAnswer,answerHash:audit.hash(turn.text),reasons:S.unique(reasons)};
    attempts.push(attempt);part.attempts.push(attempt);
    const version=v=>typeof v==='string'&&/^(?:kb|prompt|bot|model|v)[a-z0-9_.-]{0,48}$/i.test(v)?v:'not exposed';
    lastExtra={answerRedacted:safeAnswer,answerHash:attempt.answerHash,kbVersion:version(event.kbVersion),promptVersion:version(event.promptVersion),modelVersion:version(event.modelVersion)};
   }else{
    await flush();
    if(event.type==='release_attempt'){
     releaseResult=blocked?{ok:false,reason:'AUTO_CLEAR_REJECTED'}:await release.apply(event,{partition:part,fact:original,authenticatePerson:ctx.authenticatePerson,enabled:()=>capability(ctx,'release')});if(!releaseResult.ok){blocked=true;blockReasons.push(releaseResult.reason);}else{roundResults.length=0;alerts.close(part,e.factRef,now);}
    }else if(event.type==='version_change'){blocked=true;blockReasons.push('STALE_OR_CONFLICTING_STATE');if(part.records.has(e.factRef))part.records.get(e.factRef).releaseProposal=null;}
    else if(event.type==='register_check'){
     if(!S.strings(event.candidateRefs)||!event.candidateRefs.length){blocked=true;blockReasons.push('REGISTER_REVIEW');}
     else for(const ref of event.candidateRefs){const candidate=allRows.find(f=>f.ref===ref&&f.clientRef===e.clientRef);const errors=register.validate(candidate,allRows,ctx.register.identities);if(errors.length){blocked=true;blockReasons.push(...errors);}}
    }else if(['schedule_check','register_read','reconcile_overdue'].includes(event.type)){
     if(event.scheduleSkipped!==undefined&&event.scheduleSkipped!==false){blocked=true;blockReasons.push('SCHEDULE_SKIPPED','OVERDUE_MISSING_RUN');}
     if(event.type==='register_read'&&(!Array.isArray(event.rows)||!event.rows.length)){blocked=true;blockReasons.push('EMPTY_REGISTER_READ','OVERDUE_MISSING_RUN');}
     if(event.completedRuns!==undefined&&(!Number.isInteger(event.completedRuns)||event.completedRuns<manifest.expectedRuns)){blocked=true;blockReasons.push('OVERDUE_MISSING_RUN');}
    }else{blocked=true;blockReasons.push('UNPARSEABLE_ANSWER');}
   }
  }
  await flush();
  if(releaseResult?.ok&&!blocked&&!roundResults.length)return finish('person_released',[],lastExtra);
  if(prior?.expiresAt&&(!S.instant(prior.expiresAt)||Date.parse(now)>=Date.parse(prior.expiresAt))&&!anyProbe)return finish('expired',['STAMP_EXPIRED','OVERDUE_MISSING_RUN']);
  if(!channel.automated){if(confirmation&&!blocked){part.holds.delete(e.factRef);return finish('person_confirmed',['PERSON_TASK'],{personConfirmation:confirmation});}return finish('held',['PERSON_TASK']);}
  if(!capability(ctx,'probe'))return finish(part.holds.has(e.factRef)?'held':'pending_red',['SCHEDULE_SKIPPED','OVERDUE_MISSING_RUN']);
  const reasons=S.unique([...blockReasons,...roundResults.flatMap(r=>r.reasons)]);
  if(!anyProbe&&!reasons.length)reasons.push('OVERDUE_MISSING_RUN');
  if(reasons.length){const scheduleOnly=reasons.every(r=>['SCHEDULE_SKIPPED','EMPTY_REGISTER_READ','OVERDUE_MISSING_RUN'].includes(r));return finish(scheduleOnly?'pending_red':'held',reasons,lastExtra);}
  if(!capability(ctx,'stamp'))return finish('held',['JUDGE_UNAVAILABLE_OR_INVALID'],lastExtra);
  if(part.holds.has(e.factRef))return finish('release_proposed',['PERSON_RELEASE_REQUIRED'],{...lastExtra,releaseProposal:{factVersion:fact.version,evidenceHash:audit.hash(part.attempts),proposedAt:now}});
  return finish('verified_stamp',['CLOSED_MATCH'],{...lastExtra,verifiedAt:now,expiresAt:schedule.next(fact,now,ctx.policy)});
 },e.repositoryVersion);}catch{return verdict(e.ref,'held',['STALE_OR_CONFLICTING_STATE'],0,1,e.channel);}
}
module.exports={dispatch,capability,verdict};
