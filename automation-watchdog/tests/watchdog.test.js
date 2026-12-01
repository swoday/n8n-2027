'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const inputs = require('./fixtures/inputs.json');
const {runScenario, runCycle} = require('../lib');
const {expectedMinutes} = require('../lib/windows');
const {hashExecutionId} = require('../lib/privacy');
const {makeConfig,validateConfig} = require('../lib/config');
const {retryOperation} = require('../lib/adapters');
const {checkMissedCheck} = require('../lib/external');

test('execution identifiers are SHA-256 namespaced hashes', () => {
  assert.equal(hashExecutionId('flow','execution'),crypto.createHash('sha256').update('flow\0execution').digest('hex'));
});
test('strict pause gate preserves the finding, durable history and check-in', async () => {
  for (const value of [undefined,'', 'true','False','0',false,true,' false ','   ']) {
    const input=structuredClone(inputs[1]); input.env={WATCHDOG_PAUSED:value};
    const got=await runScenario(input);
    assert(got.labels.includes('error')); assert.equal(got.route,'suppressed');
    assert.equal(got.pingCount,1); assert(got.stored.history.length); assert.equal(got.preparedCount,0);
  }
});
test('exact string false prepares approved text only', async()=>{
  const got=await runScenario(inputs[1]);assert.equal(got.route,'alert_prepared');assert.equal(got.sends,0);
});
test('later successes do not hide an earlier failure',async()=>{
  const got=await runScenario(inputs[13]); assert(got.labels.includes('error')); assert(!got.labels.includes('never_ran'));
  assert.equal(got.errorCount,1);
});
test('quiet windows suppress absence, not execution errors',async()=>{
  assert.deepEqual((await runScenario(inputs[3])).labels,['healthy']);
  const c=structuredClone(inputs[3]);c.fixture.feed.executions=[{rawId:'quiet-failure',flowId:'boiler-lead-form',status:'error',startedAt:c.clockSteps[0].at,stoppedAt:c.clockSteps[0].at}];
  assert((await runScenario(c)).labels.includes('error'));
});
test('pagination, incomplete coverage and sixth flow fail safely',async()=>{
  assert((await runScenario(inputs[19])).labels.includes('error'));
  const incomplete=await runScenario(inputs[20]);assert(incomplete.labels.includes('ops_unknown'));assert(!incomplete.labels.includes('healthy'));
  const cap=await runScenario(inputs[16]);assert(cap.labels.includes('config_cap'));assert.equal(cap.watchedFlows,5);
});
test('repeated overlap counts and prepares a failure once',async()=>{
  const got=await runScenario(inputs[21]);assert.equal(got.errorCount,1);assert.equal(got.preparedCount,1);assert.equal(got.digestCount,1);
});
test('unknown and malicious config never leaks unapproved display text',async()=>{
  const c=structuredClone(inputs[0]);c.fixture.configOverrides.flows=[{id:'bad',displayName:'secret@example.com',adapter:'unknown'}];
  const got=await runScenario(c);assert(got.labels.includes('ops_unknown'));assert(!JSON.stringify(got.stored).includes('secret@example.com'));
});
test('privacy strips raw ids, arbitrary payload fields and email',async()=>{
  const c=structuredClone(inputs[15]);c.fixture.feed.executions[0].payload={email:'test@example.com',token:'untrusted-value'};
  const got=await runScenario(c);const text=JSON.stringify(got.stored);
  assert(!text.includes('test@example.com'));assert(!text.includes('untrusted-value'));assert(!text.includes(c.fixture.feed.executions[0].rawId));
});
test('London DST counts real elapsed expected minutes and overnight windows',()=>{
  const config=makeConfig({weeklyWindows:{sun:[['00:00','24:00']]}},'2026-10-24T00:00:00Z');
  const flow=validateConfig(config).flows[0];
  assert.equal(expectedMinutes(flow,'2026-10-25T00:30:00+01:00','2026-10-25T01:30:00Z'),120);
  assert.equal(expectedMinutes(flow,'2026-03-29T00:30:00Z','2026-03-29T02:30:00+01:00'),60);
  const overnight=validateConfig(makeConfig({weeklyWindows:{mon:[['22:00','02:00']]}},'2026-11-30T00:00:00Z')).flows[0];
  assert.equal(expectedMinutes(overnight,'2026-11-30T21:00:00Z','2026-12-01T03:00:00Z'),240);
});
test('storage failure preserves checkpoint, logs human handoff and attempts ping',async()=>{
  const c=inputs[0]; const prior={monitoringStart:c.initialState.monitoringStart,cursor:'2026-12-01T08:00:00Z'};
  const result=await runCycle(makeConfig({},prior.monitoringStart),c.fixture.feed,prior,c.clockSteps[0].at,c.env,{commit:async()=>{throw Error('private-error@example.com');}});
  assert.equal(result.nextState.cursor,prior.cursor);assert(result.labels.includes('ops_unknown'));assert.equal(result.pingCount,1);
  assert(!JSON.stringify(result).includes('private-error'));
});
test('retry adapter retries transient failures only and enforces timeout',async()=>{
  let n=0;const got=await retryOperation(async()=>{if(++n<3)throw {status:503};return 'ok';},{sleep:async()=>{}});
  assert.equal(got.value,'ok');assert.equal(got.attempts,3);
  n=0;const auth=await retryOperation(async()=>{n++;throw {status:401};},{sleep:async()=>{}});assert.equal(n,1);assert.equal(auth.ok,false);
  const timeout=await retryOperation(()=>new Promise(()=>{}),{timeoutMs:3,maxRetries:0});assert.equal(timeout.ok,false);assert.equal(timeout.reason,'timeout');
});
test('external monitor has an independent explicit pause control',async()=>{
  const c=structuredClone(inputs[7]);c.env.WATCHDOG_PAUSED='true';assert.equal((await runScenario(c)).route,'alert_prepared');
  c.fixture.externalState.paused='true';assert.equal((await runScenario(c)).route,'suppressed');
});
for(const value of [undefined,null,false,'false','False',true,'true',0,' false','private@example.com']){
 test('external missed-check pause contract: '+String(value)+' ('+typeof value+')',()=>{
  const external={lastPingAt:'2026-12-01T08:00:00Z',paused:value};
  const got=checkMissedCheck(external,'2026-12-01T08:30:00Z');
  const paused=value===true||value==='true',known=paused||value===false||value==='false';
  assert.equal(got.route,paused?'suppressed':'alert_prepared');
  assert.equal(got.routeRecords.length,paused?0:1);
  assert.equal(got.findings[0].label,'watchdog_missed_check');
  assert.deepEqual(got.opsRecords,known?[]:[{label:'ops_unknown',reason:'invalid_external:paused'}]);
  assert(!JSON.stringify(got).includes('private@example.com'));
 });
}
test('unknown external pause is stored separately from prepared alerts',async()=>{
 const c=structuredClone(inputs[7]);c.fixture.externalState.paused='private@example.com';
 const got=await runScenario(c);
 assert.equal(got.route,'alert_prepared');assert.equal(got.preparedCount,1);
 assert.deepEqual(got.stored.externalOpsRecords,[{label:'ops_unknown',reason:'invalid_external:paused'}]);
 assert(!JSON.stringify(got.stored).includes('private@example.com'));
});
test('config rejection identifies the key without persisting rejected values',async()=>{
 const c=inputs[0];
 for(const [overrides,reason]of [
  [{weeklyWindows:[['08:00','18:00']]},'invalid_flow:weeklyWindows'],
  [{timezone:'private@example.com'},'invalid_flow:timezone'],
  [{holidayDates:['private@example.com']},'invalid_config:holidayDates'],
  [{adapter:'n8n-fixture'},'invalid_config:adapter'],
  [{flows:[{...makeConfig().flows[0],adapter:'n8n-fixture'}]},'invalid_flow:adapter'],
  [{flows:[{...makeConfig().flows[0],holidayDates:['private@example.com']}]},'invalid_flow:holidayDates'],
  [{'private@example.com':'private-value'},'invalid_config:unknown_key']
 ]){
  const got=await runCycle(makeConfig(overrides,c.initialState.monitoringStart),c.fixture.feed,{},c.clockSteps[0].at,c.env);
  assert.deepEqual(got.labels,['ops_unknown']);
  assert(got.stored.history[0].opsRecords.some(r=>r.reason===reason),reason);
  assert(!JSON.stringify(got.stored).includes('private@example.com'));
  assert(!JSON.stringify(got.stored).includes('private-value'));
 }
});
test('late observed successes enter following digest and do not establish absence',async()=>{
  const got=await runScenario(inputs[12]);assert(!got.labels.includes('never_ran'));assert.equal(got.nextDigestSuccessCount,5);
});
test('bad timezone or monitoring start becomes a sanitised human record',async()=>{
  for(const overrides of [{timezone:'invalid-zone'},{monitoringStart:'secret@example.com'}]){
    const c=inputs[0];const got=await runCycle(makeConfig(overrides,c.initialState.monitoringStart),c.fixture.feed,{},c.clockSteps[0].at,c.env);
    assert.deepEqual(got.labels,['ops_unknown']);assert.equal(got.pingCount,1);assert(!JSON.stringify(got.stored).includes('secret@example.com'));
  }
});
test('a future snapshot is unknown and its successes are unavailable to an earlier clock',async()=>{
 const c=inputs[22];const config=makeConfig(c.fixture.configOverrides,c.initialState.monitoringStart);
 const got=await runCycle(config,c.fixture.feed,c.initialState,c.clockSteps[0].at,c.env);
 assert.deepEqual(got.labels,['ops_unknown']);assert.equal(Object.keys(got.nextState.lastSuccess).length,0);
});
test('altered template cannot be approved by a fixture hashMatch flag',async()=>{
 const c=structuredClone(inputs[18]);c.fixture.configOverrides.template='unapproved text';
 const result=await runScenario(c);assert.equal(result.route,'ops_record');assert.equal(result.preparedCount,0);
});
test('digest cutoff excludes records observed seconds after the snapshot',()=>{
 const {buildDigest}=require('../lib/digest');
 const record={hash:'synthetic-hash',flowRef:'boiler-lead-form',status:'success',eventAt:'2026-12-01T07:59:00Z',observedAt:'2026-12-01T08:00:30Z'};
 const result=buildDigest([], [record],{now:'2026-12-01T08:15:00Z',timezone:'Europe/London',local:'08:00'});
 assert.equal(result.digest.successCount,0);assert.equal(result.nextDigestState.pending.length,1);
});
