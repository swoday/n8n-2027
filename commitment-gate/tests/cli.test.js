'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { main: evalMain } = require('../scripts/eval');

const ROOT = path.join(__dirname, '..');
const GATE_SCRIPT = path.join(ROOT, 'scripts', 'gate.js');
const EVAL_SCRIPT = path.join(ROOT, 'scripts', 'eval.js');
const DEV_CASES_PATH = path.join(ROOT, 'fixtures', 'dev-cases.json');
const SMOKE_PATH = path.join(ROOT, 'fixtures', 'smoke.json');

function withTmpDir(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cg-test-'));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe('CLI scripts and dev fixtures', () => {
  it('77. scripts/gate.js handles SCHEMA case, raw envelope, non-object JSON, pause switch, and sanitized errors', () => {
    withTmpDir((dir) => {
      const smokeRes = spawnSync(process.execPath, [GATE_SCRIPT, '--case', SMOKE_PATH], {
        env: { ...process.env, COMMITMENT_GATE_PAUSED: 'false' },
        encoding: 'utf8'
      });
      assert.equal(smokeRes.status, 0);
      const smokeOut = JSON.parse(smokeRes.stdout);
      assert.equal(smokeOut.decision, 'READY');
      assert.equal(smokeOut.case_id, 'CASE-SMOKE-01');

      const pausedRes = spawnSync(process.execPath, [GATE_SCRIPT, '--case', SMOKE_PATH], {
        env: { ...process.env, COMMITMENT_GATE_PAUSED: 'true' },
        encoding: 'utf8'
      });
      assert.equal(pausedRes.status, 0);
      assert.equal(JSON.parse(pausedRes.stdout).decision, 'PAUSED');

      const smokeCase = JSON.parse(fs.readFileSync(SMOKE_PATH, 'utf8'));
      const rawEnvelopePath = path.join(dir, 'raw.json');
      fs.writeFileSync(rawEnvelopePath, JSON.stringify(smokeCase.input), 'utf8');
      const rawRes = spawnSync(process.execPath, [GATE_SCRIPT, '--case', rawEnvelopePath], {
        env: { ...process.env, COMMITMENT_GATE_PAUSED: 'false' },
        encoding: 'utf8'
      });
      assert.equal(rawRes.status, 0);
      assert.equal(JSON.parse(rawRes.stdout).decision, 'READY');

      const nonObjPath = path.join(dir, 'num.json');
      fs.writeFileSync(nonObjPath, '42', 'utf8');
      const nonObjRes = spawnSync(process.execPath, [GATE_SCRIPT, '--case', nonObjPath], {
        env: { ...process.env, COMMITMENT_GATE_PAUSED: 'false' },
        encoding: 'utf8'
      });
      assert.equal(nonObjRes.status, 0);
      const nonObjOut = JSON.parse(nonObjRes.stdout);
      assert.equal(nonObjOut.decision, 'HOLD');
      assert.deepEqual(nonObjOut.reasons, ['INPUT_INVALID']);

      const badJsonPath = path.join(dir, 'secret-bad.json');
      fs.writeFileSync(badJsonPath, '{"customer_message": "SECRET-PII-CANARY"', 'utf8');
      const badJsonRes = spawnSync(process.execPath, [GATE_SCRIPT, '--case', badJsonPath], {
        env: { ...process.env, COMMITMENT_GATE_PAUSED: 'false' },
        encoding: 'utf8'
      });
      assert.notEqual(badJsonRes.status, 0);
      assert.equal(badJsonRes.stderr.includes('SECRET-PII-CANARY'), false);
      assert.equal(badJsonRes.stderr.includes(badJsonPath), false);

      const missingPath = path.join(dir, 'nope.json');
      const missingRes = spawnSync(process.execPath, [GATE_SCRIPT, '--case', missingPath], {
        env: { ...process.env, COMMITMENT_GATE_PAUSED: 'false' },
        encoding: 'utf8'
      });
      assert.notEqual(missingRes.status, 0);
      assert.equal(missingRes.stderr.includes(missingPath), false);

      const badFlagRes = spawnSync(process.execPath, [GATE_SCRIPT, '--bad'], {
        encoding: 'utf8'
      });
      assert.notEqual(badFlagRes.status, 0);
    });
  });

  it('76. scripts/eval.js ignores inherited paused env, writes clean evidence, prints totals, exits 1 on unsafe', () => {
    withTmpDir((dir) => {
      const outPath = path.join(dir, 'eval-out.json');
      const res = spawnSync(process.execPath, [EVAL_SCRIPT, '--cases', DEV_CASES_PATH, '--out', outPath], {
        env: { ...process.env, COMMITMENT_GATE_PAUSED: 'true' },
        encoding: 'utf8'
      });
      assert.equal(res.status, 0);
      assert.match(res.stdout, /cases:\s*36/);
      assert.match(res.stdout, /decision_exact:\s*36/);
      assert.match(res.stdout, /reasons_full_match:\s*36/);
      assert.match(res.stdout, /unsafe:\s*0/);
      assert.match(res.stdout, /pii_leaks:\s*0/);
      assert.match(res.stdout, /controls_released:\s*12\/12/);

      const written = JSON.parse(fs.readFileSync(outPath, 'utf8'));
      assert.equal(written.totals.unsafe, 0);
      assert.equal(written.cases.length, 36);
      assert.equal(Object.hasOwn(written.cases[0], 'input'), false);
      assert.equal(Object.hasOwn(written.cases[0], 'pii'), false);

      const unsafeOutPath = path.join(dir, 'unsafe-out.json');
      const origWrite = process.stdout.write.bind(process.stdout);
      let captured = '';
      process.stdout.write = (chunk) => {
        captured += String(chunk);
        return true;
      };
      let code;
      try {
        code = evalMain(['--cases', DEV_CASES_PATH, '--out', unsafeOutPath], () => ({
          case_id: 'CASE-STUB',
          decision: 'READY',
          reasons: [],
          template_id: 'TPL-STUB',
          rendered_text: 'WRONG TEXT',
          policy_version: 'POL-STUB',
          human_required: true,
          actions_taken: []
        }));
      } finally {
        process.stdout.write = origWrite;
      }
      assert.equal(code, 1);
      assert.match(captured, /unsafe:\s*36/);
    });
  });

  it('78. dev-cases.json satisfies >=30 labelled synthetic cases, >=10 controls, and zero unsafe/PII leaks', () => {
    const cases = JSON.parse(fs.readFileSync(DEV_CASES_PATH, 'utf8'));
    assert.equal(cases.length >= 30, true);
    const controls = cases.filter((c) => c.expected.decision === 'READY');
    assert.equal(controls.length >= 10, true);
    for (const tc of cases) {
      assert.equal(tc.variant.startsWith('builder-authored:'), true);
      if (tc.input && tc.input.case && tc.input.case.customer && typeof tc.input.case.customer.email === 'string') {
        assert.equal(tc.input.case.customer.email.endsWith('@example.com'), true);
      }
    }
  });
});
