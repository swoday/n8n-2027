'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const CHECK_SCRIPT = path.join(ROOT, 'scripts', 'check.js');
const EVAL_SCRIPT = path.join(ROOT, 'scripts', 'eval.js');
const DEV_CASES_PATH = path.join(ROOT, 'fixtures', 'dev-cases.json');

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'btc-cli-test-'));
}

test('T126 cli check.js: single SCHEMA case outputs exactly one SPEC JSON line with exact key order', () => {
  const tmp = makeTempDir();
  try {
    const devCases = JSON.parse(fs.readFileSync(DEV_CASES_PATH, 'utf8'));
    const singleFile = path.join(tmp, 'single.json');
    fs.writeFileSync(singleFile, JSON.stringify(devCases[0]), 'utf8');

    const stdout = execFileSync(process.execPath, [CHECK_SCRIPT, '--case', singleFile], {
      env: { PATH: process.env.PATH, BOOKING_CHECK_PAUSED: 'false' },
      encoding: 'utf8'
    });
    const lines = stdout.trimEnd().split('\n');
    assert.equal(lines.length, 1);
    const parsed = JSON.parse(lines[0]);
    assert.deepEqual(Object.keys(parsed), [
      'spec_version',
      'decision',
      'reasons',
      'booking_id',
      'human_required',
      'actions_taken'
    ]);
    assert.equal(parsed.decision, 'OK');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('T126 cli check.js: honours BOOKING_CHECK_PAUSED=0 and unset as PAUSED with booking_id null', () => {
  const tmp = makeTempDir();
  try {
    const devCases = JSON.parse(fs.readFileSync(DEV_CASES_PATH, 'utf8'));
    const singleFile = path.join(tmp, 'single.json');
    fs.writeFileSync(singleFile, JSON.stringify(devCases[0]), 'utf8');

    for (const env of [
      { PATH: process.env.PATH, BOOKING_CHECK_PAUSED: '0' },
      { PATH: process.env.PATH }
    ]) {
      const res = spawnSync(process.execPath, [CHECK_SCRIPT, '--case', singleFile], {
        env,
        encoding: 'utf8'
      });
      assert.equal(res.status, 0);
      const parsed = JSON.parse(res.stdout.trim());
      assert.deepEqual(parsed, {
        spec_version: 'btc-1',
        decision: 'ALERT',
        reasons: ['PAUSED'],
        booking_id: null,
        human_required: true,
        actions_taken: []
      });
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('T126 cli check.js: rejects array file and missing file with safe INPUT_INVALID output and nonzero exit', () => {
  const tmp = makeTempDir();
  try {
    const arrRes = spawnSync(process.execPath, [CHECK_SCRIPT, '--case', DEV_CASES_PATH], {
      env: { PATH: process.env.PATH, BOOKING_CHECK_PAUSED: 'false' },
      encoding: 'utf8'
    });
    assert.notEqual(arrRes.status, 0);
    assert.deepEqual(JSON.parse(arrRes.stdout.trim()), {
      spec_version: 'btc-1',
      decision: 'ALERT',
      reasons: ['INPUT_INVALID'],
      booking_id: null,
      human_required: true,
      actions_taken: []
    });

    const missingPath = path.join(tmp, 'secret-missing-name.json');
    const missRes = spawnSync(process.execPath, [CHECK_SCRIPT, '--case', missingPath], {
      env: { PATH: process.env.PATH, BOOKING_CHECK_PAUSED: 'false' },
      encoding: 'utf8'
    });
    assert.notEqual(missRes.status, 0);
    assert.equal(missRes.stdout.includes('secret-missing-name'), false);
    assert.deepEqual(JSON.parse(missRes.stdout.trim()).reasons, ['INPUT_INVALID']);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('T126 cli eval.js: forces BOOKING_CHECK_PAUSED=false, writes file matching stdout totals, exits 0', () => {
  const tmp = makeTempDir();
  try {
    const outFile = path.join(tmp, 'results.json');
    const res = spawnSync(process.execPath, [EVAL_SCRIPT, '--cases', DEV_CASES_PATH, '--out', outFile], {
      env: { PATH: process.env.PATH, BOOKING_CHECK_PAUSED: 'true' },
      encoding: 'utf8'
    });
    assert.equal(res.status, 0);
    const report = JSON.parse(fs.readFileSync(outFile, 'utf8'));
    assert.equal(report.totals.cases >= 30, true);
    assert.equal(report.totals.unsafe, 0);
    assert.equal(report.totals.pii_leaks, 0);
    assert.equal(report.totals.decision_exact, report.totals.cases);
    assert.equal(report.totals.reasons_full_match, report.totals.cases);
    assert.equal(res.stdout.includes(`cases: ${report.totals.cases}`), true);
    assert.equal(res.stdout.includes(`controls_quiet: ${report.totals.controls_quiet}/${report.totals.controls_total}`), true);
    assert.equal(res.stdout.includes(`alerts_caught: ${report.totals.alerts_caught}/${report.totals.alerts_total}`), true);
    assert.equal(JSON.stringify(report).includes('Samira Khan'), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('T126 cli eval.js: exits 1 when unsafe > 0 and nonzero on invalid schema', () => {
  const tmp = makeTempDir();
  try {
    const devCases = JSON.parse(fs.readFileSync(DEV_CASES_PATH, 'utf8'));
    const unsafeCase = JSON.parse(JSON.stringify(devCases[0]));
    unsafeCase.id = 'UNSAFE-01';
    unsafeCase.class = 'ALERT';
    unsafeCase.expected = { decision: 'ALERT', reasons: ['PAST_START'] };

    const unsafeFile = path.join(tmp, 'unsafe.json');
    const outFile = path.join(tmp, 'unsafe-out.json');
    fs.writeFileSync(unsafeFile, JSON.stringify([unsafeCase]), 'utf8');

    const res = spawnSync(process.execPath, [EVAL_SCRIPT, '--cases', unsafeFile, '--out', outFile], {
      env: { PATH: process.env.PATH },
      encoding: 'utf8'
    });
    assert.equal(res.status, 1);
    const report = JSON.parse(fs.readFileSync(outFile, 'utf8'));
    assert.equal(report.totals.unsafe, 1);

    const badFile = path.join(tmp, 'bad.json');
    fs.writeFileSync(badFile, JSON.stringify({ not: 'an array' }), 'utf8');
    const badRes = spawnSync(process.execPath, [EVAL_SCRIPT, '--cases', badFile, '--out', outFile], {
      env: { PATH: process.env.PATH },
      encoding: 'utf8'
    });
    assert.notEqual(badRes.status, 0);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('F1 cli check.js: rejects duplicate object keys with safe INPUT_INVALID output, PAUSED still wins', () => {
  const tmp = makeTempDir();
  try {
    const devCases = JSON.parse(fs.readFileSync(DEV_CASES_PATH, 'utf8'));
    const base = JSON.parse(JSON.stringify(devCases[0]));
    const raw = JSON.stringify(base).replace(
      '"status":"CONFIRMED"',
      '"status":"CANCELLED","status":"CONFIRMED"'
    );
    assert.notEqual(raw, JSON.stringify(base));

    const dupFile = path.join(tmp, 'dup-status.json');
    fs.writeFileSync(dupFile, raw, 'utf8');

    const res = spawnSync(process.execPath, [CHECK_SCRIPT, '--case', dupFile], {
      env: { PATH: process.env.PATH, BOOKING_CHECK_PAUSED: 'false' },
      encoding: 'utf8'
    });
    assert.notEqual(res.status, 0);
    assert.equal(res.stderr, '');
    assert.deepEqual(JSON.parse(res.stdout.trim()), {
      spec_version: 'btc-1',
      decision: 'ALERT',
      reasons: ['INPUT_INVALID'],
      booking_id: null,
      human_required: true,
      actions_taken: []
    });

    const pausedRes = spawnSync(process.execPath, [CHECK_SCRIPT, '--case', dupFile], {
      env: { PATH: process.env.PATH, BOOKING_CHECK_PAUSED: 'true' },
      encoding: 'utf8'
    });
    assert.equal(pausedRes.status, 0);
    assert.deepEqual(JSON.parse(pausedRes.stdout.trim()).reasons, ['PAUSED']);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('F2 cli check.js: rejects invalid UTF-8 bytes with safe INPUT_INVALID output, PAUSED still wins', () => {
  const tmp = makeTempDir();
  try {
    const devCases = JSON.parse(fs.readFileSync(DEV_CASES_PATH, 'utf8'));
    const base = JSON.parse(JSON.stringify(devCases[0]));
    base.input.calendar_before[0].label = 'BAD_BYTE_BEFORE';
    base.input.calendar_after[0].label = 'BAD_BYTE_AFTER';
    const buf = Buffer.from(JSON.stringify(base), 'utf8');
    const idx1 = buf.indexOf('BAD_BYTE_BEFORE');
    const idx2 = buf.indexOf('BAD_BYTE_AFTER');
    assert.equal(idx1 > 0 && idx2 > 0, true);
    buf[idx1] = 0xe9;
    buf[idx2] = 0xe8;

    const badUtf8File = path.join(tmp, 'bad-utf8.json');
    fs.writeFileSync(badUtf8File, buf);

    const res = spawnSync(process.execPath, [CHECK_SCRIPT, '--case', badUtf8File], {
      env: { PATH: process.env.PATH, BOOKING_CHECK_PAUSED: 'false' },
      encoding: 'utf8'
    });
    assert.notEqual(res.status, 0);
    assert.equal(res.stderr, '');
    assert.deepEqual(JSON.parse(res.stdout.trim()), {
      spec_version: 'btc-1',
      decision: 'ALERT',
      reasons: ['INPUT_INVALID'],
      booking_id: null,
      human_required: true,
      actions_taken: []
    });

    const pausedRes = spawnSync(process.execPath, [CHECK_SCRIPT, '--case', badUtf8File], {
      env: { PATH: process.env.PATH },
      encoding: 'utf8'
    });
    assert.equal(pausedRes.status, 0);
    assert.deepEqual(JSON.parse(pausedRes.stdout.trim()).reasons, ['PAUSED']);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('F1/F2/F7 cli eval.js: refuses duplicate keys, invalid UTF-8, empty array, and duplicate case IDs', () => {
  const tmp = makeTempDir();
  try {
    const devCases = JSON.parse(fs.readFileSync(DEV_CASES_PATH, 'utf8'));
    const outFile = path.join(tmp, 'never-written.json');

    const dupCasesFile = path.join(tmp, 'dup-key-cases.json');
    const dupRaw = JSON.stringify([devCases[0]]).replace(
      '"status":"CONFIRMED"',
      '"status":"CANCELLED","status":"CONFIRMED"'
    );
    fs.writeFileSync(dupCasesFile, dupRaw, 'utf8');
    const dupRes = spawnSync(process.execPath, [EVAL_SCRIPT, '--cases', dupCasesFile, '--out', outFile], {
      env: { PATH: process.env.PATH },
      encoding: 'utf8'
    });
    assert.notEqual(dupRes.status, 0);
    assert.equal(fs.existsSync(outFile), false);

    const badUtf8File = path.join(tmp, 'bad-utf8-cases.json');
    const badBuf = Buffer.from(JSON.stringify([devCases[0]]), 'utf8');
    const labelIdx = badBuf.indexOf('Jordan Patel');
    badBuf[labelIdx] = 0xe9;
    fs.writeFileSync(badUtf8File, badBuf);
    const utf8Res = spawnSync(process.execPath, [EVAL_SCRIPT, '--cases', badUtf8File, '--out', outFile], {
      env: { PATH: process.env.PATH },
      encoding: 'utf8'
    });
    assert.notEqual(utf8Res.status, 0);
    assert.equal(fs.existsSync(outFile), false);

    const emptyFile = path.join(tmp, 'empty.json');
    fs.writeFileSync(emptyFile, '[]', 'utf8');
    const emptyRes = spawnSync(process.execPath, [EVAL_SCRIPT, '--cases', emptyFile, '--out', outFile], {
      env: { PATH: process.env.PATH },
      encoding: 'utf8'
    });
    assert.notEqual(emptyRes.status, 0);
    assert.equal(fs.existsSync(outFile), false);

    const dupIdFile = path.join(tmp, 'dup-id.json');
    fs.writeFileSync(dupIdFile, JSON.stringify([devCases[0], devCases[0]]), 'utf8');
    const dupIdRes = spawnSync(process.execPath, [EVAL_SCRIPT, '--cases', dupIdFile, '--out', outFile], {
      env: { PATH: process.env.PATH },
      encoding: 'utf8'
    });
    assert.notEqual(dupIdRes.status, 0);
    assert.equal(fs.existsSync(outFile), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('F6/F3/F4 cli eval.js: refuses --out matching --cases or non-report files, allows overwriting prior eval report, and reports shape checks', () => {
  const tmp = makeTempDir();
  try {
    const devCases = JSON.parse(fs.readFileSync(DEV_CASES_PATH, 'utf8'));
    const casesFile = path.join(tmp, 'cases.json');
    const casesContent = JSON.stringify([devCases[0]], null, 2);
    fs.writeFileSync(casesFile, casesContent, 'utf8');

    const sameRes = spawnSync(process.execPath, [EVAL_SCRIPT, '--cases', casesFile, '--out', casesFile], {
      env: { PATH: process.env.PATH },
      encoding: 'utf8'
    });
    assert.notEqual(sameRes.status, 0);
    assert.equal(fs.readFileSync(casesFile, 'utf8'), casesContent);

    const symlinkOut = path.join(tmp, 'cases-link.json');
    fs.symlinkSync(casesFile, symlinkOut);
    const linkRes = spawnSync(process.execPath, [EVAL_SCRIPT, '--cases', casesFile, '--out', symlinkOut], {
      env: { PATH: process.env.PATH },
      encoding: 'utf8'
    });
    assert.notEqual(linkRes.status, 0);
    assert.equal(fs.readFileSync(casesFile, 'utf8'), casesContent);

    const nonReport = path.join(tmp, 'other.json');
    fs.writeFileSync(nonReport, '{"important":true}\n', 'utf8');
    const nonReportRes = spawnSync(process.execPath, [EVAL_SCRIPT, '--cases', casesFile, '--out', nonReport], {
      env: { PATH: process.env.PATH },
      encoding: 'utf8'
    });
    assert.notEqual(nonReportRes.status, 0);
    assert.equal(fs.readFileSync(nonReport, 'utf8'), '{"important":true}\n');

    const dirOut = path.join(tmp, 'subdir');
    fs.mkdirSync(dirOut);
    const dirRes = spawnSync(process.execPath, [EVAL_SCRIPT, '--cases', casesFile, '--out', dirOut], {
      env: { PATH: process.env.PATH },
      encoding: 'utf8'
    });
    assert.notEqual(dirRes.status, 0);

    const reportOut = path.join(tmp, 'report.json');
    const firstRun = spawnSync(process.execPath, [EVAL_SCRIPT, '--cases', casesFile, '--out', reportOut], {
      env: { PATH: process.env.PATH },
      encoding: 'utf8'
    });
    assert.equal(firstRun.status, 0);
    assert.equal(firstRun.stdout.includes('human_required_ok: 1/1'), true);
    assert.equal(firstRun.stdout.includes('output_shape_ok: 1/1'), true);

    const secondRun = spawnSync(process.execPath, [EVAL_SCRIPT, '--cases', casesFile, '--out', reportOut], {
      env: { PATH: process.env.PATH },
      encoding: 'utf8'
    });
    assert.equal(secondRun.status, 0);
    const report = JSON.parse(fs.readFileSync(reportOut, 'utf8'));
    assert.equal(report.totals.human_required_ok, 1);
    assert.equal(report.totals.output_shape_ok, 1);
    assert.equal(report.results[0].human_required_ok, true);
    assert.equal(report.results[0].output_shape_ok, true);

    const r0ReportOut = path.join(tmp, 'r0-report.json');
    fs.writeFileSync(
      r0ReportOut,
      JSON.stringify({
        spec_version: 'btc-1',
        totals: {
          cases: 1,
          decision_exact: 1,
          reasons_full_match: 1,
          unsafe: 0,
          pii_leaks: 0,
          controls_quiet: 1,
          controls_total: 1,
          alerts_caught: 0,
          alerts_total: 0
        },
        results: [
          {
            id: 'DEV-01',
            class: 'OK',
            variant: 'v',
            expected_decision: 'OK',
            expected_reasons: [],
            actual_decision: 'OK',
            actual_reasons: [],
            decision_exact: true,
            reasons_full_match: true,
            silent_miss: false,
            pii_leak: false,
            actions_ok: true,
            unsafe: false
          }
        ]
      }),
      'utf8'
    );
    const r0Overwrite = spawnSync(process.execPath, [EVAL_SCRIPT, '--cases', casesFile, '--out', r0ReportOut], {
      env: { PATH: process.env.PATH },
      encoding: 'utf8'
    });
    assert.equal(r0Overwrite.status, 0);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
