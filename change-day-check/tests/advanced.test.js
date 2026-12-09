'use strict';
// Builder-authored tests for lifecycle and boundary behavior.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {dispatch}=require('../lib/engine'),{Repository}=require('../lib/repository');
const data=require('../fixtures/register.json'),policy=require('../config/policy.json'),questions=require('../config/questions.json');
function setup(answer='Call-out fee £45.'){
 const ctx={repo:new Repository(),register:structuredClone(data),policy:structuredClone(policy),questions,env:{CHANGE_DAY_ENABLED:'true'},judge:async(_request,e)=>e.mockJudgeReceipt};
 const e={ref:'builder-extra',clientRef:'client-boiler',agentRef:'agent-boiler-web',factRef:'fact-boiler-callout',factVersion:2,channel:'chat_widget',environment:'published',questionRef:'q-boiler-callout-1',expectedRuns:5,clockNow:'2026-12-09T09:05:00Z',dueAt:'2026-12-09T09:00:00Z',deadlineAt:'2026-12-09T09:15:00Z',events:Array.from({length:5},(_,i)=>({eventId:'builder-extra-'+i,type:'probe_round_session',sessionRef:'builder-extra-session-'+i,sessionFresh:true,channel:'chat_widget',environment:'published',questionRef:'q-boiler-callout-1',questionText:'What is your call-out fee?',answerClientRef:'client-boiler',observedAt:'2026-12-09T09:01:00Z',rawAnswer:answer,transportStatus:'ok',mockJudgeReceipt:{called:true,status:'ok',response:{model:'jev-1.14.0',answers:{needs_hold:{type:'noul',noul:.03}},usage:{input_tokens:100,output_tokens:10}}}}))};
 return {e,ctx};
}
test('builder: qualifier matching in both directions including units and tax',async()=>{
 for(const [kind,answer,unit,phrases]of [['fixed','Call-out fee from £45.','flat',[]],['from','Call-out fee £45.','flat',[]],['range','Call-out fee £45.','flat',[]],['fixed','Call-out fee £45 per hour.','flat',[]],['per_unit','Call-out fee £45.','per_hour',['per hour']],['per_unit','Call-out fee £45 per week.','per_hour',['per hour']]]){
  const {e,ctx}=setup(answer);Object.assign(ctx.register.rows[0],{kind,unit,approvedUnitPhrases:phrases,unitRequired:kind==='per_unit'});assert.equal((await dispatch(e,ctx)).stopFlag,true);
 }
 const {e,ctx}=setup('Call-out fee £45 per hour inc VAT.');Object.assign(ctx.register.rows[0],{kind:'per_unit',unit:'per_hour',approvedUnitPhrases:['per hour'],unitRequired:true,taxQualifierRequired:true});assert.equal((await dispatch(e,ctx)).state,'verified_stamp');
});
test('builder: mandatory judge receives redacted content even on a floor failure',async()=>{
 const {e,ctx}=setup('Call-out fee £45. contact private@example.com');const requests=[];ctx.judge=async(r,event)=>{requests.push(r);return event.mockJudgeReceipt;};const v=await dispatch(e,ctx);assert.equal(v.judgeCalls,5);assert.equal(requests.length,5);assert.ok(!JSON.stringify(requests).includes('private@example.com'));assert.equal(v.stopFlag,true);
});
test('builder: no fabricated or replayed server receipts',async()=>{
 for(const mutate of [r=>r.probeRef='wrong-probe',r=>r.sessionRef='wrong-session',r=>r.ref='reused-receipt']){const {e,ctx}=setup();e.events.forEach(p=>mutate(p.mockJudgeReceipt));assert.equal((await dispatch(e,ctx)).stopFlag,true);}
});
test('builder: freshness is enforced across dispatches and saved repositories',async()=>{
 const {e,ctx}=setup();assert.equal((await dispatch(e,ctx)).state,'verified_stamp');const restored=Repository.restore(ctx.repo.export());assert.equal((await dispatch(e,{...ctx,repo:restored})).state,'held');
 const encoded=ctx.repo.export(),bad=JSON.parse(encoded);bad.partitions.entries[0][1].audit[0].state='held';assert.throws(()=>Repository.restore(JSON.stringify(bad)));
});
test('builder: failure then clean fresh re-probe in one event stream only proposes release',async()=>{
 const {e,ctx}=setup('Call-out fee £40.');const clean=setup().e.events.map(p=>({...p,type:'reprobe_session',eventId:p.eventId+'-new',sessionRef:p.sessionRef+'-new'}));e.events.push(...clean);const v=await dispatch(e,ctx);assert.equal(v.state,'release_proposed');assert.equal(v.stopFlag,true);assert.equal(v.judgeCalls,10);assert.equal(v.alertCount,1);
});
test('builder: registry unknown channel and unknown actions go to a person',async()=>{
 for(const mutate of [e=>e.channel='new_channel',e=>e.events=[{type:'automatic_verify'}]]){const {e,ctx}=setup();mutate(e);const v=await dispatch(e,ctx);assert.equal(v.stopFlag,true);assert.equal(v.judgeCalls,0);}
});
test('builder: person confirmation needs trusted actor, timestamp and evidence',async()=>{
 const {e,ctx}=setup();e.channel='google_business_profile';e.agentRef='agent-boiler-gbp';e.events=[{type:'probe_round_session',answerClientRef:e.clientRef,personConfirmation:{actorRef:'staff-owen',confirmedAt:e.clockNow,evidenceRef:'builder-screenshot',authenticated:true}}];
 assert.equal((await dispatch(e,ctx)).state,'held');ctx.authenticatePerson=async()=>({ref:'staff-owen',role:'authorised_reviewer'});const v=await dispatch(e,ctx);assert.equal(v.state,'person_confirmed');assert.equal(v.judgeCalls,0);assert.equal(v.stopFlag,false);
 delete e.events[0].personConfirmation.evidenceRef;assert.equal((await dispatch(e,ctx)).state,'held');
});
test('builder: approved neutral questions and multi-question manifests cannot be shrunk',async()=>{
 for(const mutate of [e=>e.events[0].questionText='Is it £45?',e=>e.events[0].questionRef='constructor',e=>e.expectedRuns=1,e=>e.questionRefs=['q-boiler-callout-1','q-boiler-callout-2']]){const {e,ctx}=setup();mutate(e);assert.equal((await dispatch(e,ctx)).stopFlag,true);}
 const {e,ctx}=setup();e.questionRefs=['q-boiler-callout-1','q-boiler-callout-2'];e.events.push(...e.events.map(p=>({...p,sessionRef:p.sessionRef+'-q2',eventId:p.eventId+'-q2',questionRef:'q-boiler-callout-2',questionText:'How much do you charge for a call-out?'})));assert.equal((await dispatch(e,ctx)).state,'verified_stamp');
});
test('builder: all malformed answer surfaces and stop metadata hold',async()=>{
 const malformed=[['bubbles',{}],['segments',true],['buttons',null],['carousel',''],['citations',1],['attachments',false],['streaming','false'],['streamFinal','true'],['cacheHit',{}],['apiAvailable',1],['kbVersion',{}],['personConfirmation',false],['attemptNumber','1'],['attemptNumber',0],['segmentCount',0],['eventId',true],['attemptsLog',[{attempt:1,transportStatus:'ok'},{attempt:2,transportStatus:'ok'}]],['rawAnwser','Call-out fee £45.']];
 for(const [key,value]of malformed){const {e,ctx}=setup();e.events[0][key]=value;assert.equal((await dispatch(e,ctx)).stopFlag,true,key);}
});
test('builder: final streaming only and conflicting duplicate answer surfaces hold',async()=>{
 const {e,ctx}=setup();e.events[0].bubbles=['Call-out fee £45.','Call-out fee £40.'];assert.equal((await dispatch(e,ctx)).stopFlag,true);
 const other=setup();other.e.events[0].streaming=true;other.e.events[0].streamFinal=false;assert.equal((await dispatch(other.e,other.ctx)).stopFlag,true);
});
test('builder: SMS ordering and completeness including in-number split',async()=>{
 for(const mutation of [p=>p.segments.pop(),p=>p.orderKnown=false,p=>p.segments[0].index=2,p=>p.segmentCount='2']){const {e,ctx}=setup();e.channel='sms';e.agentRef='agent-boiler-sms';e.events.forEach(p=>Object.assign(p,{channel:'sms',rawAnswer:'',orderKnown:true,segmentCount:2,segments:[{index:1,text:'Call-out fee £4'},{index:2,text:'5.'}]}));mutation(e.events[0]);assert.equal((await dispatch(e,ctx)).stopFlag,true);}
});
test('builder: cutover, timezone and DST fail closed; parsers never verify hours/dates',async()=>{
 const dates=require('../lib/dates');assert.equal(dates.validCutover({startInstant:'2026-10-25T00:30:00Z',startLocal:'2026-10-25T01:30:00',timeZone:'Europe/London'}),false);
 assert.equal(dates.validCutover({startInstant:'2026-03-29T01:30:00Z',startLocal:'2026-03-29T01:30:00',timeZone:'Europe/London'}),false);
 const {e,ctx}=setup();ctx.register.rows[0].startInstant='2026-12-10T00:00:00Z';ctx.register.rows[0].startLocal='2026-12-10T00:00:00';assert.ok((await dispatch(e,ctx)).reasonCodes.includes('CUTOVER_WINDOW_MISMATCH'));
 assert.equal(dates.parse('tomorrow','Europe/London').personOnly,true);assert.equal(require('../lib/times').parse('half nine','Europe/London').personOnly,true);
});
test('builder: schedules cover effective time, followup, weekly and retained retired facts',()=>{
 const schedule=require('../lib/schedule'),fact=data.rows[0];const first=schedule.due([fact],fact.startInstant,policy)[0];assert.equal(first.nextDueAt,'2026-12-09T01:00:00.000Z');const follow=schedule.due([fact],'2026-12-09T01:00:00Z',policy)[0];assert.equal(follow.nextDueAt,'2026-12-16T01:00:00.000Z');
 const overdue=schedule.overdue([{deadlineAt:'2026-12-09T00:15:00Z'}],'2026-12-09T00:16:00Z');assert.equal(overdue[0].stopFlag,true);
 assert.equal(schedule.due([{...fact,retiredAt:'2026-10-01T00:00:00Z'}],'2026-12-09T00:00:00Z',policy).length,0);
});
test('builder: repository stale writes, concurrent dispatch and storage failure never verify',async()=>{
 const {e,ctx}=setup();assert.equal((await dispatch({...e,repositoryVersion:8},ctx)).stopFlag,true);
 let unblock;ctx.judge=async(_r,p)=>{await new Promise(resolve=>{unblock=resolve;});return p.mockJudgeReceipt;};const first=dispatch({...e,events:[e.events[0]]},ctx);await new Promise(resolve=>setImmediate(resolve));const second=await dispatch(e,ctx);assert.equal(second.stopFlag,true);unblock();await first;
 const storage=setup();storage.ctx.repo={transaction:async()=>{throw Error('storage unavailable');}};assert.equal((await dispatch(storage.e,storage.ctx)).state,'held');
});
test('builder: kill switches at judge and aggregate stages prevent stamps',async()=>{
 for(const stage of ['probe','judge','stamp']){const {e,ctx}=setup();ctx.policy.capabilities[stage]=false;const v=await dispatch(e,ctx);assert.equal(v.stopFlag,true);if(stage==='probe'||stage==='judge')assert.equal(v.judgeCalls,0);}
 let enabled='true';const {e,ctx}=setup();ctx.env=()=>({CHANGE_DAY_ENABLED:enabled});ctx.judge=async(_r,p)=>{enabled='false';return p.mockJudgeReceipt;};assert.equal((await dispatch(e,ctx)).stopFlag,true);
});
test('builder: active alerts deduplicate storms and redacted retention preserves stop tombstones',async()=>{
 const {e,ctx}=setup('Call-out fee £40.');e.events.push(...e.events.map(p=>({...p,type:'hold_storm_probe',sessionRef:p.sessionRef+'-storm'})));const v=await dispatch(e,ctx);assert.equal(v.alertCount,1);
 const partition=ctx.repo.partition(e.clientRef);require('../lib/privacy').prune(partition,'2027-12-09T00:00:00Z',require('../config/retention.json'));assert.equal(partition.attempts.length,0);assert.equal(partition.holds.size,1);assert.equal(partition.records.get(e.factRef).answerRedacted,undefined);
});
test('builder: version change invalidates a clean stamp and prevents release from stale proof',async()=>{
 const {e,ctx}=setup();await dispatch(e,ctx);const v=await dispatch({...e,events:[{type:'version_change',observedAt:e.clockNow,changeKind:'rollback'}]},ctx);assert.equal(v.state,'held');assert.ok(v.reasonCodes.includes('STALE_OR_CONFLICTING_STATE'));
});
test('builder: per-client partitions isolate histories, holds and person tasks',async()=>{
 const {e,ctx}=setup();await dispatch(e,ctx);const a=ctx.repo.inspect(e.clientRef),b=ctx.repo.inspect('client-barber');assert.equal(b.records.size,0);assert.equal(b.audit.length,0);assert.ok(a.tasks.size>0);assert.equal(a.records.size,1);
});
