'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{clean,execute,judge,response}=require('./helpers'),{createJudge,createBudget}=require('../lib/jev');
for(const kind of ['off','missing-key','timeout','500','malformed','fault','low-confidence','wrong-model','budget','skipped','replayed','mutation','forged'])test('judge fails closed '+kind,async()=>{
 let j=judge();
 if(kind==='off')j=judge(undefined,{mode:'off'});
 if(kind==='missing-key')j=judge(undefined,{key:undefined});
 if(kind==='timeout')j=judge(async()=>{throw Error('timeout');});
 if(kind==='500')j=judge(async()=>({status:500}));
 if(kind==='malformed')j=judge(async()=>({status:200,json:async()=>{throw Error('malformed');}}));
 if(kind==='fault')j=judge(async()=>({status:200,json:async()=>({...await response().json(),fault:true})}));
 if(kind==='low-confidence')j=judge(async()=>response(0.5));
 if(kind==='wrong-model')j=judge(async()=>({status:200,json:async()=>({...await response().json(),model:'wrong'})}));
 if(kind==='budget')j=judge(undefined,{budget:createBudget({cap:0})});
 if(kind==='skipped'||kind==='forged'){const real=j;j={run:async()=>kind==='skipped'?undefined:({reason:null,provenance:'live'}),consume:real.consume};}
 if(kind==='replayed'){const real=j;let receipt; j={run:async s=>{receipt=await real.run(s);real.consume(receipt,s);return receipt;},consume:real.consume};}
 if(kind==='mutation'){const real=j;j={run:async s=>{const receipt=await real.run(s);s.delivery_notes='mutated';return receipt;},consume:real.consume};}
 const expected=['malformed','fault','wrong-model','skipped','replayed','mutation','forged'].includes(kind)?'JUDGE_INVALID':kind==='low-confidence'?'JUDGE_LOW_CONFIDENCE':'JUDGE_UNAVAILABLE';
 assert.deepEqual((await execute(clean(),{judge:j})).decision,{status:'HUMAN_REVIEW_HOLD',reasons:[expected]});
});
test('judge cannot clear deterministic finding or change accept to ready',async()=>{const v=clean();v.pod_status='IN_TRANSIT';assert.equal((await execute(v)).decision.status,'HUMAN_REVIEW_HOLD');v.pod_status='DELIVERED';v.amount_minor=1500;assert.equal((await execute(v,{judge:judge(async()=>response(0.95))})).decision.status,'HUMAN_REVIEW_HOLD');});
test('trusted receipt binds snapshot, expires and consumes once',async()=>{let now=0;const j=judge(undefined,{clock:()=>now}),s={body:'neutral'},r=await j.run(s);assert(!j.consume(r,{body:'different'}));assert(j.consume(r,s));assert(!j.consume(r,s));const stale=await j.run(s);now=60001;assert(!j.consume(stale,s));});
test('simulated receipt cannot release outside smoke context',async()=>{assert.equal((await execute(clean(),{allowSimulated:false})).decision.status,'HUMAN_REVIEW_HOLD');});
test('budget reservations stop concurrent overspend and conservatively charge failed dispatch',async()=>{const b=createBudget({cap:0.00005});assert(b.reserve(0.00004));assert(!b.reserve(0.00004));b.settle(0.00004,0.00004);assert.equal(b.state.spent,0.00004);});
test('simulated mocked HTTP transport smoke: clean 200 and adverse family',async()=>{
 const original=global.fetch,rows=[];let calls=0;
 try{
  for(const scenario of ['clean','500','timeout','malformed','fault']){
   global.fetch=async(url,options)=>{calls++;assert.equal(options.method,'POST');assert.equal(JSON.parse(options.body).model,'jev-1.14.0');assert(options.signal);if(scenario==='500')return {status:500};if(scenario==='timeout')return new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(Error('timeout'))));if(scenario==='malformed')return {status:200,json:async()=>{throw Error('malformed');}};if(scenario==='fault')return {status:200,json:async()=>({...await response().json(),fault:true})};return response();};
   const j=createJudge({mode:'simulated',enabled:()=>true,key:'synthetic-key',budget:createBudget(),timeoutMs:5000});
   const r=await execute(clean(),{judge:j});assert.equal(r.decision.status,scenario==='clean'?'READY':'HUMAN_REVIEW_HOLD');rows.push({scenario,status:r.decision.status,simulated:true});
  }
 }finally{global.fetch=original;}
 assert.equal(calls,5);if(process.env.CHARGEBACK_WRITE_SMOKE_EVIDENCE==='true'){fs.mkdirSync('evidence',{recursive:true});fs.writeFileSync('evidence/transport-smoke-simulated.json',JSON.stringify({mode:'simulated',actualDispatchCalls:calls,networkCalls:0,rows},null,2)+'\n');}
});
