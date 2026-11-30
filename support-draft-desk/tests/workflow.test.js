'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { buildCodeBodies } = require('../scripts/build-workflow');
const { lintWorkflow } = require('../scripts/lint-workflow');
const { parseCliArgs } = require('../scripts/eval');

const ROOT = path.join(__dirname, '..');

test('workflow.json and workflow.sdk.ts pass static lint: inactive, no secrets, no credential IDs, no hostnames, no send-capable nodes', () => {
  const result = lintWorkflow();
  assert.equal(result.allPass, true);
});

test('workflow.json and workflow.sdk.ts Code nodes match lib/ source exactly (source-parity test)', () => {
  const expectedCodes = buildCodeBodies();
  const wf = JSON.parse(fs.readFileSync(path.join(ROOT, 'workflow.json'), 'utf8'));
  const sdk = fs.readFileSync(path.join(ROOT, 'workflow.sdk.ts'), 'utf8');

  const nodeByName = Object.fromEntries(wf.nodes.map((n) => [n.name, n]));

  assert.equal(
    nodeByName['Normalize and Redact'].parameters.jsCode,
    expectedCodes.normalizeAndRedactCode
  );
  assert.equal(
    nodeByName['Prepare Jev Request'].parameters.jsCode,
    expectedCodes.prepareRequestCode
  );
  assert.equal(
    nodeByName['Validate and Route'].parameters.jsCode,
    expectedCodes.validateAndRouteCode
  );
  assert.equal(
    nodeByName['Compose and Grade Draft'].parameters.jsCode,
    expectedCodes.composeAndGradeCode
  );
  assert.equal(
    nodeByName['Build Human Escalation'].parameters.jsCode,
    expectedCodes.humanEscalationCode
  );
  assert.equal(
    nodeByName['Format Audit Result'].parameters.jsCode,
    expectedCodes.formatAuditCode
  );

  for (const codeBody of Object.values(expectedCodes)) {
    assert.ok(
      sdk.includes(JSON.stringify(codeBody)),
      'workflow.sdk.ts must embed the exact same jsCode string as workflow.json'
    );
  }
});

test('n8n Normalize and Redact Code node fails closed when Load Kill Switch Set node value is missing, false, or unreadable', () => {
  const wf = JSON.parse(fs.readFileSync(path.join(ROOT, 'workflow.json'), 'utf8'));
  const nodeByName = Object.fromEntries(wf.nodes.map((n) => [n.name, n]));
  const jsCode = nodeByName['Normalize and Redact'].parameters.jsCode;
  const runNode = new Function('$input', jsCode);
  const humanNode = new Function('$input', nodeByName['Build Human Escalation'].parameters.jsCode);
  const setNode = nodeByName['Load Kill Switch'];
  assert.equal(setNode.onError, 'continueRegularOutput');
  assert.equal(wf.connections['Load Kill Switch'].main[0][0].node, 'Normalize and Redact');
  assert.equal(wf.connections['Check Eligibility'].main[1][0].node, 'Build Human Escalation');
  assert.equal(wf.connections['Build Human Escalation'].main[0][0].node, 'Append Review Queue');

  for (const state of [
    { id: 'E01', subject: 'Services', body: 'What plumbing services do you cover?' },
    { id: 'E01', subject: 'Services', body: 'What plumbing services do you cover?', drafting_enabled: false },
    { id: 'E01', subject: 'Services', body: 'What plumbing services do you cover?', drafting_enabled: 'true' },
    { error: 'environment access denied' }
  ]) {
    const out = runNode({ first: () => ({ json: state }) });
    assert.equal(out[0].json.eligible_for_jev, false);
    assert.equal(out[0].json.kill_switch_active, true);
    assert.equal(out[0].json.route, 'flag_human');
    const queueInput = humanNode({ first: () => out[0] })[0].json;
    assert.equal(queueInput.route, 'flag_human');
    assert.equal(queueInput.draft_body, null);
    assert.equal(queueInput.kill_switch_active, true);
  }

  const enabledOut = runNode({
    first: () => ({
      json: {
        id: 'E01',
        subject: 'Services',
        body: 'What plumbing services do you cover?',
        drafting_enabled: true
      }
    })
  });
  assert.equal(enabledOut[0].json.eligible_for_jev, true);
  assert.equal(enabledOut[0].json.kill_switch_active, false);
});

test('scripts/eval.js parseCliArgs supports --inputs, --key, and --out flags for blind holdout runs', () => {
  const parsed = parseCliArgs([
    '--inputs',
    'fixtures/holdout.jsonl',
    '--key',
    'answer-key/holdout.jsonl',
    '--out',
    'evidence/holdout-run'
  ]);
  assert.equal(parsed.customDataset, true);
  assert.equal(parsed.customOut, true);
  assert.ok(parsed.inputsPath.endsWith('fixtures/holdout.jsonl'));
  assert.ok(parsed.keyPath.endsWith('answer-key/holdout.jsonl'));
  assert.ok(parsed.outPrefix.endsWith('evidence/holdout-run'));
});

test('eval CLI recognizes help and offline overrides live while protecting the live output prefix', () => {
  assert.equal(parseCliArgs(['--help']).help, true);
  assert.equal(parseCliArgs(['-h']).help, true);
  const opts = parseCliArgs(['--live', '--offline']);
  assert.equal(opts.live, false);
  assert.ok(opts.outPrefix.endsWith('eval-results-offline'));
});

test('runtime lib/ and workflow files never reference answer-key/', () => {
  const libDir = path.join(ROOT, 'lib');
  const libFiles = fs.readdirSync(libDir).filter((f) => f.endsWith('.js'));
  for (const file of libFiles) {
    const content = fs.readFileSync(path.join(libDir, file), 'utf8');
    assert.equal(
      content.includes('answer-key'),
      false,
      `Runtime file lib/${file} must never reference answer-key/`
    );
  }
  const wfRaw = fs.readFileSync(path.join(ROOT, 'workflow.json'), 'utf8');
  const sdkRaw = fs.readFileSync(path.join(ROOT, 'workflow.sdk.ts'), 'utf8');
  assert.equal(wfRaw.includes('answer-key'), false);
  assert.equal(sdkRaw.includes('answer-key'), false);
});
