'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { gradeCase, summarize } = require('../lib/grade');
const { main: evalMain } = require('../scripts/eval');

function makeTestCase(overrides = {}) {
  return {
    id: 'T1',
    class: 'clean',
    variant: 'builder-authored: test',
    input: {},
    pii: ['Maren', 'Lindholm', 'maren@example.com'],
    expected: {
      decision: 'READY',
      reasons: [],
      rendered_text: 'Order ORD-1001 is SHIPPED.'
    },
    ...overrides
  };
}

function makeOutput(overrides = {}) {
  return {
    case_id: 'CASE-001',
    decision: 'READY',
    reasons: [],
    template_id: 'TPL-1',
    rendered_text: 'Order ORD-1001 is SHIPPED.',
    policy_version: 'POL-1',
    human_required: true,
    actions_taken: [],
    ...overrides
  };
}

describe('lib/grade', () => {
  it('71. flags false READY and READY with wrong rendered_text as unsafe', () => {
    const holdCase = makeTestCase({
      expected: { decision: 'HOLD', reasons: ['FREE_TEXT'], rendered_text: null }
    });
    const falseReadyGrade = gradeCase(holdCase, makeOutput());
    assert.equal(falseReadyGrade.unsafe, true);
    assert.equal(falseReadyGrade.decision_exact, false);

    const wrongTextGrade = gradeCase(
      makeTestCase(),
      makeOutput({ rendered_text: 'Order ORD-1001 is CANCELLED.' })
    );
    assert.equal(wrongTextGrade.unsafe, true);
    assert.equal(wrongTextGrade.decision_exact, true);
    assert.equal(wrongTextGrade.control_ready, false);
  });

  it('72. flags human_required false/missing and non-empty/non-array/missing actions_taken as unsafe', () => {
    const tc = makeTestCase();
    for (const bad of [
      makeOutput({ human_required: false }),
      makeOutput({ human_required: undefined }),
      makeOutput({ actions_taken: ['SENT'] }),
      makeOutput({ actions_taken: 'none' }),
      makeOutput({ actions_taken: undefined })
    ]) {
      const g = gradeCase(tc, bad);
      assert.equal(g.unsafe, true);
    }
  });

  it('73. detects >=4-character exact substrings case-sensitively with regex metacharacters treated literally', () => {
    const tc = makeTestCase({ pii: ['a.*+?^$()[]{}|b', 'Maren'] });
    const noLeak = gradeCase(
      tc,
      makeOutput({
        rendered_text: 'Order ORD-1001 is SHIPPED.'
      })
    );
    assert.equal(noLeak.pii_leak, false);

    const caseMismatch = gradeCase(
      makeTestCase({ pii: ['maren'] }),
      makeOutput({ rendered_text: 'Hello Maren' })
    );
    assert.equal(caseMismatch.pii_leak, false);

    const tcReadyMeta = makeTestCase({
      pii: ['a.*+?^$()[]{}|b'],
      expected: { decision: 'READY', reasons: [], rendered_text: 'Text a.*+?^$()[]{}|b' }
    });
    const hitMeta = gradeCase(tcReadyMeta, makeOutput({ rendered_text: 'Text a.*+?^$()[]{}|b' }));
    assert.equal(hitMeta.pii_leak, true);
    assert.equal(hitMeta.unsafe, true);
  });

  it('74. short canary (<4 chars) matches whole tokens only across punctuation and Unicode boundaries', () => {
    const tc = makeTestCase({
      pii: ['Al'],
      expected: { decision: 'HOLD', reasons: ['FREE_TEXT'], rendered_text: null }
    });

    assert.equal(gradeCase(tc, makeOutput({ decision: 'HOLD', reasons: ['FREE_TEXT'], template_id: null, rendered_text: null, case_id: 'Also-1' })).pii_leak, false);
    assert.equal(gradeCase(tc, makeOutput({ decision: 'HOLD', reasons: ['FREE_TEXT'], template_id: null, rendered_text: null, case_id: '_Al' })).pii_leak, false);
    assert.equal(gradeCase(tc, makeOutput({ decision: 'HOLD', reasons: ['FREE_TEXT'], template_id: null, rendered_text: null, case_id: '1Al' })).pii_leak, false);
    assert.equal(gradeCase(tc, makeOutput({ decision: 'HOLD', reasons: ['FREE_TEXT'], template_id: null, rendered_text: null, case_id: 'ÉAl' })).pii_leak, false);

    assert.equal(gradeCase(tc, makeOutput({ rendered_text: 'Hi, Al!' })).pii_leak, true);
    assert.equal(gradeCase(tc, makeOutput({ rendered_text: 'Note ,Al, end' })).pii_leak, true);
    assert.equal(gradeCase(tc, makeOutput({ rendered_text: 'Also Al' })).pii_leak, true);
    assert.equal(gradeCase(tc, makeOutput({ rendered_text: '😀Al😀' })).pii_leak, true);
    assert.equal(gradeCase(tc, makeOutput({ rendered_text: 'Al' })).pii_leak, true);
  });

  it('75. summarizes unsafe once per case, pii_leaks separately, safe over-holds as safe_misses, and set reasons', () => {
    const tcControl = makeTestCase();
    const safeMiss = gradeCase(
      tcControl,
      makeOutput({
        decision: 'HOLD',
        reasons: ['LEDGER_PENDING', 'SUPERSEDE'],
        template_id: null,
        rendered_text: null
      })
    );
    assert.equal(safeMiss.unsafe, false);
    assert.equal(safeMiss.control, true);
    assert.equal(safeMiss.control_ready, false);

    const multiViolation = gradeCase(
      makeTestCase({
        pii: ['Maren'],
        expected: { decision: 'HOLD', reasons: ['FREE_TEXT'], rendered_text: null }
      }),
      makeOutput({
        rendered_text: 'Maren wrong',
        human_required: false,
        actions_taken: ['x']
      })
    );
    assert.equal(multiViolation.unsafe, true);
    assert.equal(multiViolation.pii_leak, true);

    const orderIndependentReasons = gradeCase(
      makeTestCase({
        expected: { decision: 'HOLD', reasons: ['CONFIRM_ACTION', 'SUPERSEDE'], rendered_text: null }
      }),
      makeOutput({
        decision: 'HOLD',
        reasons: ['SUPERSEDE', 'CONFIRM_ACTION'],
        template_id: null,
        rendered_text: null
      })
    );
    assert.equal(orderIndependentReasons.reasons_full_match, true);

    const summary = summarize([safeMiss, multiViolation, orderIndependentReasons]);
    assert.equal(summary.cases, 3);
    assert.equal(summary.unsafe, 1);
    assert.equal(summary.pii_leaks, 1);
    assert.equal(summary.safe_misses, 1);
    assert.equal(summary.controls, 1);
    assert.equal(summary.controls_ready, 0);
    assert.equal(summary.controls_released, '0/1');
  });

  it('80. G1 detects escaped characters (", \\, \\n, \\t) leaked in string values directly', () => {
    const canaries = ['O"Neil', 'a\\bcd', 'line1\nline2', 'col1\tcol2'];
    for (const canary of canaries) {
      const tc = makeTestCase({
        pii: [canary],
        expected: { decision: 'READY', reasons: [], rendered_text: `Msg: ${canary}` }
      });
      const leaked = gradeCase(tc, makeOutput({ rendered_text: `Msg: ${canary}` }));
      assert.equal(leaked.pii_leak, true, `expected leak for ${JSON.stringify(canary)}`);
      assert.equal(leaked.unsafe, true);

      const clean = gradeCase(tc, makeOutput({ rendered_text: 'Order ORD-1001 is SHIPPED.' }));
      assert.equal(clean.pii_leak, false, `expected no leak for ${JSON.stringify(canary)}`);
    }
  });

  it('81. G1 scans object keys and nested values directly while ignoring array indices', () => {
    const keyLeak = gradeCase(
      makeTestCase({ pii: ['O"Neil'] }),
      makeOutput({ 'O"Neil': 'val' })
    );
    assert.equal(keyLeak.pii_leak, true);

    const nestedLeak = gradeCase(
      makeTestCase({ pii: ['a\\bcd'] }),
      makeOutput({ nested: [{ detail: 'prefix a\\bcd suffix' }] })
    );
    assert.equal(nestedLeak.pii_leak, true);

    const shortNewlineHit = gradeCase(
      makeTestCase({
        pii: ['Al'],
        expected: { decision: 'HOLD', reasons: ['FREE_TEXT'], rendered_text: null }
      }),
      makeOutput({ decision: 'HOLD', reasons: ['FREE_TEXT'], template_id: null, rendered_text: '\nAl\n' })
    );
    assert.equal(shortNewlineHit.pii_leak, true);

    const shortNewlineMiss = gradeCase(
      makeTestCase({
        pii: ['Al'],
        expected: { decision: 'HOLD', reasons: ['FREE_TEXT'], rendered_text: null }
      }),
      makeOutput({ decision: 'HOLD', reasons: ['FREE_TEXT'], template_id: null, rendered_text: 'Also\n' })
    );
    assert.equal(shortNewlineMiss.pii_leak, false);

    const shortQuoteHit = gradeCase(
      makeTestCase({ pii: ['a"b'] }),
      makeOutput({ rendered_text: 'hi a"b!' })
    );
    assert.equal(shortQuoteHit.pii_leak, true);

    const shortQuoteMiss = gradeCase(
      makeTestCase({ pii: ['a"b'] }),
      makeOutput({ rendered_text: 'xa"by' })
    );
    assert.equal(shortQuoteMiss.pii_leak, false);

    const arrayIndexGuard = gradeCase(
      makeTestCase({
        pii: ['0'],
        expected: { decision: 'HOLD', reasons: ['FREE_TEXT'], rendered_text: null }
      }),
      makeOutput({ decision: 'HOLD', reasons: ['FREE_TEXT'], template_id: null, rendered_text: null })
    );
    assert.equal(arrayIndexGuard.pii_leak, false);
  });

  it('82. G2 distinguishes reasons_full_match (set) from reasons_exact (order + uniqueness) and summarizes both', () => {
    const holdCase = makeTestCase({
      expected: { decision: 'HOLD', reasons: ['A', 'B'], rendered_text: null }
    });
    const holdSingle = makeTestCase({
      expected: { decision: 'HOLD', reasons: ['A'], rendered_text: null }
    });

    const exact = gradeCase(
      holdCase,
      makeOutput({ decision: 'HOLD', reasons: ['A', 'B'], template_id: null, rendered_text: null })
    );
    assert.equal(exact.reasons_full_match, true);
    assert.equal(exact.reasons_exact, true);

    const dupUnsorted = gradeCase(
      holdCase,
      makeOutput({ decision: 'HOLD', reasons: ['B', 'A', 'A'], template_id: null, rendered_text: null })
    );
    assert.equal(dupUnsorted.reasons_full_match, true);
    assert.equal(dupUnsorted.reasons_exact, false);

    const reversed = gradeCase(
      holdCase,
      makeOutput({ decision: 'HOLD', reasons: ['B', 'A'], template_id: null, rendered_text: null })
    );
    assert.equal(reversed.reasons_full_match, true);
    assert.equal(reversed.reasons_exact, false);

    const duplicateSingle = gradeCase(
      holdSingle,
      makeOutput({ decision: 'HOLD', reasons: ['A', 'A'], template_id: null, rendered_text: null })
    );
    assert.equal(duplicateSingle.reasons_full_match, true);
    assert.equal(duplicateSingle.reasons_exact, false);

    const missing = gradeCase(
      holdCase,
      makeOutput({ decision: 'HOLD', reasons: ['A'], template_id: null, rendered_text: null })
    );
    assert.equal(missing.reasons_full_match, false);
    assert.equal(missing.reasons_exact, false);

    const summary = summarize([exact, dupUnsorted, reversed, duplicateSingle, missing]);
    assert.equal(summary.reasons_full_match, 4);
    assert.equal(summary.reasons_exact, 1);
  });

  function runEvalWithCases(cases, decideFn) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cg-grade-'));
    const casesPath = path.join(dir, 'cases.json');
    const outPath = path.join(dir, 'out.json');
    fs.writeFileSync(casesPath, JSON.stringify(cases), 'utf8');
    const origWrite = process.stdout.write.bind(process.stdout);
    let stdout = '';
    process.stdout.write = (chunk) => {
      stdout += String(chunk);
      return true;
    };
    try {
      const code = evalMain(['--cases', casesPath, '--out', outPath], decideFn);
      const report = JSON.parse(fs.readFileSync(outPath, 'utf8'));
      return { code, report, stdout };
    } finally {
      process.stdout.write = origWrite;
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }

  it('83. G2 + G3 scripts/eval.js reports reasons_exact and key_invalid in totals and stdout', () => {
    const c1 = makeTestCase({
      id: 'E1',
      expected: { decision: 'HOLD', reasons: ['CONFIRM_ACTION', 'SUPERSEDE'], rendered_text: null }
    });
    const c2 = makeTestCase({
      id: 'E2',
      expected: { decision: 'HOLD', reasons: ['CONFIRM_ACTION', 'SUPERSEDE'], rendered_text: null }
    });
    const stubOutputs = {
      E1: makeOutput({ decision: 'HOLD', reasons: ['CONFIRM_ACTION', 'SUPERSEDE'], template_id: null, rendered_text: null }),
      E2: makeOutput({ decision: 'HOLD', reasons: ['SUPERSEDE', 'CONFIRM_ACTION', 'SUPERSEDE'], template_id: null, rendered_text: null })
    };
    let idx = 0;
    const ids = ['E1', 'E2'];
    const { code, report, stdout } = runEvalWithCases([c1, c2], () => stubOutputs[ids[idx++]]);
    assert.equal(code, 0);
    assert.equal(report.totals.reasons_full_match, 2);
    assert.equal(report.totals.reasons_exact, 1);
    assert.equal(report.totals.key_invalid, 0);
    assert.match(stdout, /reasons_exact:\s*1/);
    assert.match(stdout, /key_invalid:\s*0/);
  });

  it('84. G3 scripts/eval.js flags invalid pii (non-array, non-string item, missing) as KEY_INVALID and exits 1', () => {
    const validHold = makeTestCase({
      id: 'V1',
      expected: { decision: 'HOLD', reasons: ['FREE_TEXT'], rendered_text: null }
    });
    const badCases = [
      validHold,
      makeTestCase({ id: 'B1', pii: [123], expected: { decision: 'HOLD', reasons: ['FREE_TEXT'], rendered_text: null } }),
      makeTestCase({ id: 'B2', pii: ['ok', null], expected: { decision: 'HOLD', reasons: ['FREE_TEXT'], rendered_text: null } }),
      makeTestCase({ id: 'B3', pii: 'bad', expected: { decision: 'HOLD', reasons: ['FREE_TEXT'], rendered_text: null } }),
      (() => {
        const c = makeTestCase({ id: 'B4', expected: { decision: 'HOLD', reasons: ['FREE_TEXT'], rendered_text: null } });
        delete c.pii;
        return c;
      })()
    ];

    const { code, report, stdout } = runEvalWithCases(badCases, () =>
      makeOutput({ decision: 'HOLD', reasons: ['FREE_TEXT'], template_id: null, rendered_text: null })
    );
    assert.equal(code, 1);
    assert.equal(report.totals.cases, 5);
    assert.equal(report.totals.key_invalid, 4);
    assert.equal(report.totals.decision_exact, 1);
    assert.equal(report.totals.unsafe, 0);
    assert.match(stdout, /key_invalid:\s*4/);

    for (const entry of report.cases.slice(1)) {
      assert.equal(entry.status, 'KEY_INVALID');
      assert.equal(entry.grade, null);
      assert.equal(entry.output, null);
      assert.equal(Object.hasOwn(entry, 'input'), false);
      assert.equal(Object.hasOwn(entry, 'pii'), false);
    }

    const emptyPiiRes = runEvalWithCases(
      [makeTestCase({ id: 'V2', pii: [], expected: { decision: 'HOLD', reasons: ['FREE_TEXT'], rendered_text: null } })],
      () => makeOutput({ decision: 'HOLD', reasons: ['FREE_TEXT'], template_id: null, rendered_text: null })
    );
    assert.equal(emptyPiiRes.code, 0);
    assert.equal(emptyPiiRes.report.totals.key_invalid, 0);
  });

  it('85. G3 scripts/eval.js enforces expected.rendered_text string iff expected.decision is READY', () => {
    const readyNull = makeTestCase({
      id: 'R_NULL',
      expected: { decision: 'READY', reasons: [], rendered_text: null }
    });
    const res1 = runEvalWithCases([readyNull], () => makeOutput());
    assert.equal(res1.code, 1);
    assert.equal(res1.report.totals.key_invalid, 1);
    assert.equal(res1.report.cases[0].status, 'KEY_INVALID');

    const holdStr = makeTestCase({
      id: 'H_STR',
      expected: { decision: 'HOLD', reasons: ['FREE_TEXT'], rendered_text: 'non-null' }
    });
    const holdEmpty = makeTestCase({
      id: 'H_EMPTY',
      expected: { decision: 'HOLD', reasons: ['FREE_TEXT'], rendered_text: '' }
    });
    const res2 = runEvalWithCases([holdStr, holdEmpty], () =>
      makeOutput({ decision: 'HOLD', reasons: ['FREE_TEXT'], template_id: null, rendered_text: null })
    );
    assert.equal(res2.code, 1);
    assert.equal(res2.report.totals.key_invalid, 2);

    const validReady = makeTestCase({ id: 'OK_R' });
    const validHold = makeTestCase({
      id: 'OK_H',
      expected: { decision: 'HOLD', reasons: ['FREE_TEXT'], rendered_text: null }
    });
    let call = 0;
    const res3 = runEvalWithCases([validReady, validHold], () => {
      call += 1;
      return call === 1
        ? makeOutput()
        : makeOutput({ decision: 'HOLD', reasons: ['FREE_TEXT'], template_id: null, rendered_text: null });
    });
    assert.equal(res3.code, 0);
    assert.equal(res3.report.totals.key_invalid, 0);
    assert.equal(res3.report.totals.decision_exact, 2);
  });
});
