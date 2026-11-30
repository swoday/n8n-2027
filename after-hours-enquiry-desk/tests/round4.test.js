'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const desk = require('../lib/desk');
const config = { ...require('../config/desk.json'), thresholds: require('../config/thresholds.json') };
const t = config.thresholds;
const { offlineFetch, responseFor, probabilitiesFor } = require('../scripts/offline-jev');
const workflow = require('../workflow.json');
const base = Object.fromEntries(Object.keys(desk.JEV_QUESTIONS).map(k => [k,0.02]));
const enquiry = message => ({ id: 'r4', receivedAt: '2026-11-30T21:00:00Z', body: { email: 'test@example.com', message }, configOverrides: { envPaused: 'false' } });
const reply = p => async () => ({ ok: true, status: 200, json: async () => responseFor(p) });
const run = (name, values) => vm.runInNewContext(`(function(){${workflow.nodes.find(n => n.name === name).parameters.jsCode}\n})()`, { require, ...values });

test('Probability policy thresholds: exact inclusive and exclusive boundaries', () => {
  const routine = { ...base, routine_property_job: t.T_routine };
  assert.equal(desk.decideProbabilities(routine,t), 'routine');
  assert.equal(desk.decideProbabilities({ ...routine, routine_property_job: t.T_routine - 0.001 },t), 'human');
  assert.equal(desk.decideProbabilities({ ...routine, hazard_now: t.T_low },t), 'routine');
  assert.equal(desk.decideProbabilities({ ...routine, hazard_now: t.T_low + 0.001 },t), 'human');
  assert.equal(desk.decideProbabilities({ ...routine, hazard_now: t.T_hazard },t), 'urgent');
  assert.equal(desk.decideProbabilities({ ...routine, vulnerable_person_affected: t.T_vuln, loss_of_essential_service: t.T_loss },t), 'urgent');
  assert.equal(desk.decideProbabilities({ ...routine, vulnerable_person_affected: t.T_vuln, loss_of_essential_service: t.T_loss - 0.001 },t), 'human');
  assert.equal(desk.decideProbabilities({ ...base, unsolicited_marketing: t.T_spam },t), 'spam');
  assert.equal(desk.decideProbabilities({ ...base, unsolicited_marketing: t.T_spam, routine_property_job: t.T_low },t), 'human');
  assert.equal(desk.decideProbabilities({ ...base, unsolicited_marketing: t.T_spam, hazard_now: t.T_low },t), 'human');
  assert.equal(desk.decideProbabilities({ ...routine, unsolicited_marketing: t.T_spam },t), 'human');
  assert.equal(desk.decideProbabilities({ ...routine, hazard_now: NaN },t), 'human');
  assert.equal(desk.decideProbabilities({},t), 'human');
});

test('Every unsettled valid enquiry calls Jev; high routine evidence alone authorises routine ack', async () => {
  let calls = 0;
  const fetchImpl = async (...args) => { calls++; return offlineFetch(...args); };
  const input = enquiry('Please repair a kitchen tap');
  assert.equal((await desk.processEnquiry(input,config,{ fetchImpl })).route,'ack_prepared');
  assert.equal(calls,1);
  assert.equal((await desk.processEnquiry(input,config,{ fetchImpl: reply(base) })).route,'human');
  const urgent = { ...base, hazard_now: 0.6 };
  const result = await desk.processEnquiry(enquiry('The thing in the loft is doing something worrying'),config,{ fetchImpl: reply(urgent) });
  assert.equal(result.alertPrepared,true);
  assert.equal(result.safetyTemplateId,null);
  assert.equal(result.adviceKind,'jev_hazard');
});

test('Jev infers vulnerability plus loss, urgent duplicates and gas advice through shared policy', async () => {
  const input = enquiry('A patient here needs warmth, the equipment has stopped');
  const p = { ...base, vulnerable_person_affected: 0.9, loss_of_essential_service: 0.9 };
  const got = await desk.processEnquiry(input,config,{ fetchImpl: reply(p) });
  assert.equal(got.route,'alert_and_ack_prepared');
  input.priorRows = [{ ...input.body, receivedAt: '2026-11-30T20:00:00Z', id: 'prior' }];
  const dup = await desk.processEnquiry(input,config,{ fetchImpl: reply(p) });
  assert.equal(dup.route,'alert_prepared_only');
  assert.equal(dup.ackPrepared,false);
  const gas = await desk.processEnquiry(enquiry('Odd odour and the monitor sounds'),config,{ fetchImpl: reply({ ...base, hazard_now: 0.9, gas_carbon_monoxide_hazard: 0.9 }) });
  assert.equal(gas.safetyTemplateId,'gas_safety');
});

test('Code safety floor, spam conflict, malformed danger and honeypot never depend on provider', async () => {
  const fetchImpl = () => { throw new Error('must not call'); };
  assert.equal((await desk.processEnquiry(enquiry('Gas leak in the kitchen'),config,{ fetchImpl })).alertPrepared,true);
  assert.equal((await desk.processEnquiry(enquiry('Gas leak casino free spins'),config,{ fetchImpl })).label,'safety_review');
  const bad = enquiry('Gas leak in the kitchen'); bad.body.email='invalid';
  assert.equal((await desk.processEnquiry(bad,config,{ fetchImpl })).label,'safety_review');
  const bot = enquiry('Hello'); bot.body.website='filled';
  assert.equal((await desk.processEnquiry(bot,config,{ fetchImpl })).label,'spam');
});

test('Routine gas/appliance and fire fixture nouns do not create code hazards', async () => {
  for (const text of ['Annual service for my gas boiler please','Gas safety certificate needed for my rental','Gas hob fitting please','Smith & Co Lettings: flat 3 needs a door repair','Need a new smoke alarm fitted','replace the fire door closer','Can you fit a fire surround?','Please clean the gutters, they are pouring over the edge']) {
    assert.equal(desk.detectUrgency(text).urgent,false,text);
    const result = await desk.processEnquiry(enquiry(text),config,{ fetchImpl: reply({ ...base, routine_property_job: 0.96 }) });
    assert.equal(result.route,'ack_prepared',text);
    assert.equal(result.safetyTemplateId,null,text);
  }
});

test('Jev transport redacts secrets, bounds text, uses correct wire shape and does not echo auth', async () => {
  const oldKey = process.env.TYPESAFE_API_KEY, oldUrl = process.env.JEV_API_URL;
  try {
    process.env.TYPESAFE_API_KEY='test-only-credential-value'; process.env.JEV_API_URL='stub:configured';
    let request;
    const got = await desk.judgeWithJev({ message: 'test-only-credential-value password=hidden Bearer hidden ' + 'z'.repeat(2500) },'2026-11-30T21:00:00Z',config,{
      fetchImpl: async (url, opts) => { assert.equal(url,'stub:configured'); assert.equal(opts.headers.Authorization,'Bearer test-only-credential-value'); request=JSON.parse(opts.body); return (await reply(base)()); }
    });
    assert.equal(request.model,'jev-1.14.0'); assert.ok(request.state.message.length<=2000);
    assert.doesNotMatch(request.state.message,/credential-value|hidden/);
    assert.deepEqual(request.state.service_list,config.serviceAllowlist);
    assert.equal(got.costUsd,500*0.042/1e6);
  } finally {
    if(oldKey===undefined) delete process.env.TYPESAFE_API_KEY; else process.env.TYPESAFE_API_KEY=oldKey;
    if(oldUrl===undefined) delete process.env.JEV_API_URL; else process.env.JEV_API_URL=oldUrl;
  }
});

test('Timeout, network, missing usage, wrong model/schema, cap and budget stop all fail human', async () => {
  const payloads = [responseFor(base,{ usage: undefined }),responseFor(base,{ model:'other' }),responseFor(base,{ answers:{} }),responseFor(base,{ usage:{ input_tokens:300000,output_tokens:1 } }),responseFor({ ...base,hazard_now:'0.9' })];
  for(const payload of payloads) {
    const result=await desk.processEnquiry(enquiry('Please fix a door'),config,{ fetchImpl:async()=>({ok:true,json:async()=>payload}) });
    assert.equal(result.route,'human'); assert.equal(result.ackPrepared,false);
  }
  for (const fetchImpl of [async()=>{throw new Error('secret error text');},()=>new Promise(()=>{})]) {
    const got=await desk.processEnquiry(enquiry('Please fix a door'),config,{ fetchImpl,timeoutMs:5 });
    assert.equal(got.route,'human'); assert.equal(got.alertPrepared,false);
    assert.doesNotMatch(JSON.stringify(got),/secret error text/);
  }
  const budget={spentUsd:0.251,reservedUsd:0,stopped:false}; let calls=0;
  const got=await desk.processEnquiry(enquiry('Please fix a door'),config,{budget,fetchImpl:async()=>{calls++;}});
  assert.equal(calls,0); assert.equal(got.route,'human'); assert.equal(budget.stopped,true);
});

test('Retry only 429/5xx; maximum two retries and unknown usage is conservatively charged', async () => {
  for(const status of [400,401,403,429,500,503]) {
    let calls=0; const budget=desk.createBudget();
    const got=await desk.processEnquiry(enquiry('Please fix a door'),config,{ budget,fetchImpl:async()=>{calls++;return {ok:false,status};} });
    assert.equal(calls,status===429||status>=500?3:1);assert.equal(got.route,'human');
    assert.ok(Math.abs(budget.spentUsd-calls*0.01)<1e-9);
  }
});

test('Pause never calls Jev; boolean false override cannot bypass missing environment', async () => {
  for(const flag of [undefined,null,'TRUE','FALSE','nope',false,0,'true']) {
    const input=enquiry('Please repair a door'); input.configOverrides={ envPaused:flag,paused:false };
    const got=await desk.processEnquiry(input,config,{fetchImpl:()=>{throw new Error('must not call');}});
    assert.equal(got.route,'paused_human'); assert.equal(got.ackPrepared,false);
  }
});

test('Library and actual Code nodes agree on Jev routine, urgent, spam, uncertain and provider error', async () => {
  const input=enquiry('A property enquiry for review');
  const intake=run('Config and Validation',{$env:{DESK_PAUSED:'false'},$execution:{id:'r4'},$input:{first:()=>({json:{body:input.body}})}})[0];
  const prepared=run('Code Safety and Judge Request',{$:name=>name==='Config and Validation'?{first:()=>intake}:{all:()=>[]},$input:{all:()=>[]}})[0];
  for(const p of [base,{...base,routine_property_job:0.95},{...base,hazard_now:0.9},{...base,unsolicited_marketing:0.99},null]) {
    const response={statusCode:200,body:p?responseFor(p):{}};
    const code=run('Dedupe, Classify and Prepare',{$:name=>({first:()=>name==='Config and Validation'?intake:prepared}),$input:{first:()=>({json:response}),all:()=>[]}})[0].json;
    const lib=await desk.processEnquiry({...input,receivedAt:intake.json.receivedAt},config,{fetchImpl:p?reply(p):async()=>({ok:true,json:async()=>({})})});
    for(const key of ['label','route','ackPrepared','alertPrepared','safetyTemplateId'])assert.equal(code[key],lib[key],key);
  }
});

test('Workflow uses HTTP Header Auth by name, explicit selective retries, error routes and no code networking', () => {
  const http=workflow.nodes.filter(n=>n.type==='n8n-nodes-base.httpRequest');assert.equal(http.length,3);
  for(const n of http){assert.equal(n.parameters.url,'={{ $env.JEV_API_URL }}');assert.equal(n.retryOnFail,false);assert.equal(n.credentials.httpHeaderAuth.name,'Jev (TypeSafe) Header Auth');assert.equal(n.parameters.options.timeout,5000);assert.equal(n.onError,'continueErrorOutput');}
  for(const n of workflow.nodes.filter(n=>n.type==='n8n-nodes-base.code')){
    assert.doesNotMatch(n.parameters.jsCode,/\bfetch\s*\(/);assert.equal(n.onError,'continueErrorOutput');
    assert.ok(workflow.connections[n.name]?.main[1]?.length,n.name);
  }
});

test('Routine probability on a truncated message cannot authorise an ack', async () => {
  const result=await desk.processEnquiry(enquiry('Please repair a door. ' + 'x'.repeat(2100)),config,{fetchImpl:reply({...base,routine_property_job:0.99})});
  assert.equal(result.route,'human');assert.equal(result.ackPrepared,false);
});

test('Live defaults use env URL/key and global fetch, verified with a stub only', async () => {
  const oldFetch=globalThis.fetch, oldKey=process.env.TYPESAFE_API_KEY, oldUrl=process.env.JEV_API_URL;
  try {
    process.env.TYPESAFE_API_KEY='local-unit-secret';process.env.JEV_API_URL='stub:live-test';
    let calls=0;
    globalThis.fetch=async(url,options)=>{
      calls++;assert.equal(url,'stub:live-test');assert.equal(options.headers.Authorization,'Bearer local-unit-secret');
      assert.doesNotMatch(JSON.parse(options.body).state.message,/local-unit-secret/);
      return {ok:true,status:200,json:async()=>responseFor({...base,routine_property_job:0.99})};
    };
    const got=await desk.processEnquiry(enquiry('Please fix a cupboard. TYPESAFE_API_KEY=local-unit-secret'),config);
    assert.equal(calls,1);assert.equal(got.route,'ack_prepared');
    assert.doesNotMatch(JSON.stringify(got),/local-unit-secret/);
  } finally {
    globalThis.fetch=oldFetch;
    if(oldKey===undefined)delete process.env.TYPESAFE_API_KEY;else process.env.TYPESAFE_API_KEY=oldKey;
    if(oldUrl===undefined)delete process.env.JEV_API_URL;else process.env.JEV_API_URL=oldUrl;
  }
});

test('All calibration fixtures exercise the frozen policy; suggestions never rewrite thresholds', () => {
  const fixtures=require('./fixtures/calibration.json'); const {suggest}=require('../scripts/calibrate');
  const rows=fixtures.map(f=>({...f,probabilities:probabilitiesFor(f.message,config.serviceAllowlist)}));
  for(const f of rows)assert.equal(desk.decideProbabilities(f.probabilities,t),f.expectedDecision,f.id);
  const before=JSON.stringify(t);const suggested=suggest(rows);
  assert.equal(suggested.weightedErrors,0);assert.equal(JSON.stringify(t),before);
});
