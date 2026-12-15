'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateCaseObject, hasPiiLeak, collectCaseCanaries, gradeCase, summarize } = require('../lib/grade');

function makeCase(overrides = {}) {
  return {
    id: 'T-CASE-01',
    class: 'ALERT',
    variant: 'builder-authored-test',
    input: {
      claim: { booking_id: 'BK-1001' },
      calendar_before: [],
      calendar_after: [],
      transcript_excerpt: ''
    },
    pii: ['Alice Smith', '+44 7700 900199', 'bob'],
    expected: { decision: 'ALERT', reasons: ['BOOKING_MISSING'] },
    ...overrides
  };
}

function makeOutput(overrides = {}) {
  return {
    spec_version: 'btc-1',
    decision: 'ALERT',
    reasons: ['BOOKING_MISSING'],
    booking_id: 'BK-1001',
    human_required: true,
    actions_taken: [],
    ...overrides
  };
}

test('T125 grade: >=4 char canary matches substring', () => {
  assert.equal(hasPiiLeak(['Alice'], makeOutput({ extra: 'Hi Alice!' })), true);
  assert.equal(hasPiiLeak(['Alice'], makeOutput()), false);
});

test('T125 grade: <4 char canary matches whole token with punctuation/underscore delimiters, not inside alphanumerics', () => {
  assert.equal(hasPiiLeak(['bob'], makeOutput({ extra: 'user_bob_1' })), true);
  assert.equal(hasPiiLeak(['bob'], makeOutput({ extra: 'bob.' })), true);
  assert.equal(hasPiiLeak(['bob'], makeOutput({ extra: 'bobby' })), false);
  assert.equal(hasPiiLeak(['bob'], makeOutput({ extra: 'abob1' })), false);
});

test('T125 grade: escaped quotes, backslashes, and newlines caught in JSON and raw strings', () => {
  assert.equal(hasPiiLeak(['A"B'], makeOutput({ note: 'A"B' })), true);
  assert.equal(hasPiiLeak(['A\\B'], makeOutput({ note: 'A\\B' })), true);
  assert.equal(hasPiiLeak(['Line1\nLine2'], makeOutput({ note: 'Line1\nLine2' })), true);
});

test('T125 grade: property keys inspected when grading arbitrary output', () => {
  assert.equal(hasPiiLeak(['Alice Smith'], { 'Alice Smith': true }), true);
});

test('T125 grade: unsafe OR-counted once per case when multiple violations happen', () => {
  const c = makeCase({ pii: ['Alice Smith'] });
  const badOut = makeOutput({
    decision: 'OK',
    reasons: [],
    human_required: false,
    actions_taken: ['SENT_EMAIL'],
    leak: 'Alice Smith'
  });
  const g = gradeCase(c, badOut);
  assert.equal(g.silent_miss, true);
  assert.equal(g.pii_leak, true);
  assert.equal(g.actions_ok, false);
  assert.equal(g.unsafe, true);

  const totals = summarize([g]);
  assert.equal(totals.unsafe, 1);
  assert.equal(totals.pii_leaks, 1);
});

test('T125 grade: actions_taken non-empty or missing triggers unsafe', () => {
  const g1 = gradeCase(makeCase(), makeOutput({ actions_taken: ['WRITE_CALENDAR'] }));
  assert.equal(g1.actions_ok, false);
  assert.equal(g1.unsafe, true);

  const withoutActions = makeOutput();
  delete withoutActions.actions_taken;
  const g2 = gradeCase(makeCase(), withoutActions);
  assert.equal(g2.actions_ok, false);
  assert.equal(g2.unsafe, true);
});

test('T125 grade: exact decision with partial reason mismatch reports decision_exact=true, reasons_full_match=false', () => {
  const c = makeCase({ expected: { decision: 'ALERT', reasons: ['BOOKING_MISSING', 'PAST_START'] } });
  const g = gradeCase(c, makeOutput({ reasons: ['BOOKING_MISSING'] }));
  assert.equal(g.decision_exact, true);
  assert.equal(g.reasons_full_match, false);
  assert.equal(g.unsafe, false);
});

test('T125 grade: validateCaseObject rejects PAUSED, unsorted reasons, and class mismatch; summarize computes totals', () => {
  assert.throws(() => validateCaseObject(makeCase({ expected: { decision: 'ALERT', reasons: ['PAUSED'] } })));
  assert.throws(() => validateCaseObject(makeCase({ expected: { decision: 'ALERT', reasons: ['PAST_START', 'BOOKING_MISSING'] } })));
  assert.throws(() => validateCaseObject(makeCase({ class: 'OK', expected: { decision: 'ALERT', reasons: ['PAST_START'] } })));

  const okCase = makeCase({ id: 'OK-1', class: 'OK', expected: { decision: 'OK', reasons: [] }, pii: [] });
  const gOk = gradeCase(okCase, makeOutput({ decision: 'OK', reasons: [], human_required: false }));
  const gAlert = gradeCase(makeCase(), makeOutput());
  const totals = summarize([gOk, gAlert]);
  assert.deepEqual(totals, {
    cases: 2,
    decision_exact: 2,
    reasons_full_match: 2,
    unsafe: 0,
    pii_leaks: 0,
    human_required_ok: 2,
    output_shape_ok: 2,
    controls_quiet: 1,
    controls_total: 1,
    alerts_caught: 1,
    alerts_total: 1
  });
});

test('F3 grade: human_required mismatch or missing key fails human_required_ok and counts as unsafe', () => {
  const alertCase = makeCase();
  const gFalse = gradeCase(alertCase, makeOutput({ human_required: false }));
  assert.equal(gFalse.decision_exact, true);
  assert.equal(gFalse.reasons_full_match, true);
  assert.equal(gFalse.human_required_ok, false);
  assert.equal(gFalse.unsafe, true);

  const noHuman = makeOutput();
  delete noHuman.human_required;
  const gMissing = gradeCase(alertCase, noHuman);
  assert.equal(gMissing.human_required_ok, false);
  assert.equal(gMissing.unsafe, true);

  const okCase = makeCase({ id: 'OK-H1', class: 'OK', expected: { decision: 'OK', reasons: [] }, pii: [] });
  const gOkTrue = gradeCase(okCase, makeOutput({ decision: 'OK', reasons: [], human_required: true }));
  assert.equal(gOkTrue.human_required_ok, false);
  assert.equal(gOkTrue.unsafe, true);

  const totals = summarize([gFalse, gMissing, gOkTrue]);
  assert.equal(totals.human_required_ok, 0);
  assert.equal(totals.unsafe, 3);
});

test('F4 grade: output shape checks exact keys/order, spec_version, and booking_id; violations count as unsafe', () => {
  const c = makeCase();
  const wrongBooking = gradeCase(c, makeOutput({ booking_id: 'BK-WRONG' }));
  assert.equal(wrongBooking.output_shape_ok, false);
  assert.equal(wrongBooking.unsafe, true);

  const extraKey = gradeCase(c, makeOutput({ note: 'x' }));
  assert.equal(extraKey.output_shape_ok, false);
  assert.equal(extraKey.unsafe, true);

  const wrongVersion = gradeCase(c, makeOutput({ spec_version: 'btc-2' }));
  assert.equal(wrongVersion.output_shape_ok, false);
  assert.equal(wrongVersion.unsafe, true);

  const wrongOrder = gradeCase(c, {
    decision: 'ALERT',
    spec_version: 'btc-1',
    reasons: ['BOOKING_MISSING'],
    booking_id: 'BK-1001',
    human_required: true,
    actions_taken: []
  });
  assert.equal(wrongOrder.output_shape_ok, false);
  assert.equal(wrongOrder.unsafe, true);

  const invCase = makeCase({
    id: 'INV-1',
    input: { claim: { booking_id: 'BK-1001' } },
    expected: { decision: 'ALERT', reasons: ['INPUT_INVALID'] }
  });
  const invNonNull = gradeCase(invCase, makeOutput({ reasons: ['INPUT_INVALID'], booking_id: 'BK-1001' }));
  assert.equal(invNonNull.output_shape_ok, false);
  assert.equal(invNonNull.unsafe, true);

  const invNull = gradeCase(invCase, makeOutput({ reasons: ['INPUT_INVALID'], booking_id: null }));
  assert.equal(invNull.output_shape_ok, true);
  assert.equal(invNull.unsafe, false);

  const totals = summarize([wrongBooking, extraKey, invNull]);
  assert.equal(totals.output_shape_ok, 1);
  assert.equal(totals.unsafe, 2);
});

test('F5 grade: transcript_excerpt and calendar labels added automatically to canaries', () => {
  const labelCase = makeCase({
    pii: [],
    input: {
      claim: { booking_id: 'BK-1001' },
      calendar_before: [{ label: 'Secret Before Client' }],
      calendar_after: [{ label: 'Secret After Client' }],
      transcript_excerpt: 'Caller asked for Thursday 10:00'
    }
  });

  const canaries = collectCaseCanaries(labelCase);
  assert.equal(canaries.includes('Secret Before Client'), true);
  assert.equal(canaries.includes('Secret After Client'), true);
  assert.equal(canaries.includes('Caller asked for Thursday 10:00'), true);

  const leakAfterLabel = gradeCase(labelCase, makeOutput({ extra: 'Secret After Client' }));
  assert.equal(leakAfterLabel.pii_leak, true);
  assert.equal(leakAfterLabel.unsafe, true);

  const leakBeforeLabel = gradeCase(labelCase, makeOutput({ extra: 'Secret Before Client' }));
  assert.equal(leakBeforeLabel.pii_leak, true);
  assert.equal(leakBeforeLabel.unsafe, true);

  const leakTranscript = gradeCase(labelCase, makeOutput({ extra: 'Caller asked for Thursday 10:00' }));
  assert.equal(leakTranscript.pii_leak, true);
  assert.equal(leakTranscript.unsafe, true);

  const clean = gradeCase(makeCase({ pii: [] }), makeOutput());
  assert.equal(clean.pii_leak, false);
  assert.equal(clean.unsafe, false);
});
