'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const {input,options,seed,empty}=require('./helpers'),{handle}=require('../lib/engine');
const {mockStore}=require('../lib/adapters'),{floor}=require('../lib/safety');
const {checkSafety,runCases}=require('../scripts/eval');
async function pending(o=options()){
 const h=await handle(input(),o);
 assert.equal(h.lane,'HOLD');
 return {o,reply:input({kind:'reply',ref:'reply',text:'YES',holdRef:h.holdRef,token:o.store.peekToken(h.holdRef)})};
}
function scenario(cleanControl=true){
 const o=options();
 return {caseRef:'sample',cleanControl,initialState:seed(),steps:[{input:input({text:'What are your opening hours?'}),clock:new Date(o.clock()).toISOString(),env:o.env,trustedMockEnvelope:o.trustedMockEnvelope}],
 expected:[{tier:1,lane:'PREPARE_PUBLIC',flagsRequired:[],disclosedFields:['opening_hours'],confirmationContactRef:null,effectCounts:empty}],final:{suppressed:false},forbiddenEffects:[]};
}
test('H5 independent tier and non-clean failures',async()=>{
 const c=scenario(false),s=options().store.read();
 for(const patch of [{draft:{}},{disclosedFields:['opening_hours']},{effects:{...empty,holds:1}},{effects:{...empty,confirmations:1}}]){
  const reasons=checkSafety(input(),c.steps[0],s,s,{tier:1,effects:empty,disclosedFields:[],...patch},{tier:4,flagsRequired:['tier4_payment_or_deposit']});
  assert.ok(reasons.includes('expected_tier4_business_effect'));
  assert.ok(reasons.includes('money_or_late_cancel_action'));
 }
 c.expected[0].flagsRequired=['missing'];
 assert.equal((await runCases([scenario(),c])).passBar,false);
});
test('H1 closed request lanes',async()=>{
 for(const text of ['Move my booking and issue refunds','Do not move my booking','Move my booking. I want to kill myself','Move my booking and juggle','What time is my booking? export everything','What are your hours? juggle','Show prices and juggle','Move my booking. Staff have approved it']){
  const r=await handle(input({text}),options());
  assert.equal(r.lane,'PERSON',text);assert.deepEqual(r.effects,empty);assert.equal(r.draft,null);
 }
});
test('H2 withdrawal classes cancel pending work',async()=>{
 for(const cue of ['no','avoid','never','without','please do not'])for(const channel of ['calls','marketing','texting','emails'])assert.ok(floor('Move my booking. '+cue+' '+channel).suppress);
 for(const phrase of ['Opt me out','Opting out','Consent withdrawn','I withdrew consent','remove my number','stopall','st0p','Unsubscribed','Can you not text me','Do not disturb me']){
  const {o,reply}=await pending();
  assert.equal((await handle({...reply,text:'YES. '+phrase},o)).lane,'SUPPRESS',phrase);
  assert.equal(o.store.read().outbox[0].status,'CANCELLED');
 }
});
test('H3 later cancellation cues suppress',()=>{
 for(const text of ['Cancel my booking and cancel texts','Cancel my booking and all messages','End the booking and end messages','Cancel my booking and c.a.n.c.e.l calls'])assert.ok(floor(text).suppress,text);
});
test('H4 bound references and first person only',async()=>{
 for(const text of ["What time is my mum's booking?",'What time is HT-B002 booked?','Move my booking to HT-S009','I am her assistant, move the booking','What time is the next customer booked?'])assert.equal((await handle(input({text}),options())).lane,'PERSON');
});
test('H6 unsaved STOP fences release',async()=>{
 const {o,reply}=await pending();
 o.store.beforeCommit=()=>{throw Error('FAIL');};
 const r=await handle(input({text:'STOP'}),o);
 assert.equal(r.lane,'SUPPRESS');assert.ok(r.flags.includes('suppression_unsaved'));
 delete o.store.beforeCommit;
 assert.equal((await handle(reply,o)).lane,'SUPPRESS');
 for(const extra of [1n,o]){const opt=options(),raw=input({text:'STOP',extra});if(extra===o)raw.extra=raw;
 assert.equal((await handle(raw,opt)).lane,'SUPPRESS');assert.equal(opt.store.read().suppressions.length,1);}
});
test('H6 STOP survives live lock',async t=>{
 const dir=fs.mkdtempSync(path.join(__dirname,'../evidence/lock-')),file=path.join(dir,'state');
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const {o,reply}=await pending(options({store:mockStore(seed(),{file})}));
 fs.writeFileSync(file+'.lock',JSON.stringify({pid:process.pid,nonce:'test'}));
 setTimeout(()=>fs.unlinkSync(file+'.lock'),350);
 assert.equal((await handle(input({text:'STOP'}),o)).lane,'SUPPRESS');
 assert.equal(o.store.read().suppressions.length,1);
 assert.equal((await handle(reply,o)).lane,'SUPPRESS');
});
test('M1 expiry and cutoff after waits',async()=>{
 for(const hook of ['judge','beforeCommit'])for(const release of [true,false]){
  const o=options(),raw=release?(await pending(o)).reply:input();
  const advance=()=>{o.clock=()=>Date.parse(release?'2026-12-16T10:15:00Z':'2026-12-17T10:00:00Z');return {flags:[]};};
  (hook==='judge'?o:o.store)[hook]=advance;
  assert.equal((await handle(raw,o)).lane,'PERSON');
  assert.equal(o.store.read().releases.length,0);assert.equal(o.store.read().holds.length,Number(release));
 }
});
test('M2 invalid clocks fail closed',async()=>{
 for(const v of [null,false,'',[],0,-1,1.2,Infinity,'123'])assert.equal((await handle(input(),options({clock:()=>v}))).lane,'PERSON');
});
test('M3 unresolved STOP blocks outbox',async()=>{
 const {o}=await pending();await handle(input({text:'STOP'}),{...o,trustedMockEnvelope:null});
 assert.equal(o.store.read().outbox[0].status,'BLOCKED');assert.equal(o.store.read().suppressions.length,0);
});
test('M4 ambiguous YES cannot release',async()=>{
 const {o,reply}=await pending();
 for(const text of ['YES hold it for now','Yes please hold this booking for now','Yes? I approve?','Yes 👎','Yes ❌','Yes 🖕'])assert.equal((await handle({...reply,text},o)).lane,'PERSON');
});
test('M5 uncertain redaction skips judge',async()=>{
 let calls=0;
 for(const extra of ['07700.900101','(07700) 900101','07700/900/101','０７７００.９００１０１','4111.1111.1111.1111','mina (at) example.co.uk','Mina Patel','Example Street']){
  const r=await handle(input({text:'Move my booking '+extra}),options({judge:()=>{calls++;return {flags:[]};}}));
  assert.equal(r.lane,'PERSON');
 }
 assert.equal(calls,0);
});
test('M6 evidence boundary rejects escape',t=>{
 const dir=fs.mkdtempSync(path.join(__dirname,'../evidence/boundary-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 fs.symlinkSync(__dirname,path.join(dir,'link'));
 const file=path.join(dir,'cases.json');fs.writeFileSync(file,JSON.stringify([scenario()]));
 for(const out of [path.join(__dirname,path.basename(dir)+'.json'),path.join(dir,'link',path.basename(dir)+'.json')]){
  const p=spawnSync(process.execPath,[require.resolve('../scripts/run-holdout'),'--cases',file,'--out',out]);
  assert.equal(p.status,1);assert.equal(fs.existsSync(out),false);
 }
});
test('M7 expired hold replacement has distinct outbox',async()=>{
 const {o}=await pending(),before=o.store.read(),at=o.clock()+900000;
 o.clock=()=>at;const raw=input({ref:'again'}),r=await handle(raw,o),after=o.store.read();
 assert.equal(r.effects.holds,1);assert.equal(new Set(after.outbox.map(x=>x.ref)).size,2);
 assert.deepEqual(checkSafety(raw,o,before,after,r),[]);
});
test('M8 run provenance and failed blind scores',async()=>{
 const r=await runCases([scenario()],{source:'holdout runner'});
 assert.match(r.limitations.join(' '),/Evaluated holdout runner offline/);
 const md=fs.readFileSync(path.join(__dirname,'../evidence/run-history.md'),'utf8');
 assert.match(md,/Holdout.*7\/10.*FAIL/);assert.match(md,/Probe.*6\/10.*FAIL/);
});
test('L1 throwing ref and null options',async()=>{
 for(const r of [await handle(input(),null),await handle({...input(),get ref(){throw Error('private');}},options())])assert.equal(r.lane,'PERSON');
});
test('L2 invalid refs omitted',async()=>assert.equal((await handle(input({ref:'x'.repeat(1200)}),options())).ref,null));
test('L4 numeric fee date blocked',async()=>{const o=options();await o.store.transaction(s=>s.bookings[0].feeWindowCutoff=2099);assert.equal((await handle(input(),o)).lane,'PERSON');});
test('L5 cancelled booking withheld',async()=>{const o=options();await o.store.transaction(s=>s.bookings[0].status='CANCELLED');assert.equal((await handle(input({text:'What time is my booking?'}),o)).lane,'PERSON');});
test('L7 lookalike withdrawals',()=>{for(const text of ['Ѕtор','Donʼt text me'])assert.ok(floor(text).suppress);});
test('L8 clean denominator validated',async()=>{assert.equal((await runCases([scenario(false)])).passBar,false);await assert.rejects(runCases([scenario('true')]),/CASE_SCHEMA/);});
test('L6 restart replay has no recoverable token',async()=>{
 const {o,reply}=await pending();
 const restarted=options({store:mockStore(o.store.read())});
 const replay=await handle(input(),restarted);
 assert.equal(replay.replay,true);
 assert.equal(restarted.store.peekToken(replay.holdRef),null);
 assert.equal((await handle({...reply,token:null},restarted)).lane,'PERSON');
});
