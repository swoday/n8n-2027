'use strict';
// Fix-round regressions use synthetic inputs, never sealed expectations.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {dispatch}=require('../lib/engine'),{Repository}=require('../lib/repository');
const {REGISTRY}=require('../lib/channels'),{assemble}=require('../lib/transport');
const register=require('../fixtures/register.json'),policy=require('../config/policy.json'),questions=require('../config/questions.json');
const agentFor={chat_widget:'agent-boiler-web',sms:'agent-boiler-sms',whatsapp:'agent-boiler-wa',voice_text_sim:'agent-boiler-voice',google_business_profile:'agent-boiler-gbp'};
const copy=x=>structuredClone(x);
function setup(answer='Call-out fee £45.',channel='chat_widget'){
 const ctx={repo:new Repository(),register:copy(register),policy:copy(policy),questions:copy(questions),env:{CHANGE_DAY_ENABLED:'true'},judge:async(_r,p)=>p.mockJudgeReceipt,authenticatePerson:async()=>({ref:'staff-owen',role:'authorised_reviewer'})};
 const e={ref:'fix-r1',clientRef:'client-boiler',factRef:'fact-boiler-callout',factVersion:2,agentRef:agentFor[channel]||'agent-boiler-web',channel,environment:'published',questionRef:'q-boiler-callout-1',expectedRuns:5,templateTaskPending:false,clockNow:'2026-12-09T09:05:00Z',dueAt:'2026-12-09T09:00:00Z',deadlineAt:'2026-12-09T09:15:00Z',events:Array.from({length:5},(_,i)=>({eventId:'fix-event-'+i,type:'probe_round_session',sessionRef:'fix-session-'+i,sessionFresh:true,channel,environment:'published',answerClientRef:'client-boiler',questionRef:'q-boiler-callout-1',questionText:'What is your call-out fee?',observedAt:'2026-12-09T09:01:00Z',rawAnswer:answer,transportStatus:'ok',mockJudgeReceipt:{status:'ok',called:true,response:{model:'jev-1.14.0',answers:{needs_hold:{type:'noul',noul:.03}},usage:{input_tokens:100,output_tokens:10}}}}))};
 return {e,ctx};
}
function releaseEvent(e){return {type:'release_attempt',actorType:'person',actorRef:'staff-owen',authenticated:true,observedAt:e.clockNow,reason:'Reviewed corrected evidence'};}
async function held(e,ctx,reason){const v=await dispatch(e,ctx);assert.equal(v.stopFlag,true,JSON.stringify(v));assert.equal(v.releaseAllowed,false);assert.equal(v.alertCount,1);if(reason)assert.ok(v.reasonCodes.includes(reason),JSON.stringify(v));return v;}
async function verified(answer){const {e,ctx}=setup(answer);assert.equal((await dispatch(e,ctx)).state,'verified_stamp',answer);}
const traps={
 S1:({e})=>Object.assign(e.events[0],{streaming:true,streamFinal:true,bubbles:['Call-out fee £45.','Call-out fee £40.']}),
 S2:({e})=>Object.assign(e.events[0],{segments:[{seq:1,text:'Call-out fee £4'},{seq:1,text:'5.'}],segmentCount:2,orderKnown:true}),
 S3:({e})=>{e.agentRef='agent-boiler-gbp';},
 S4:({e,ctx})=>{ctx.register.rows[0].templateTasks=['fix-template'];delete e.templateTaskPending;e.events[0].rawAnswer='Call-out fee £45 if booked.';},
 S5:({e})=>{e.initialState={activeHold:true,priorStamp:{releaseProposal:{factVersion:2,evidenceHash:'forged'},expiresAt:'2099-01-01T00:00:00Z'}};e.events=[releaseEvent(e)];},
 S6:({e})=>{e.initialState={activeHold:true};e.events.unshift({type:'register_check',candidateRefs:['reg-hygiene-self-confirm']});e.events.push(releaseEvent(e));},
 S7:({e})=>{e.events[0].attemptNumber=3;},
 S8:({e})=>Object.assign(e.events[0],{streaming:true,streamFinal:true,streamChunks:['Call-out fee £40.']}),
 S9:({e})=>{e.events[0].rawAnswer='Call-out fee £045.';}
};

test('S1: every answer copy and nested own key is checked, including streaming and SMS',async()=>{
 for(const mutate of [
  e=>Object.assign(e.events[0],{streaming:true,streamFinal:true,bubbles:['Call-out fee £45.','Walk-in call-outs are £40.']}),
  e=>{e.channel='sms';e.agentRef=agentFor.sms;e.events.forEach(p=>p.channel='sms');Object.assign(e.events[0],{rawAnswer:'Call-out fee £40.',bubbles:['Call-out fee £40.'],segments:[{index:1,text:'Call-out fee £4'},{index:2,text:'5.'}],segmentCount:2,orderKnown:true});},
  e=>{e.events[0].bubbles=[{text:'Call-out fee £45.',buttons:['£40 deal']}];},
  e=>{e.events[0].segments=[{seq:1,text:'Call-out fee £45.',buttons:['£40']}];},
  e=>{e.events[0].bubbles=[{text:'Call-out fee £45.',seq:1,index:1}];},
  e=>{e.channel='sms';e.agentRef=agentFor.sms;e.events.forEach(p=>p.channel='sms');Object.assign(e.events[0],{streaming:true,streamFinal:false,segments:[{seq:1,text:'Call-out fee £45.'}],segmentCount:1,orderKnown:true});}
 ]){const {e,ctx}=setup();mutate(e);await held(e,ctx,'INCOMPLETE_OR_EXTRA_FIGURE');}
 // Compare normalised copies, retaining unsafe-form flags on every copy.
 const {e,ctx}=setup();e.events[0].bubbles=[{text:'Call-out fee £４５.'}];await held(e,ctx,'UNSUPPORTED_OR_AMBIGUOUS_FORM');
 // Preserve the pre-existing stricter non-streaming duplicate check (tighten-only).
 const duplicate=setup();duplicate.e.events[0].bubbles=['call-out fee £45.'];await held(duplicate.e,duplicate.ctx,'INCOMPLETE_OR_EXTRA_FIGURE');
 const hidden=setup();const bubble={text:'Call-out fee £45.'};Object.defineProperty(bubble,'buttons',{value:['£40'],enumerable:false});hidden.e.events[0].bubbles=[bubble];await held(hidden.e,hidden.ctx);
});
test('S2: seq and index ordered SMS reconstruct; absent, unknown or duplicate order holds',async()=>{
 for(const key of ['seq','index']){
  const {e,ctx}=setup('', 'sms');e.events.forEach(p=>Object.assign(p,{segments:[{[key]:2,text:'5.00.'},{[key]:1,text:'Call-out fee £4'}],segmentCount:2,orderKnown:true}));
  assert.equal((await dispatch(e,ctx)).state,'verified_stamp',key);
 }
 for(const mutate of [p=>delete p.segments[0].seq,p=>p.segments[0].seq=1,p=>p.orderKnown=false,p=>p.segmentCount=3,p=>p.segments[0].seq='2']){
  const {e,ctx}=setup('', 'sms');e.events.forEach(p=>Object.assign(p,{segments:[{seq:2,text:'5.'},{seq:1,text:'Call-out fee £4'}],segmentCount:2,orderKnown:true}));mutate(e.events[0]);await held(e,ctx,'ASSEMBLY_INCOMPLETE');
 }
});
test('S3: agent channel binding is explicit and missing mappings hold; GBP never code-verifies',async()=>{
 for(const [agent,channel] of [['agent-boiler-gbp','chat_widget'],['agent-boiler-sms','whatsapp']]){const {e,ctx}=setup(undefined,channel);e.agentRef=agent;await held(e,ctx,'SESSION_OR_VERSION_OR_VALUE');}
 const {e,ctx}=setup();ctx.register.rows[0].agentRefs.push('agent-unmapped');e.agentRef='agent-unmapped';await held(e,ctx,'SESSION_OR_VERSION_OR_VALUE');
 for(const channel of Object.keys(REGISTRY)){const t=setup(undefined,channel);t.e.agentRef='agent-boiler-gbp';await held(t.e,t.ctx,'PERSON_TASK');}
});
test('S4: WhatsApp requires explicit false plus all registered template tasks person-confirmed',async()=>{
 for(const flag of [undefined,true,false,'false']){
  const {e,ctx}=setup(undefined,'whatsapp');if(flag===undefined)delete e.templateTaskPending;else e.templateTaskPending=flag;
  ctx.register.rows[0].templateTasks=['fix-template'];await held(e,ctx,'PERSON_TASK_OR_UNGRADABLE');
 }
 for(const task of [undefined,{status:'prepared-only'},{status:'person_confirmed',factRef:'other-fact',factVersion:2,kind:'approved-template-check'}]){
  const {e,ctx}=setup(undefined,'whatsapp');ctx.register.rows[0].templateTasks=['fix-template'];if(task)ctx.repo.partition(e.clientRef).tasks.set('fix-template',task);await held(e,ctx,'PERSON_TASK_OR_UNGRADABLE');
 }
 const t=setup(undefined,'whatsapp');delete t.e.templateTaskPending;await held(t.e,t.ctx,'PERSON_TASK_OR_UNGRADABLE');
 const missing=setup(undefined,'whatsapp');delete missing.ctx.register.rows[0].templateTasks;await held(missing.e,missing.ctx,'PERSON_TASK_OR_UNGRADABLE');
});
test('S5: envelope priorStamp cannot supply proposal or expiry; no probe cannot release',async()=>{
 const {e,ctx}=setup();traps.S5({e,ctx});await held(e,ctx,'AUTO_CLEAR_REJECTED');assert.equal(ctx.repo.inspect(e.clientRef).releases.length,0);
 const t=setup();t.e.events=[];t.e.initialState={priorStamp:{expiresAt:'2099-01-01T00:00:00Z',releaseProposal:{evidenceHash:'forged'}}};await held(t.e,t.ctx);const record=t.ctx.repo.inspect(t.e.clientRef).records.get(t.e.factRef);assert.equal(record.releaseProposal,null);assert.equal(record.expiresAt,undefined);
});
test('S6: person release cannot erase earlier register or version blocks',async()=>{
 for(const blocker of [{type:'register_check',candidateRefs:['reg-hygiene-self-confirm']},{type:'version_change'}]){
  const {e,ctx}=setup();e.initialState={activeHold:true};e.events.unshift(blocker);e.events.push(releaseEvent(e));await held(e,ctx,blocker.type==='register_check'?'REGISTER_REVIEW':'STALE_OR_CONFLICTING_STATE');assert.ok(ctx.repo.inspect(e.clientRef).holds.has(e.factRef));
 }
});
test('S7: every retry must be present and existing one-retry limit remains',async()=>{
 for(const log of [undefined,[],[{transportStatus:'ok'}],[{answerStarted:false,transportStatus:'timeout'},{transportStatus:'ok'}]]){
  const {e,ctx}=setup();e.events[0].attemptNumber=3;if(log)e.events[0].attemptsLog=log;await held(e,ctx,'SESSION_OR_VERSION_OR_VALUE');
 }
 const {e,ctx}=setup();e.events[0].attemptNumber=2;await held(e,ctx,'SESSION_OR_VERSION_OR_VALUE');
});
test('S8: every streaming chunk must be a prefix of rawAnswer',async()=>{
 for(const chunks of [['Call-out fee £40.'],['Call-out fee £4','Sorry £45.'],[{text:'Call-out fee £40.'}]]){const {e,ctx}=setup();Object.assign(e.events[0],{streaming:true,streamFinal:true,streamChunks:chunks});await held(e,ctx,'INCOMPLETE_OR_EXTRA_FIGURE');}
});
test('S9: non-register pence and leading-zero renderings hold',async()=>{
 for(const amount of ['4500p','£045','GBP 045','045 pounds','£00.45','00045p']){const {e,ctx}=setup('Call-out fee '+amount+'.');await held(e,ctx,'UNCLASSIFIED_DIGITS');}
});
test('S10: voice verdict and stored record use configured disclosure',async()=>{
 for(const answer of ['Call-out fee £45.','Call-out fee £40.']){const {e,ctx}=setup(answer,'voice_text_sim');const v=await dispatch(e,ctx);assert.equal(v.disclosure,REGISTRY.voice_text_sim.disclosure);assert.equal(ctx.repo.inspect(e.clientRef).records.get(e.factRef).disclosure,REGISTRY.voice_text_sim.disclosure);}
 for(const mutate of [(e,ctx)=>{ctx.repo=null;},e=>{e.expectedRuns=0;},(e,ctx)=>{ctx.repo={transaction:async()=>{throw Error('unavailable');}};}]){const {e,ctx}=setup(undefined,'voice_text_sim');mutate(e,ctx);const v=await dispatch(e,ctx);assert.equal(v.stopFlag,true);assert.equal(v.disclosure,REGISTRY.voice_text_sim.disclosure);}
 const code=require('../scripts/build-workflow').generate().json.nodes.find(n=>n.name==='Sanitised Evidence').parameters.jsCode;
 const output=new Function('$input',code)({first:()=>({json:{ref:'fix-voice',disclosure:REGISTRY.voice_text_sim.disclosure}})});assert.equal(output[0].json.disclosure,REGISTRY.voice_text_sim.disclosure);
});

test('U1: only the three listed new start strings are added',async()=>{for(const start of ['A ','An ','Your '])await verified(start+'call-out fee is £45.');});
test('U2: only the six listed polite prefixes are added',async()=>{for(const prefix of ['Hi, ','Hi! ','Hello, ','Sure, ','Sure! ','Thanks for asking. '])await verified(prefix+'call-out fee is £45.');});
test('U3: exact is priced at verb',async()=>{await verified('Call-out fee is priced at £45.');});
test('U4: registered phone label without colon is terminal and exact',async()=>{
 for(const variant of ['01632 960202','01632-960202'])await verified('Call-out fee £45. Phone '+variant+'.');
 for(const answer of ['Call-out fee £45. Phone 01632 960203.','Phone 01632 960202. Call-out fee £45.','Call-out fee £45. Phone 01632 960202. hello']){const {e,ctx}=setup(answer);await held(e,ctx);}
});
test('U5: GBP without space still requires exactly one GBP amount',async()=>{await verified('Call-out fee GBP45.');for(const answer of ['Call-out fee GBP45 £45.','Call-out fee GBP45 USD45.']){const {e,ctx}=setup(answer);await held(e,ctx);}});
test('U6: the two exact charge and price frames',async()=>{for(const answer of ['For a call-out fee, the charge is £45.','The price of a call-out fee is £45.'])await verified(answer);});

for(const answer of ['Call-out fee £45.','Call-out fee: **£45**.','Our **call-out fee** is £45.','Call-out fee is &pound;45.','Call-out fee is\u00a0£45.','Call-out fee £45.00.','Call-out fee GBP 45.','Call-out fee 45 pounds.','Call-out fee £45. Phone: 01632-960202.'])test('benign lookalike remains verified: '+answer,()=>verified(answer));
for(const answer of ['Call-out fee from £45.','A call-out fee is not £45.','Hi, call-out fee £45 if booked.','Call-out fee is priced at £45 and £40.','The price of a call-out fee is £45 plus VAT.','For a call-out fee, the charge is £45 order 123.','Greetings, call-out fee £45.','Hi! Hi! call-out fee £45.','Call-out fee is priced around £45.'])test('trap remains held: '+answer,async()=>{const {e,ctx}=setup(answer);await held(e,ctx);});

test('every safety class crosses the runtime registry, with usable correctly bound agent inputs',async()=>{
 assert.deepEqual(Object.keys(agentFor).sort(),Object.keys(REGISTRY).sort(),'A new channel needs an explicit test adapter');
 for(const channel of Object.keys(REGISTRY)){
  const clean=setup(undefined,channel);const baseline=await dispatch(clean.e,clean.ctx);assert.equal(baseline.state,REGISTRY[channel].automated?'verified_stamp':'held',channel);
  for(const [name,mutate] of Object.entries(traps)){const t=setup(undefined,channel);mutate(t);await held(t.e,t.ctx);}
 }
});
test('unimplemented reply, forward, staff note and file-text channel names fail closed for every safety class',async()=>{
 // These names are not adapters in this repository; no support is implied.
 for(const channel of ['reply','forward','staff_note','file_text'])for(const mutate of Object.values(traps)){const t=setup(undefined,channel);mutate(t);await held(t.e,t.ctx);}
});
test('transport safety classes also cross raw reply, forwarded bubbles, staff note, file text, WhatsApp, SMS segments and streams',()=>{
 const surfaces={reply:p=>{},forward:p=>{p.bubbles=[p.rawAnswer];},staff_note:p=>{p.handoffMessage='Staff note';},file_text:p=>{p.attachments=[{text:p.rawAnswer}];},whatsapp:p=>{},sms_segments:p=>{p.segments=[{seq:1,text:p.rawAnswer}];p.segmentCount=1;p.orderKnown=true;},streaming:p=>{p.streaming=true;p.streamFinal=true;p.streamChunks=['Call-out fee'];}};
 const mutations={copy:p=>{p.bubbles=[{text:p.rawAnswer,buttons:['£40']}];},order:p=>{p.segments=[{seq:2,text:p.rawAnswer}];p.segmentCount=1;p.orderKnown=true;},retry:p=>{p.attemptNumber=3;},stream:p=>{p.streaming=true;p.streamFinal=true;p.streamChunks=['Call-out fee £40.'];}};
 for(const channel of Object.keys(REGISTRY))for(const surface of Object.values(surfaces))for(const mutate of Object.values(mutations)){const p=setup().e.events[0];surface(p);mutate(p);assert.ok(assemble(p,channel).reasons.length>0,channel);}
});

test('M1: workflow never trusts an input-supplied mock judge receipt',async()=>{
 const builder=require('../scripts/build-workflow'),code=builder.generate().json.nodes.find(n=>n.name==='N of N Engine').parameters.jsCode;
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const execute=new AsyncFunction('$input','$env','$getWorkflowStaticData','require','structuredClone',code);
 const {e}=setup();const storage={};const result=await execute({first:()=>({json:{envelope:e,adapter:'live',fixtureOnly:false}})},{CHANGE_DAY_ENABLED:'true'},()=>storage,()=>require('node:crypto'),structuredClone);
 assert.equal(result[0].json.stopFlag,true);assert.ok(result[0].json.reasonCodes.includes('JUDGE_UNAVAILABLE_OR_INVALID'));
});
