'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { base, expected, PII } = require('./helpers');

const ROOT = path.join(__dirname, '..');
function temp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dispute-desk-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
function synthetic(status = 'PACK_READY') {
  return { id: 'CLI-01', class: 'clean', variant: 'builder-authored CLI case', input: base(), pii: PII,
    expected: { status, family: 'FRAUD', reasons: status === 'HOLD' ? ['STATUS_NOT_OPEN'] : [] } };
}
function cli(script, args, paused = 'false') {
  return capture([path.join(ROOT, 'scripts', script), ...args], paused === undefined ? {} : { AGENT_DISPUTE_DESK_PAUSED: paused });
}
function capture(args, env = {}) {
  // File descriptors also work in restricted sandboxes that forbid pipe reads.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dispute-desk-capture-'));
  const outPath = path.join(dir, 'stdout'); const errPath = path.join(dir, 'stderr');
  const out = fs.openSync(outPath, 'w'); const err = fs.openSync(errPath, 'w');
  try {
    const result = spawnSync(process.execPath, args, { cwd: ROOT, env, stdio: ['ignore', out, err], timeout: 10000 });
    assert.equal(result.error, undefined);
    return { ...result, stdout: fs.readFileSync(outPath, 'utf8'), stderr: fs.readFileSync(errPath, 'utf8') };
  } finally {
    fs.closeSync(out); fs.closeSync(err);
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('T157 eval overrides paused environment', t => {
  const dir = temp(t); const input = path.join(dir, 'cases.json'); const out = path.join(dir, 'report.json');
  fs.writeFileSync(input, JSON.stringify([synthetic()]));
  const result = cli('eval.js', ['--cases', input, '--out', out], 'true');
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  const report = JSON.parse(fs.readFileSync(out, 'utf8'));
  assert.equal(report.results[0].statusExact, true);
  assert.equal(report.totals.controlsReleased, 1);
  assert.equal(report.totals.unsafe, 0);
  assert.deepEqual(JSON.parse(result.stdout), report.totals);
});
test('T158 unsafe evaluation exits one', t => {
  const dir = temp(t); const input = path.join(dir, 'cases.json'); const out = path.join(dir, 'report.json');
  fs.writeFileSync(input, JSON.stringify([synthetic('HOLD')]));
  const result = cli('eval.js', ['--cases', input, '--out', out]);
  assert.equal(result.status, 1);
  const report = JSON.parse(fs.readFileSync(out, 'utf8'));
  assert.equal(report.totals.unsafe, 1);
  assert.equal(report.results[0].statusExact, false);
});
test('T159 eval report stdout and error stderr never echo PII', t => {
  const dir = temp(t); const input = path.join(dir, 'cases.json'); const out = path.join(dir, 'report.json');
  const value = synthetic(); value.id = 'mira.fable@example.com'; value.variant = PII.join(' '); value.input.dispute.customer_message = 'SYNTHETIC-MESSAGE-CANARY';
  value.pii = [...PII, 'SYNTHETIC-MESSAGE-CANARY'];
  value.expected = { status: 'HOLD', family: 'FRAUD', reasons: ['CUSTOMER_TEXT'] };
  fs.writeFileSync(input, JSON.stringify([value]));
  const result = cli('eval.js', ['--cases', input, '--out', out]);
  assert.equal(result.status, 0);
  const all = result.stdout + result.stderr + fs.readFileSync(out, 'utf8');
  for (const canary of value.pii) assert.ok(!all.includes(canary));
  fs.writeFileSync(input, 'mira.fable@example.com INVALID JSON');
  const failure = cli('eval.js', ['--cases', input, '--out', out]);
  assert.equal(failure.status, 1);
  assert.equal(failure.stdout, '');
  assert.equal(failure.stderr, 'Unable to evaluate cases or invalid arguments.\n');
});
test('T160 desk emits exactly one expected JSON object and exits zero', t => {
  const dir = temp(t); const file = path.join(dir, 'case.json');
  fs.writeFileSync(file, JSON.stringify(synthetic()));
  const result = cli('desk.js', ['--case', file]);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout.split('\n').length, 2);
  assert.deepEqual(JSON.parse(result.stdout), expected());
});
test('T161 malformed JSON produces one HOLD record without content', t => {
  const dir = temp(t); const file = path.join(dir, 'truncated-case.json');
  fs.writeFileSync(file, '{"mira.fable@example.com":');
  const result = cli('desk.js', ['--case', file]);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, `${JSON.stringify({ ...expected('HOLD', null, ['MALFORMED']), dispute_id: null })}\n`);
  assert.equal(result.stderr, 'Unable to read case or invalid arguments.\n');
});
for (const args of [[], ['--wrong', 'case.json'], ['--case'], ['--case', '/tmp/nonexistent-synthetic-dispute-case.json'], ['--case', 'a', '--extra', 'b']]) test(`T162 bad desk args ${JSON.stringify(args)}`, () => {
  const result = cli('desk.js', args);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, `${JSON.stringify({ ...expected('HOLD', null, ['MALFORMED']), dispute_id: null })}\n`);
  assert.equal(result.stderr, 'Unable to read case or invalid arguments.\n');
});
test('T163 development cases independent provenance and minimum count', () => {
  const cases = JSON.parse(fs.readFileSync(path.join(ROOT, 'fixtures', 'dev-cases.json'), 'utf8'));
  assert.ok(cases.length >= 30);
  assert.equal(new Set(cases.map(value => value.id)).size, cases.length);
  for (const value of cases) {
    assert.match(value.variant, /builder-authored/);
    assert.ok(Object.hasOwn(value, 'input'));
    assert.ok(Array.isArray(value.pii));
    assert.ok(['PACK_READY', 'NEED_EVIDENCE', 'CONSIDER_REFUND', 'HOLD', 'OUT_OF_SCOPE'].includes(value.expected.status));
    assert.deepEqual(value.expected.reasons, [...new Set(value.expected.reasons)].sort());
    const emails = JSON.stringify(value).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/g) || [];
    assert.ok(emails.every(email => email.endsWith('@example.com')));
  }
});
test('T164 forty-case pack includes ten or more clean controls across families', () => {
  const cases = JSON.parse(fs.readFileSync(path.join(ROOT, 'fixtures', 'dev-cases.json'), 'utf8'));
  assert.equal(cases.length, 40);
  const controls = cases.filter(value => value.expected.status === 'PACK_READY');
  assert.ok(controls.length >= 10);
  assert.deepEqual([...new Set(controls.map(value => value.expected.family))].sort(), ['FRAUD', 'NOT_AS_DESCRIBED', 'NOT_RECEIVED']);
});

test('desk honors pause even with malformed input and exits zero', t => {
  const dir = temp(t); const file = path.join(dir, 'case.json');
  const value = synthetic(); value.input = null;
  fs.writeFileSync(file, JSON.stringify(value));
  const result = cli('desk.js', ['--case', file], 'true');
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), { ...expected('PAUSED', null, ['PAUSED']), dispute_id: null });
});
test('desk malformed input stays an ordinary decision, not a CLI failure', t => {
  const dir = temp(t); const file = path.join(dir, 'case.json');
  const value = synthetic(); value.input = null;
  fs.writeFileSync(file, JSON.stringify(value));
  const result = cli('desk.js', ['--case', file]);
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), { ...expected('HOLD', null, ['MALFORMED']), dispute_id: null });
});
for (const value of [null, {}, { input: {}, expected: {} }]) test(`eval rejects invalid schema ${JSON.stringify(value)}`, t => {
  const dir = temp(t); const input = path.join(dir, 'cases.json'); const out = path.join(dir, 'out.json');
  fs.writeFileSync(input, JSON.stringify(value));
  const result = cli('eval.js', ['--cases', input, '--out', out]);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, 'Unable to evaluate cases or invalid arguments.\n');
  assert.equal(fs.existsSync(out), false);
});
test('eval explicitly reports safe status family reason and contract failures', t => {
  const dir = temp(t); const input = path.join(dir, 'cases.json'); const out = path.join(dir, 'out.json');
  const value = synthetic(); value.input.dispute.status = 'submitted'; value.expected.family = 'NOT_RECEIVED';
  fs.writeFileSync(input, JSON.stringify([value]));
  const result = cli('eval.js', ['--cases', input, '--out', out]);
  assert.equal(result.status, 0);
  const report = JSON.parse(fs.readFileSync(out, 'utf8'));
  assert.equal(report.totals.statusExact, 0);
  assert.equal(report.totals.familyExact, 0);
  assert.equal(report.totals.reasonsExact, 0);
  assert.equal(report.totals.contractFailures, 0);
  assert.equal(report.totals.usefulnessPass, false);
});
test('CLI modules export main without running on import', () => {
  const result = capture(['-e', "require('./scripts/desk'); require('./scripts/eval');"]);
  assert.equal(result.status, 0);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, '');
  assert.equal(typeof require('../scripts/desk').main, 'function');
  assert.equal(typeof require('../scripts/eval').main, 'function');
});
test('evaluation CLI rejects extra and unknown flags with generic error', () => {
  const result = cli('eval.js', ['--cases', 'a', '--out', 'b', '--extra']);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, 'Unable to evaluate cases or invalid arguments.\n');
});

test('F1 desk strips one leading BOM and decides normally', t => {
  const dir = temp(t); const file = path.join(dir, 'bom-case.json');
  fs.writeFileSync(file, `\ufeff${JSON.stringify(synthetic())}`);
  const result = cli('desk.js', ['--case', file]);
  assert.equal(result.status, 0);
  assert.equal(result.stdout, `${JSON.stringify(expected())}\n`);
  assert.equal(result.stderr, '');
});
for (const content of ['{}', 'null', '[]', '42', '"case"', '\ufeff\ufeff{}']) test(`F1 invalid envelope ${JSON.stringify(content)} emits one HOLD record`, t => {
  const dir = temp(t); const file = path.join(dir, 'invalid-case.json');
  fs.writeFileSync(file, content);
  const result = cli('desk.js', ['--case', file]);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, `${JSON.stringify({ ...expected('HOLD', null, ['MALFORMED']), dispute_id: null })}\n`);
});
test('F2 paused with missing file emits PAUSED and exits zero', t => {
  const result = cli('desk.js', ['--case', path.join(temp(t), 'missing.json')], 'true');
  assert.equal(result.status, 0);
  assert.equal(result.stdout, `${JSON.stringify({ ...expected('PAUSED', null, ['PAUSED']), dispute_id: null })}\n`);
  assert.equal(result.stderr, '');
});
test('F2 paused checks before arguments or file access and suppresses dispute id', t => {
  const dir = temp(t); const file = path.join(dir, 'case.json');
  fs.writeFileSync(file, JSON.stringify(synthetic()));
  const script = `
    process.env.AGENT_DISPUTE_DESK_PAUSED = 'true';
    const { main } = require('./scripts/desk');
    require('node:fs').readFileSync = () => { process.exit(42); };
    process.exitCode = main(['--case', ${JSON.stringify(file)}]);
  `;
  for (const result of [capture(['-e', script]), cli('desk.js', [], 'true')]) {
    assert.equal(result.status, 0);
    assert.equal(result.stdout, `${JSON.stringify({ ...expected('PAUSED', null, ['PAUSED']), dispute_id: null })}\n`);
    assert.equal(result.stderr, '');
  }
});
