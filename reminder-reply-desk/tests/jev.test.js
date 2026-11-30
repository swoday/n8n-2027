'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {buildChoice,createJevClient,reserve,settle,validateAnswer,MODEL}=require('../lib/jev');
const body=(patch={})=>({model:MODEL,answers:{intent:{type:'choice',choice:'RESCHEDULE',confidence:0.98}},usage:{input_tokens:100,output_tokens:0},...patch});
const options=(overrides={})=>({apiKey:'synthetic-test-key',verifiedMaxInputTokens:16000,ledger:{charged:0,measured:0,attempts:0,disabled:false},fetchImpl:async()=>({ok:true,json:async()=>body()}),...overrides});
test('typed Choice uses bounded reply only, no key/history/context leakage',()=>{
  const p=buildChoice('different timing');assert.deepEqual(p.state,{reply_text:'different timing'});assert.equal(p.questions.intent.type,'choice');assert.deepEqual(Object.keys(p.questions.intent.criteria),['CONFIRM','RESCHEDULE','CANCEL','STOP','HUMAN']);
  assert.equal(JSON.stringify(p).includes('expected_route'),false);assert.throws(()=>buildChoice('x'.repeat(2001)));
});
test('valid client measures usage and sends exact one bounded request',async()=>{
  let calls=0,persisted=0;const o=options();o.ledger.persist=()=>{persisted++;};
  o.fetchImpl=async(url,init)=>{calls++;assert.equal(url,'https://api.typesafe.ai/v1/systemone');assert.equal(init.method,'POST');assert.equal(o.ledger.charged,0.01);assert.equal(persisted,1);return {ok:true,json:async()=>body()};};
  const c=await createJevClient(o)('different timing');assert.equal(c.route,'RESCHEDULE');assert.equal(c.confidence,0.98);assert.equal(calls,1);assert.equal(c.metadata.usage.input_tokens,100);assert.ok(Math.abs(o.ledger.charged-100*0.042/1e6)<1e-12);
});
for(const [name,response] of [
  ['network',()=>{throw Error('network');}],
  ['HTTP',async()=>({ok:false})],
  ['malformed probability',async()=>({ok:true,json:async()=>body({answers:{intent:{type:'choice',choice:'CONFIRM',confidence:NaN}}})})],
  ['unknown choice',async()=>({ok:true,json:async()=>body({answers:{intent:{type:'choice',choice:'SEND',confidence:1}}})})],
  ['inconsistent probability',async()=>({ok:true,json:async()=>body({answers:{intent:{type:'choice',choice:'CANCEL',confidence:0.99,probabilities:{CONFIRM:0,RESCHEDULE:0,CANCEL:0.4,HUMAN:0.6}}}})})],
  ['missing usage',async()=>({ok:true,json:async()=>body({usage:undefined})})],
]) test(name+' fails closed with billing-aware ledger, no retry',async()=>{
  let calls=0;const o=options({fetchImpl:async()=>{calls++;return response();}}),client=createJevClient(o);
  await assert.rejects(client('different timing'));assert.equal(calls,1);
  const unknownBilling=['missing usage','network','HTTP'].includes(name);
  assert.equal(o.ledger.disabled,unknownBilling);
  assert.equal(o.ledger.calls[0].billing_known,!unknownBilling);
  if(unknownBilling) {await assert.rejects(client('different timing'));assert.equal(calls,1);}
  if(name==='missing usage'||name==='network'||name==='HTTP') assert.equal(o.ledger.charged,0.01);
});
test('timeout keeps reservation and discards late response without settlement',async()=>{
  const o=options({timeoutMs:5,fetchImpl:async()=>{await new Promise(r=>setTimeout(r,25));return {ok:true,json:async()=>body()};}});
  await assert.rejects(createJevClient(o)('different timing'));
  assert.equal(o.ledger.charged,0.01);await new Promise(r=>setTimeout(r,35));assert.equal(o.ledger.charged,0.01);assert.equal(o.ledger.measured,0);
});
test('total reservations and verified per-call bound prevent dispatch',async()=>{
  let calls=0;
  for(const overrides of [{ledger:{charged:0.05}},{verifiedMaxInputTokens:300000},{verifiedMaxInputTokens:undefined}]) {
    await assert.rejects(createJevClient(options({...overrides,fetchImpl:async()=>{calls++;}}))('different timing'));
  }
  assert.equal(calls,0);
  const ledger={charged:0,disabled:false};for(let i=0;i<5;i++)reserve(ledger);assert.throws(()=>reserve(ledger));
});
test('unknown usage retains reservation; settlement cannot repeat',()=>{
  const l={charged:0};const r=reserve(l);assert.throws(()=>settle(l,r,{}));assert.equal(l.charged,0.01);assert.equal(l.disabled,true);
  const m={charged:0},s=reserve(m);settle(m,s,{input_tokens:10,output_tokens:0});assert.throws(()=>settle(m,s,{input_tokens:10,output_tokens:0}));
});
test('60 sequential settled mock calls refund reservations and stay below total cap',async()=>{
  let dispatched=0;
  const o=options({fetchImpl:async()=>{
    dispatched++;
    return {ok:true,json:async()=>body({usage:{input_tokens:426,output_tokens:0}})};
  }});
  const classify=createJevClient(o);
  for(let i=0;i<60;i++) {
    const answer=await classify('could we arrange another afternoon');
    assert.equal(answer.metadata.cost_usd,1.7892e-5);
    assert.equal(o.ledger.disabled,false);
    assert.ok(o.ledger.charged<0.05);
  }
  assert.equal(dispatched,60);assert.equal(o.ledger.attempts,60);
  assert.ok(Math.abs(o.ledger.charged-1.07352e-3)<1e-12);
  assert.ok(Math.abs(o.ledger.measured-1.07352e-3)<1e-12);
  assert.ok(o.ledger.calls.every(call=>call.billing_known&&!call.disabled));
});

const captured={"model":"jev-1.14.0","answers":{"intent":{"type":"choice","choice":"HUMAN","confidence":0.87,"probabilities":{"CONFIRM":0.0,"RESCHEDULE":0.0,"CANCEL":0.1,"HUMAN":0.9}}},"usage":{"input_tokens":429,"output_tokens":54}};
test('exact captured provider response accepts rounded probabilities independent of confidence',async()=>{
  const o=options({fetchImpl:async()=>({ok:true,json:async()=>captured})});
  const answer=await createJevClient(o)('another arrangement please');
  assert.equal(answer.route,'HUMAN');assert.equal(answer.confidence,0.87);
  assert.deepEqual(answer.probabilities,captured.answers.intent.probabilities);
  assert.equal(o.ledger.disabled,false);assert.equal(o.ledger.calls[0].billing_known,true);
});
for(const probabilities of [undefined,{HUMAN:1},{HUMAN:0.5,STOP:0.5},{HUMAN:0.9,CANCEL:0.05},{HUMAN:0.9,CANCEL:0.15}]) test('optional subset and rounded probability distribution '+JSON.stringify(probabilities),()=>{
  assert.equal(validateAnswer(body({answers:{intent:{type:'choice',choice:'HUMAN',confidence:0.87,probabilities}}})).confidence,0.87);
});
for(const probabilities of [null,[],1,'x',{}, {HUMAN:NaN},{HUMAN:Infinity},{HUMAN:-0.1,CANCEL:1},{HUMAN:1.1},{HUMAN:0.94},{HUMAN:0.9,CANCEL:0.16},{HUMAN:0.9,OTHER:0.1},{CANCEL:1},{HUMAN:0.4,CANCEL:0.6}]) test('reject invalid probabilities '+JSON.stringify(probabilities),()=>{
  assert.throws(()=>validateAnswer(body({answers:{intent:{type:'choice',choice:'HUMAN',confidence:0.87,probabilities}}})));
});
test('settled invalid answers allow the next call without retry or spend loss',async()=>{
  let calls=0;const o=options({fetchImpl:async()=>({ok:true,json:async()=>++calls===1?body({answers:{}}):captured})});
  const client=createJevClient(o);await assert.rejects(client('another arrangement'));
  assert.equal(calls,1);assert.equal(o.ledger.disabled,false);
  assert.equal((await client('later arrangement')).route,'HUMAN');assert.equal(calls,2);
  assert.ok(Math.abs(o.ledger.measured-529*0.042/1e6)<1e-12);
});
for(const usage of [{input_tokens:-1,output_tokens:0},{input_tokens:1.5,output_tokens:0},{input_tokens:10,output_tokens:NaN},{input_tokens:16001,output_tokens:0},{input_tokens:300000,output_tokens:0}]) test('invalid usage or exceeded bound disables further calls '+JSON.stringify(usage),async()=>{
  let calls=0;const o=options({fetchImpl:async()=>{calls++;return {ok:true,json:async()=>body({usage})};}});
  const client=createJevClient(o);await assert.rejects(client('another arrangement'));assert.equal(o.ledger.disabled,true);
  await assert.rejects(client('later arrangement'));assert.equal(calls,1);
});
