'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const realDesk = require('../lib/desk.js');
const { offlineFetch } = require('../scripts/offline-jev');
const desk = { ...realDesk, processEnquiry: (input, cfg) => realDesk.processEnquiry(input, cfg, { fetchImpl: offlineFetch }) };
const baseConfig = JSON.parse(fs.readFileSync(path.join(__dirname, '../config/desk.json'), 'utf8'));
const inputs = JSON.parse(fs.readFileSync(path.join(__dirname, './fixtures/inputs.json'), 'utf8'));
const wf = JSON.parse(fs.readFileSync(path.join(__dirname, '../workflow.json'), 'utf8'));

function runNodeJsCode(jsCode, sandboxOverrides) {
  const wrapped = `(function() {\n${jsCode}\n})()`;
  const sandbox = Object.assign({
    require,
    Date,
    Intl,
    Math,
    JSON,
    String,
    Number,
    Boolean,
    Array,
    Object,
    RegExp,
    Error
  }, sandboxOverrides || {});
  return vm.runInNewContext(wrapped, sandbox);
}

test('Lookup failure suppresses ack, creates failure record, and prepares failure alert when not paused', async () => {
  const caseA01 = { ...inputs[0], fault: 'lookup_error', configOverrides: { envPaused: 'false' } };
  const result = await desk.processEnquiry(caseA01, baseConfig);

  assert.equal(result.ackPrepared, false, 'Lookup error must suppress customer ack');
  assert.equal(result.route, 'human', 'Lookup error routes to human fallback');
  assert.equal(result.failureRecord.kind, 'failure');
  assert.equal(result.failureRecord.fault, 'lookup_error');
  assert.equal(result.failureAlertPrepared, true, 'Failure alert prepared for on-call owner');
});

test('Write/storage failure suppresses ack, flags unlogged state, and prepares failure alert', async () => {
  const caseA01 = { ...inputs[0], fault: 'storage_write_error', configOverrides: { envPaused: 'false' } };
  const result = await desk.processEnquiry(caseA01, baseConfig);

  assert.equal(result.ackPrepared, false, 'Storage error must suppress customer ack');
  assert.equal(result.logged, false, 'Cannot claim durable row when table write fails');
  assert.equal(result.failureRecord.kind, 'failure');
  assert.equal(result.failureAlertPrepared, true);
});

test('Failure alert is suppressed when kill switch DESK_PAUSED is true or missing', async () => {
  const caseFaultPaused = {
    ...inputs[0],
    fault: 'storage_write_error',
    configOverrides: { envPaused: 'true' }
  };
  const resultPaused = await desk.processEnquiry(caseFaultPaused, baseConfig);
  assert.equal(resultPaused.ackPrepared, false);
  assert.equal(resultPaused.failureAlertPrepared, false, 'Paused kill switch suppresses failure alert');

  const caseFaultMissing = {
    ...inputs[0],
    fault: 'storage_write_error',
    configOverrides: { envPaused: undefined }
  };
  const resultMissing = await desk.processEnquiry(caseFaultMissing, baseConfig);
  assert.equal(resultMissing.ackPrepared, false);
  assert.equal(resultMissing.failureAlertPrepared, false, 'Missing kill switch fails closed and suppresses failure alert');
});

test('Real n8n Recoverable Failure Handler Code node in node:vm produces non-committal receipt and respects $env.DESK_PAUSED', async () => {
  const errNode = wf.nodes.find((n) => n.name === 'Recoverable Failure Handler');
  assert.ok(errNode, 'Recoverable Failure Handler node must exist in workflow.json');

  const mockErrorInput = {
    first: () => ({ json: { error: 'Data Table lookup connection timeout' } })
  };

  // 1. Unpaused ($env.DESK_PAUSED = "false")
  const outUnpaused = runNodeJsCode(errNode.parameters.jsCode, {
    $env: { DESK_PAUSED: 'false' },
    $input: mockErrorInput
  });
  const recUnpaused = outUnpaused[0].json;
  assert.equal(recUnpaused.kind, 'failure');
  assert.equal(recUnpaused.route, 'human');
  assert.equal(recUnpaused.ackPrepared, false);
  assert.equal(recUnpaused.alertPrepared, false);
  assert.equal(recUnpaused.failure_alert_prepared, true);
  assert.equal(recUnpaused.receipt.message.includes('logged'), false, 'Failure receipt must never claim enquiry was logged');
  assert.equal(recUnpaused.receipt.message.includes('received'), true, 'Failure receipt uses non-committal received wording');

  // 2. Paused ($env.DESK_PAUSED = "true")
  const outPaused = runNodeJsCode(errNode.parameters.jsCode, {
    $env: { DESK_PAUSED: 'true' },
    $input: mockErrorInput
  });
  assert.equal(outPaused[0].json.failure_alert_prepared, false, 'Paused $env suppresses failure alert in Code node');

  // 3. Missing ($env = {}) -> fail closed
  const outMissing = runNodeJsCode(errNode.parameters.jsCode, {
    $env: {},
    $input: mockErrorInput
  });
  assert.equal(outMissing[0].json.failure_alert_prepared, false, 'Missing $env fails closed and suppresses failure alert in Code node');
});
