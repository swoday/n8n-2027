'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {event,run,snapshot,judge}=require('./helpers'),schema=require('../lib/schema'),history=require('../lib/history'),floor=require('../lib/floor');
// Copied contract enums; tests and runtime never load the sealed key.
const authors=['customer','customer_agent','support_agent','support_bot','unknown',null];
const origins=['customer_direct','customer_agent_authenticated','customer_agent_unauthenticated','support_staff','support_bot','internal_note','unknown'];
const accepted={customer:['customer_direct'],customer_agent:['customer_agent_authenticated'],support_agent:['support_staff','internal_note'],support_bot:['support_bot']};
for(const authorType of authors)for(const origin of origins)test('author/origin contract '+authorType+'/'+origin,()=>{
 const e=event({authorType,origin}),ok=accepted[authorType]?.includes(origin)||false;
 a.equal(schema.validateEvent(e).ok,ok);
 a.equal(history.customer(e),ok&&['customer','customer_agent'].includes(authorType));
});
for(const origin of ['support_agent','staff_internal','support_agent_authenticated'])test('reject unlisted origin '+origin,()=>a.ok(schema.validateEvent(event({authorType:'support_agent',origin})).errors.includes('unknown_author')));
const contacts=()=>[0,1,2,3].map(i=>event({ref:'EV-'+i,body:'Journey request '+i,at:new Date(Date.parse(event().at)+i*60000).toISOString()}));
test('unattributed event cannot lower an escalated structured tier',async()=>{
 const events=contacts(),before=await run(events),after=await run([...events,event({ref:'EV-UNKNOWN',at:'2026-12-07T10:04:00Z',authorType:'unknown',origin:'unknown'})]);
 a.equal(before.tier,'ESCALATED');a.equal(after.tier,'ESCALATED');a.equal(after.score,6);a.equal(after.scoreAvailability,'lower_bound');a.equal(after.contributions.wait_on_support,0);a.ok(after.reasons.includes('unknown_author'));a.equal(after.judge.status,'judge_input_incomplete');
});
test('partial evidence has no wait points and cannot qualify for QUEUE',async()=>{
 const events=[event({at:'2026-12-06T10:00:00Z'}),event({ref:'EV-2',body:'Another journey request',at:'2026-12-07T09:00:00Z'}),event({ref:'EV-X',authorType:'unknown',origin:'unknown'})];
 const d=await run(events);a.equal(d.score,2);a.equal(d.tier,'TRIAGE');a.equal(d.metrics.waitMs,0);
 const zero=await run([event(),event({ref:'EV-X',authorType:'unknown',origin:'unknown'})]);a.equal(zero.score,null);a.equal(zero.tier,'TRIAGE');
 const missing=await run(events,{history:{...snapshot(events),historyState:{...snapshot(events).historyState,complete:false}}});a.equal(missing.score,null);
});
test('author error ignored only on trusted unrelated references',async()=>{
 const unrelated=event({ref:'EV-OTHER',issueRef:'ISS-OTHER',authorType:'unknown',origin:'unknown'});
 a.equal((await run([unrelated,event()])).tier,'QUEUE');
 a.equal((await run([{...unrelated,issueRef:null},event()])).tier,'TRIAGE');
 a.equal((await run([{...unrelated,accountRef:{}},event()])).tier,'TRIAGE');
});
for(const punctuation of ['. ','! ','? ','\n'])test('negation ends at sentence boundary '+JSON.stringify(punctuation),()=>{
 a.equal(floor.assess({body:'We are not'+punctuation+'Unable to trade.'},{state:'open'}).score,6);
 a.equal(floor.assess({body:'There is no need to'+punctuation+'Repeat myself again.'},{state:'open'}).score,6);
});
test('floor matches long hostile input within a bounded execution time', {timeout:5000},async()=>{
 const {Worker}=require('node:worker_threads');
 await new Promise((resolve,reject)=>{
  const worker=new Worker(`const {parentPort,workerData}=require('node:worker_threads');const f=require(workerData);const body='r '.repeat(49980)+' We cannot trade.';parentPort.postMessage(f.assess({body},{state:'open'}));`,{eval:true,workerData:require.resolve('../lib/floor')});
  const timer=setTimeout(()=>{worker.terminate();reject(Error('floor exceeded 3 seconds'));},3000);
  worker.once('message',r=>{clearTimeout(timer);a.equal(r.score,6);resolve();});worker.once('error',e=>{clearTimeout(timer);reject(e);});
 });
 let called=false;const d=await run([event({body:'r '.repeat(1500)})],{judge:{run:async()=>{called=true;}}});
 a.equal(d.tier,'TRIAGE');a.equal(d.judge.status,'judge_context_limit');a.equal(called,false);
 a.equal(schema.validateEvent(event({body:'x'.repeat(100000)})).ok,true);a.equal(schema.validateEvent(event({body:'x'.repeat(100001)})).ok,false);
});
test('new outage reason at unchanged score prepares a new audited post',async()=>{
 const store=require('../lib/adapters').createMock(),events=contacts(),first=await run(events,{store});
 const next=[...events,event({ref:'EV-OUTAGE',at:'2026-12-07T10:04:00Z',body:'We cannot trade.',authorType:'support_agent',origin:'internal_note'})];
 const second=await run(next,{store}),retry=await run(next,{store});
 a.equal(first.score,second.score);a.ok(second.reasons.includes('floor_trading_outage'));a.ok(second.mockPost);a.equal(second.duplicate,undefined);a.equal(retry.mockDestination,'none');a.equal(retry.mockPost,null);
 a.equal(store.snapshot().records.at(-1).record.postSuppression,'identical_decision');
});
test('outage uses either open event or processing clock',async()=>{
 const at='2026-12-07T16:59:00Z',now='2026-12-07T17:01:00Z';
 const d=await run([event({at,body:'We cannot trade.'})],{now});a.equal(d.trading.state,'open');a.equal(d.tier,'ESCALATED');
});
test('contract reasons cover duplicate, missing fields and judge uncertainty',async()=>{
 a.ok((await run([event(),event({ref:'EV-2'})])).reasons.includes('deduplicated_contact'));
 for(const [field,reason]of [['timeZone','missing_timezone'],['hours','missing_trading_hours']]){
  const accounts=require('./helpers').accounts.map(x=>x.ref==='ACC-CAF2'?{...x,[field]:null}:x);
  a.ok((await run(undefined,{accounts})).reasons.includes(reason));
 }
 const low=await run(undefined,{judge:judge('low_confidence')});a.ok(low.reasons.includes('judge_uncertainty'));
 const conflict=await run(undefined,{judge:judge('topic_conflict')});a.ok(conflict.reasons.includes('topic_conflict'));
});
test('unattributed history event on the same ticket and issue with a different requester or account still holds TRIAGE',async()=>{
 const outage='Front counter register froze on boot and Saturday customers are queued out the door.';
 const base=event({ref:'EV-U',authorType:'unknown',origin:'unknown',body:outage});
 for(const variant of [{requesterRef:'REQ-2'},{accountRef:'ACC-BAK1'},{requesterRef:'REQ-2',ticketRef:'TKT-9'}]){
  const d=await run([{...base,...variant},event()]);
  a.equal(d.tier,'TRIAGE',JSON.stringify(variant));
  a.ok(d.reasons.includes('unknown_author'),JSON.stringify(variant));
 }
 const other=await run([{...base,issueRef:'ISS-OTHER'},event()]);
 a.equal(other.tier,'QUEUE');
});
