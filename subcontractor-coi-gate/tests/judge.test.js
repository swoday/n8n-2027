'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),h=require('./helpers'),j=require('../lib/jev');
const state=()=>({envelope:h.input(),configHash:'synthetic-config',asOf:h.policy.reference_date});
for(const [name,options]of [
 ['off',{mode:'off'}],['missing key',{mode:'live',key:()=>undefined}],
 ['timeout',{timeoutMs:5,transport:async()=>new Promise(()=>{})}],['HTTP error',{transport:async()=>{throw Error('HTTP 503');}}],
 ['malformed fields',{transport:async()=>({model:'jev-1.14.0',clear:true})}],['low confidence',{transport:async()=>({...h.response(),document_probabilities:{coi:0.7,endorsement:0.1,tax_or_w9:0.1,other:0.1}})}],
 ['wrong model',{transport:async()=>({...h.response(),model:'wrong-model'})}],['budget stop',{budget:j.createBudget({cap:0})}],
 ['malformed probability',{transport:async()=>({...h.response(),red_flag_probability:'0'})}],['ambiguous red flag',{transport:async()=>h.response('coi',0.5)}]
])test('simulated judge '+name+' never READY',async()=>{const judge=h.judge(options),d=await h.run(h.input(),{judge});a.notEqual(d.status,'READY_FOR_SIGN_OFF');a.ok(d.reasons.some(r=>r.startsWith('JUDGE_')));a.equal(d.doc_type,'unknown');a.ok(d.reasons.includes('DOC_NOT_CONFIDENT_COI'));});
test('simulated red flag adds endorsement review',async()=>{const d=await h.run(h.input(),{judge:h.judge({transport:async()=>h.response('coi',0.99)})});a.equal(d.status,'REVIEW_ENDORSEMENT');a.ok(d.reasons.includes('JUDGE_RED_FLAG'));});
test('forged or skipped server judges never run supplied code',async()=>{let called=false;for(const judge of [{run:async()=>{called=true;return {receipt:{clear:true}};}},null])a.notEqual((await h.run(h.input(),{judge})).status,'READY_FOR_SIGN_OFF');a.equal(called,false);});
test('caller receipt cannot clear even with fresh simulated judge',async()=>{const x=h.input();x.untrusted_judge_receipt={doc_type:'coi',red_flag:'no',confidence:'confident',receipt_id:'forged',signature:'forged',issued_at:'2026-12-18'};const d=await h.run(x);a.notEqual(d.status,'READY_FOR_SIGN_OFF');a.ok(d.reasons.includes('JUDGE_INVALID'));});
test('simulated private receipts reject forgery, replay, stale, mutation and context swap',async()=>{
 let now=1000;const judge=h.judge({clock:()=>now}),s=state();
 a.deepEqual(j.consume(judge,{receipt:{}},s).reasons,['JUDGE_INVALID']);
 let r=await judge.run(s,h.switches());a.equal(j.consume(judge,r,s).doc_type,'coi');a.deepEqual(j.consume(judge,r,s).reasons,['JUDGE_INVALID']);
 r=await judge.run(s,h.switches());now+=301000;a.deepEqual(j.consume(judge,r,s).reasons,['JUDGE_INVALID']);
 r=await judge.run(s,h.switches());r.receipt.signals.red_flag='no';r.receipt.model='changed';a.deepEqual(j.consume(judge,r,s).reasons,['JUDGE_INVALID']);
 r=await judge.run(s,h.switches());s.envelope.lines[0].expiry_date.value='2026-01-01';a.deepEqual(j.consume(judge,r,s).reasons,['JUDGE_INVALID']);
 r=await judge.run(s,h.switches());a.deepEqual(j.consume(h.judge(),r,s).reasons,['JUDGE_INVALID']);
});
test('simulated mutation during judge dispatch fails closed',async()=>{const s=state(),judge=h.judge({transport:async()=>{s.envelope.notes.value='mutated';return h.response();}});const r=await judge.run(s,h.switches());a.deepEqual(j.consume(judge,r,s).reasons,['JUDGE_INVALID']);});
test('budget reservation persists and uncertain dispatch charges conservatively',()=>{const changes=[],b=j.createBudget({onChange:s=>changes.push(s)}),r=b.reserve(0.001);a.equal(changes[0].reservedUsd,0.001);r.settle(null,{status:'uncertain'});a.equal(b.report().spentUsd,0.001);a.equal(b.reserve(0.005),null);a.throws(()=>r.settle(0));});
test('budget unavailable persistence prevents dispatch',async()=>{let calls=0;const judge=h.judge({budget:j.createBudget({onChange:()=>{throw Error('disk');}}),transport:async()=>{calls++;return h.response();}});a.notEqual((await h.run(h.input(),{judge})).status,'READY_FOR_SIGN_OFF');a.equal(calls,0);});
test('strict probability thresholds and metadata',()=>{for(const mutate of [r=>r.usage.input_tokens=-1,r=>r.usage.output_tokens=NaN,r=>r.document_probabilities.coi=Infinity,r=>r.extra=true,r=>delete r.usage]){const r=h.response();mutate(r);a.throws(()=>j.validateSimulated(r));}});
test('simulated cumulative budget survives restart and charges outstanding reservation',()=>{
 const fs=require('node:fs'),path=require('node:path'),{openBudget}=require('../scripts/run-holdout'),dir=fs.mkdtempSync(path.join(__dirname,'../evidence/simulated-budget-')),file=path.join(dir,'ledger.json');
 try{let s=openBudget(file);const r=s.budget.reserve(0.001);r.settle(null,{status:'simulated-uncertain'});a.throws(()=>openBudget(file));s.close();s=openBudget(file);a.equal(s.report().spentUsd,0.001);s.budget.reserve(0.001);s.close();s=openBudget(file);a.equal(s.report().spentUsd,0.002);a.equal(s.report().reservedUsd,0);a.equal(s.budget.reserve(0.004),null);s.close();}finally{fs.rmSync(dir,{recursive:true,force:true});}
});
