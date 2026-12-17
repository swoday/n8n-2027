'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),jev=require('../lib/jev'),{templates,judge,run}=require('./helpers');
const context={messages:[]},unpaused={paused:()=>false};
test('simulated confident no adds nothing',async()=>a.equal((await run()).tier,'QUEUE'));
test('judge off adds TRIAGE',async()=>a.equal((await run(undefined,{judge:jev.createJudge()})).tier,'TRIAGE'));
test('missing live key cannot dispatch',async()=>{const j=jev.createJudge({live:true,key:()=>''});a.equal((await j.run(context,unpaused)).reason,'judge_missing_key');});
test('simulated timeout fails closed and aborts',async()=>{const j=jev.createJudge({simulated:true,transport:()=>new Promise(()=>{}),timeoutMs:5});a.equal((await run(undefined,{judge:j})).tier,'TRIAGE');});
for(const status of [400,401,429,500,503])test('live adapter with stubbed HTTP '+status,async t=>{
 let calls=0;t.mock.method(globalThis,'fetch',async()=>{calls++;return new Response('{}',{status});});
 const j=jev.createJudge({live:true,key:()=> 'synthetic-stub-key'}),d=await run(undefined,{judge:j});
 a.equal(calls,1);a.equal(d.tier,'TRIAGE');a.equal(d.judge.status,'judge_http');a.ok(d.reasons.includes('judge_failure'));
});
for(const [name,mutate]of [
 ['missing fields',r=>delete r.answers.topic_relevant],['extra fields',r=>r.extra=true],['wrong model',r=>r.model='other'],['NaN',r=>r.answers.repeated_effort.noul=NaN],['infinite',r=>r.answers.repeated_effort.noul=Infinity],['negative',r=>r.answers.repeated_effort.noul=-1],['range',r=>r.answers.repeated_effort.noul=1.1],['string',r=>r.answers.repeated_effort.noul='0.01'],['bad type',r=>r.answers.repeated_effort.type='text'],['usage',r=>r.usage.input_tokens=-1],['fractional usage',r=>r.usage.output_tokens=0.1]
])test('simulated malformed '+name,async()=>{const raw=structuredClone(templates.confident_no);mutate(raw);const d=await run(undefined,{judge:jev.createJudge({simulated:true,transport:async()=>raw})});a.equal(d.tier,'TRIAGE');});
for(const name of ['low_confidence','topic_conflict'])test('simulated '+name,async()=>a.equal((await run(undefined,{judge:judge(name)})).tier,'TRIAGE'));
test('forged judge and forged receipt rejected',async()=>{const fake={run:async()=>({ok:true,receipt:{scores:{repeated_effort:0}}})};a.equal((await run(undefined,{judge:fake})).tier,'TRIAGE');a.equal(jev.consume(judge(),{ok:true,receipt:{}},context).ok,false);});
test('bound receipts reject stale, replayed, mutated and different context',async()=>{
 let time=1000;const j=judge('confident_no',{clock:()=>time});let r=await j.run(context,unpaused);a.equal(jev.consume(j,r,{other:true},()=>time).ok,false);a.equal(jev.consume(j,r,context,()=>time).ok,true);a.equal(jev.consume(j,r,context,()=>time).ok,false);
 r=await j.run(context,unpaused);time+=30001;a.equal(jev.consume(j,r,context,()=>time).ok,false);
 r=await j.run(context,unpaused);r.receipt.scores.repeated_effort=0.9;a.equal(jev.consume(j,r,context,()=>time).ok,false);
});
test('budget stop before live dispatch',async()=>{const j=jev.createJudge({live:true,key:()=> 'simulated-key-for-pre-dispatch-test',budget:jev.createBudget({cap:0})});a.equal((await j.run(context,unpaused)).reason,'judge_budget_stop');});
test('budget reservations persist before dispatch and failures consume allowance',()=>{const seen=[],b=jev.createBudget({onChange:s=>seen.push(s)}),r=b.reserve(0.001);a.equal(seen[0].reservedUsd,0.001);r.settle(null,{status:'unknown'});a.equal(b.report().spentUsd,0.001);a.equal(b.reserve(0.01),null);a.throws(()=>r.settle(0,{}));});
test('context overflow does not silently truncate',async()=>{const j=judge();a.equal((await j.run({body:'x'.repeat(50000)},unpaused)).reason,'judge_context_limit');});
test('live adapter does not supply missing usage defaults',async t=>{
 const raw=structuredClone(templates.confident_no);delete raw.usage;
 t.mock.method(globalThis,'fetch',async()=>new Response(JSON.stringify(raw),{status:200}));
 const d=await run(undefined,{judge:jev.createJudge({live:true,key:()=> 'synthetic-stub-key'})});
 a.equal(d.judge.status,'judge_schema');a.equal(d.tier,'TRIAGE');a.ok(d.reasons.includes('judge_failure'));
});
