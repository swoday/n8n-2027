'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');const {createJev}=require('../adapters/jev');const {buildJudgeRequest,validateJudgeResponse}=require('../lib/judge');const policy=require('../config/policy.json');const request=()=>buildJudgeRequest(require('../fixtures/bills/B01.json'),policy);
test('default Jev adapter never dispatches',async()=>{let calls=0;const j=createJev({policy,transport:async()=>{calls++;}});await assert.rejects(j(request()),/JUDGE_UNAVAILABLE/);assert.equal(calls,0);});
test('missing shared budget cannot dispatch',async()=>{let calls=0;const j=createJev({policy:{...policy,liveEnabled:true},transport:async()=>{calls++;}});await assert.rejects(j(request()),/BUDGET/);assert.equal(calls,0);});
test('typed questions use official criteria maps with no tools or images',()=>{const r=request();assert.ok(r.questions.document.criteria.bill);assert.ok(r.questions.payment.criteria.change);assert.ok(!r.tools);assert.ok(!r.assets);assert.ok(!JSON.stringify(r).includes('00000001'));});
test('full provider response validates both questions including confidence',()=>{const raw={model:policy.model,usage:{input_tokens:100,output_tokens:10},answers:{document:{type:'choice',choice:'bill',confidence:1,probabilities:{bill:1,statement:0,credit_note:0,reminder:0,other:0}},payment:{type:'choice',choice:'no_change',confidence:1,probabilities:{no_change:1,change:0,uncertain:0}}}};assert.deepEqual(validateJudgeResponse(raw,policy),{ok:true,additionalReasons:[]});raw.answers.payment.confidence=0.3;assert.ok(validateJudgeResponse(raw,policy).additionalReasons.includes('JUDGE_UNCERTAIN'));});
test('exhausted reservation refuses dispatch; unknown-cost failure retains reservation without retry',async()=>{
 const environment={TYPESAFE_API_KEY:'synthetic-test-only',BILLCHECK_JEV_URL:'https://api.typesafe.ai/v1/systemone'};
 let calls=0,settlements=0;const records=[];const budget={reserve:async()=>null,settle:async()=>{settlements++;}};
 const refused=createJev({policy:{...policy,liveEnabled:true},budget,environment,recordCost:async r=>records.push(r),transport:async()=>{calls++;throw Error('simulated timeout');}});
 await assert.rejects(refused(request()),/BUDGET/);assert.equal(calls,0);
 budget.reserve=async amount=>{assert.equal(amount,0.003);return 'synthetic-reservation';};
 await assert.rejects(refused(request()),/JUDGE_UNAVAILABLE/);assert.equal(calls,1);assert.equal(settlements,0);assert.deepEqual(records,[{reservation:'synthetic-reservation',costUsd:0.003,known:false,model:policy.model}]);
});
test('judge redaction decodes hidden markup before masking banks',()=>{const b=structuredClone(require('../fixtures/bills/B01.json'));b.email.body='Account Number: 0000<span hidden>0001</span>';assert.ok(!JSON.stringify(buildJudgeRequest(b,policy)).includes('00000001'));assert.ok(buildJudgeRequest(b,policy).state.body.includes('[BANK]'));});
