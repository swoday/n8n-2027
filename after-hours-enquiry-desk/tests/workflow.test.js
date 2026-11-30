'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const inputs = JSON.parse(fs.readFileSync(path.join(__dirname, './fixtures/inputs.json'), 'utf8'));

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

test('workflow.json, workflow.errors.json, and workflow.sdk.ts safety, structure, and source parity', () => {
  const wfPath = path.join(root, 'workflow.json');
  const errWfPath = path.join(root, 'workflow.errors.json');
  const sdkPath = path.join(root, 'workflow.sdk.ts');
  const libPath = path.join(root, 'lib/desk.js');

  assert.equal(fs.existsSync(wfPath), true, 'workflow.json must exist');
  assert.equal(fs.existsSync(errWfPath), true, 'workflow.errors.json must exist');
  assert.equal(fs.existsSync(sdkPath), true, 'workflow.sdk.ts must exist');
  assert.equal(fs.existsSync(libPath), true, 'lib/desk.js must exist');

  const wfRaw = fs.readFileSync(wfPath, 'utf8');
  const errWfRaw = fs.readFileSync(errWfPath, 'utf8');
  const sdkRaw = fs.readFileSync(sdkPath, 'utf8');
  const libRaw = fs.readFileSync(libPath, 'utf8');

  const wf = JSON.parse(wfRaw);
  const errWf = JSON.parse(errWfRaw);

  // 1. Workflow names, inactive state, and no non-standard companionErrorWorkflow key on workflow.json
  assert.equal(wf.name, 'After-hours enquiry desk');
  assert.equal(wf.active, false, 'Main workflow must be inactive');
  assert.equal(wf.companionErrorWorkflow, undefined, 'workflow.json must not contain non-standard companionErrorWorkflow key');

  assert.equal(errWf.name, 'After-hours enquiry desk — errors');
  assert.equal(errWf.active, false, 'Companion error workflow must be inactive');

  // 2. No secrets, no real n8n hostnames, no credential IDs
  const forbiddenPatterns = [
    /n8n\.sharpr\.cloud/i,
    /TYPESAFE_API_KEY/,
    /N8N_API_KEY/,
    /sk-[a-zA-Z0-9]{16,}/
  ];
  for (const pat of forbiddenPatterns) {
    assert.equal(pat.test(wfRaw), false, `workflow.json must not match ${pat}`);
    assert.equal(pat.test(errWfRaw), false, `workflow.errors.json must not match ${pat}`);
    assert.equal(pat.test(sdkRaw), false, `workflow.sdk.ts must not match ${pat}`);
  }

  const allNodes = [...wf.nodes, ...errWf.nodes];
  for (const node of allNodes) {
    if (node.credentials) {
      for (const [, credVal] of Object.entries(node.credentials)) {
        assert.equal(credVal.id, undefined, `Node ${node.name} must not have credential id`);
        assert.ok(credVal.name, `Node ${node.name} credential must reference by name`);
      }
    }

    // Never combine alwaysOutputData and continueErrorOutput
    if (node.alwaysOutputData && node.onError === 'continueErrorOutput') {
      assert.fail(`Node ${node.name} combines alwaysOutputData with continueErrorOutput`);
    }

    // No Code node jsCode may contain {{ }}
    if (node.type === 'n8n-nodes-base.code') {
      const code = node.parameters.jsCode || '';
      assert.equal(
        /\{\{[\s\S]*?\}\}/.test(code),
        false,
        `Code node "${node.name}" jsCode must not contain {{ }} expressions`
      );
    }

    // Email nodes must be disabled and credential-free
    if (node.type === 'n8n-nodes-base.emailSend') {
      assert.equal(node.disabled, true, `Email node ${node.name} must be disabled`);
      assert.equal(node.credentials, undefined, `Email node ${node.name} must be credential-free`);
    }
  }

  // 3. No enabled send-capable nodes connected to live path
  const sendCapableTypes = new Set([
    'n8n-nodes-base.emailSend',
    'n8n-nodes-base.gmail',
    'n8n-nodes-base.slack',
    'n8n-nodes-base.telegram',
    'n8n-nodes-base.twilio'
  ]);
  for (const node of allNodes) {
    if (sendCapableTypes.has(node.type)) {
      assert.equal(node.disabled, true, `Send-capable node ${node.name} (${node.type}) must be disabled`);
    }
  }

  // 4. Data table nodes use valid operations, resource-locator mode 'name' = 'after_hours_log', and error outputs
  const validOps = new Set(['deleteRows', 'get', 'insert', 'rowExists', 'rowNotExists', 'update', 'upsert']);
  const dtNodes = allNodes.filter((n) => n.type === 'n8n-nodes-base.dataTable');
  assert.ok(dtNodes.length >= 5, 'Must have Data Table nodes in main and error workflows');
  for (const dt of dtNodes) {
    assert.ok(validOps.has(dt.parameters.operation), `Data Table node ${dt.name} has invalid operation ${dt.parameters.operation}`);
    assert.deepEqual(
      dt.parameters.dataTableId,
      { __rl: true, mode: 'name', value: 'after_hours_log' },
      `Data Table node ${dt.name} must use dataTableId resource locator mode 'name' = 'after_hours_log'`
    );
    if (dt.parameters.operation === 'get' || dt.parameters.operation === 'update') {
      assert.equal(typeof dt.parameters.filters, 'object', `Data Table node ${dt.name} must have filters object`);
      assert.ok(Array.isArray(dt.parameters.filters.conditions) && dt.parameters.filters.conditions.length > 0);
    }
    if (dt.parameters.operation === 'insert' || dt.parameters.operation === 'update') {
      assert.equal(dt.parameters.columns.mappingMode, 'defineBelow', `Data Table node ${dt.name} must define columns explicitly`);
      assert.equal(typeof dt.parameters.columns.value, 'object');
    }
  }

  // Main workflow dataTable nodes must use onError: continueErrorOutput without alwaysOutputData
  const mainDtNodes = wf.nodes.filter((n) => n.type === 'n8n-nodes-base.dataTable');
  for (const dt of mainDtNodes) {
    assert.equal(dt.onError, 'continueErrorOutput', `Main Data Table node ${dt.name} must set onError: continueErrorOutput`);
    assert.equal(Boolean(dt.alwaysOutputData), false, `Main Data Table node ${dt.name} must not set alwaysOutputData`);
  }

  // 5. Outbound Gate IF node checks all 4 conditions and branches true -> Record Showcase Outcome, false -> Record Suppression Outcome
  const outboundGate = wf.nodes.find((n) => n.name === 'Outbound Gate');
  assert.ok(outboundGate, 'Outbound Gate node must exist');
  assert.equal(outboundGate.parameters.conditions.conditions.length, 4, 'Outbound Gate must check all 4 conditions');
  assert.equal(wf.connections['Outbound Gate'].main[0][0].node, 'Record Showcase Outcome');
  assert.equal(wf.connections['Outbound Gate'].main[1][0].node, 'Record Suppression Outcome');

  // 6. Failure response node returns HTTP 202 with non-committal receipt ("received", never "logged")
  const failRespond = wf.nodes.find((n) => n.name === 'Respond Non-Committal Receipt (202)');
  assert.ok(failRespond, 'Respond Non-Committal Receipt (202) node must exist');
  assert.equal(failRespond.parameters.options.responseCode, 202);
  assert.equal(failRespond.parameters.responseBody.includes('logged'), false);
  assert.equal(failRespond.parameters.responseBody.includes('received'), true);

  // 7. Source parity: exact embedded block from lib/desk.js is in workflow.json, workflow.errors.json, and workflow.sdk.ts
  const markerStart = '// --- BEGIN EMBEDDED LIB/DESK.JS ---';
  const markerEnd = '// --- END EMBEDDED LIB/DESK.JS ---';
  const libStart = libRaw.indexOf(markerStart);
  const libEnd = libRaw.indexOf(markerEnd);
  assert.ok(libStart !== -1 && libEnd !== -1, 'lib/desk.js must contain embed markers');
  const coreBlock = libRaw.slice(libStart, libEnd + markerEnd.length);

  const codeNodes = wf.nodes.filter((n) => n.type === 'n8n-nodes-base.code');
  const hasExactEmbedInJson = codeNodes.some((n) => (n.parameters.jsCode || '').includes(coreBlock));
  assert.equal(hasExactEmbedInJson, true, 'workflow.json Code node must contain exact embedded core block from lib/desk.js');
  const errCodeNodes = errWf.nodes.filter((n) => n.type === 'n8n-nodes-base.code');
  assert.equal(
    errCodeNodes.some((n) => (n.parameters.jsCode || '').includes(coreBlock)),
    true,
    'workflow.errors.json Code node must contain exact embedded core block from lib/desk.js'
  );
  const escapedCoreBlock = JSON.stringify(coreBlock).slice(1, -1);
  assert.equal(
    sdkRaw.includes(coreBlock) || sdkRaw.includes(escapedCoreBlock),
    true,
    'workflow.sdk.ts must contain exact embedded core block from lib/desk.js'
  );
});

test('Real embedded Code node bodies execute in node:vm sandbox with $env stubbed (true / false / missing)', () => {
  const wf = JSON.parse(fs.readFileSync(path.join(root, 'workflow.json'), 'utf8'));
  const errWf = JSON.parse(fs.readFileSync(path.join(root, 'workflow.errors.json'), 'utf8'));

  const intakeNode = wf.nodes.find((n) => n.name === 'Config and Validation');
  const classifyNode = wf.nodes.find((n) => n.name === 'Dedupe, Classify and Prepare');
  const errFormatNode = errWf.nodes.find((n) => n.name === 'Format Failure Record');

  const urgentBody = inputs[2].body; // A03 urgent burst pipe

  // Case 1: $env.DESK_PAUSED = "true" -> paused: true, zero outbound
  const intakeTrue = runNodeJsCode(intakeNode.parameters.jsCode, {
    $env: { DESK_PAUSED: 'true' },
    $input: { first: () => ({ json: { body: urgentBody } }) },
    $execution: { id: 'vm-true' }
  });
  assert.equal(intakeTrue[0].json.paused, true, 'intake Code node must evaluate paused=true when $env.DESK_PAUSED is "true"');

  const classifyTrue = runNodeJsCode(classifyNode.parameters.jsCode, {
    $: () => ({ first: () => intakeTrue[0] }),
    $input: { all: () => [] }
  });
  assert.equal(classifyTrue[0].json.route, 'paused_human');
  assert.equal(classifyTrue[0].json.ackPrepared, false);
  assert.equal(classifyTrue[0].json.alertPrepared, false);

  const errTrue = runNodeJsCode(errFormatNode.parameters.jsCode, {
    $env: { DESK_PAUSED: 'true' },
    $input: { first: () => ({ json: {} }) }
  });
  assert.equal(errTrue[0].json.failure_alert_prepared, false);

  // Case 2: $env.DESK_PAUSED = "false" -> paused: false, prepares urgent alert and ack
  const intakeFalse = runNodeJsCode(intakeNode.parameters.jsCode, {
    $env: { DESK_PAUSED: 'false' },
    $input: { first: () => ({ json: { body: urgentBody } }) },
    $execution: { id: 'vm-false' }
  });
  assert.equal(intakeFalse[0].json.paused, false, 'intake Code node must evaluate paused=false when $env.DESK_PAUSED is "false"');

  const classifyFalse = runNodeJsCode(classifyNode.parameters.jsCode, {
    $: () => ({ first: () => intakeFalse[0] }),
    $input: { all: () => [] }
  });
  assert.equal(classifyFalse[0].json.route, 'alert_and_ack_prepared');
  assert.equal(classifyFalse[0].json.ackPrepared, true);
  assert.equal(classifyFalse[0].json.alertPrepared, true);
  assert.equal(classifyFalse[0].json.templateApproved, true);
  assert.equal(classifyFalse[0].json.eligibleAction, true);

  const errFalse = runNodeJsCode(errFormatNode.parameters.jsCode, {
    $env: { DESK_PAUSED: 'false' },
    $input: { first: () => ({ json: {} }) }
  });
  assert.equal(errFalse[0].json.failure_alert_prepared, true);

  // Case 3: $env missing/undefined -> fails closed (paused: true, zero outbound)
  const intakeMissing = runNodeJsCode(intakeNode.parameters.jsCode, {
    $env: {},
    $input: { first: () => ({ json: { body: urgentBody } }) },
    $execution: { id: 'vm-missing' }
  });
  assert.equal(intakeMissing[0].json.paused, true, 'intake Code node must fail closed (paused=true) when DESK_PAUSED is missing');

  const classifyMissing = runNodeJsCode(classifyNode.parameters.jsCode, {
    $: () => ({ first: () => intakeMissing[0] }),
    $input: { all: () => [] }
  });
  assert.equal(classifyMissing[0].json.route, 'paused_human');
  assert.equal(classifyMissing[0].json.ackPrepared, false);
  assert.equal(classifyMissing[0].json.alertPrepared, false);

  const errMissing = runNodeJsCode(errFormatNode.parameters.jsCode, {
    $env: undefined,
    $input: { first: () => ({ json: {} }) }
  });
  assert.equal(errMissing[0].json.failure_alert_prepared, false);
});
