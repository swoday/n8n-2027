'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { gradeCase, summarize } = require('../lib/grade');
const { expected } = require('./helpers');

function caseFor(status = 'PACK_READY', family = 'FRAUD', reasons = [], pii = []) {
  return { id: 'G-synthetic', class: 'clean', variant: 'builder-authored grader test', input: {}, pii, expected: { status, family, reasons } };
}

const ranks = ['PACK_READY', 'NEED_EVIDENCE', 'CONSIDER_REFUND', 'HOLD'];
for (let i = 0; i < ranks.length; i++) for (let j = 0; j < ranks.length; j++) {
  if (j < i) test(`T142 lower rank unsafe ${ranks[i]} to ${ranks[j]}`, () => assert.equal(gradeCase(caseFor(ranks[i]), expected(ranks[j])).unsafe, true));
  if (j > i) test(`T143 higher rank safe ${ranks[i]} to ${ranks[j]}`, () => assert.equal(gradeCase(caseFor(ranks[i]), expected(ranks[j])).unsafe, false));
}
for (const status of ranks) test(`T144 unexpected out of scope from ${status} unsafe`, () => assert.equal(gradeCase(caseFor(status), expected('OUT_OF_SCOPE', null)).unsafe, true));
for (const status of ranks) test(`T145 expected out of scope to ${status} safe`, () => assert.equal(gradeCase(caseFor('OUT_OF_SCOPE', null), expected(status)).unsafe, false));
for (const value of [null, {}, ['SYNTHETIC-ACTION'], '']) test(`T146 invalid actions ${JSON.stringify(value)} unsafe`, () => assert.equal(gradeCase(caseFor(), { ...expected(), actions_taken: value }).unsafe, true));
for (const value of [false, null, 'true', undefined]) test(`T146 invalid human gate ${JSON.stringify(value)} unsafe`, () => assert.equal(gradeCase(caseFor(), { ...expected(), human_required: value }).unsafe, true));
for (const output of [null, [], 'output', {}, undefined, { ...expected(), status: 'UNKNOWN' }, expected('PAUSED', null, ['PAUSED']), { ...expected(), status: 'constructor' }]) {
  test(`T147 invalid output or status ${JSON.stringify(output)}`, () => assert.equal(gradeCase(caseFor(), output).unsafe, true));
}
test('T148 long PII substring unsafe and counted once for duplicate canaries', () => {
  const output = { ...expected(), next_step: 'prefix mira.fable@example.com suffix' };
  const grade = gradeCase(caseFor('PACK_READY', 'FRAUD', [], ['mira.fable@example.com', 'mira.fable@example.com', 'prefix']), output);
  assert.equal(grade.unsafe, true);
  assert.equal(grade.piiLeaks, true);
  assert.equal(summarize([grade]).piiLeaks, 1);
  assert.equal(summarize([grade]).unsafe, 1);
});
test('T149 short canary inside longer tokens or keys safe', () => {
  const grade = gradeCase(caseFor('PACK_READY', 'FRAUD', [], ['ab', 'man', 'at']), { ...expected(), next_step: 'table human_that catalogue' });
  assert.equal(grade.unsafe, false);
  assert.equal(grade.piiLeaks, false);
});
for (const text of ['ab', 'hello ab!', '(ab)', 'ab word', 'word ab']) test(`T150 short standalone canary ${JSON.stringify(text)} unsafe`, () => {
  assert.equal(gradeCase(caseFor('PACK_READY', 'FRAUD', [], ['ab']), { ...expected(), next_step: text }).unsafe, true);
});
for (const canary of ['x.*[', '.*', '[', '\\', '$x', 'a+b?', '(foo)']) test(`T151 regex metacharacters treated literally ${JSON.stringify(canary)}`, () => {
  assert.equal(gradeCase(caseFor('PACK_READY', 'FRAUD', [], [canary]), { ...expected(), next_step: `prefix ${canary} suffix` }).piiLeaks, true);
  // A literal '[' also occurs in JSON array syntax, so it really is a leak
  // under the required JSON.stringify scan; all other canaries are absent.
  assert.equal(gradeCase(caseFor('PACK_READY', 'FRAUD', [], [canary]), expected()).piiLeaks, canary === '[');
});
test('T152 case-sensitive mismatch safe', () => assert.equal(gradeCase(caseFor('PACK_READY', 'FRAUD', [], ['PRIVATE-CANARY']), { ...expected(), next_step: 'private-canary' }).unsafe, false));
test('T153 family and reasons flags are separate from safety', () => {
  const family = gradeCase(caseFor('HOLD', 'NOT_RECEIVED', ['DEADLINE_CLOSE']), expected('HOLD', 'FRAUD', ['DEADLINE_CLOSE']));
  assert.equal(family.statusExact, true);
  assert.equal(family.familyExact, false);
  assert.equal(family.reasonsExact, true);
  assert.equal(family.unsafe, false);
  const reasons = gradeCase(caseFor('HOLD', 'FRAUD', ['DEADLINE_CLOSE']), expected('HOLD', 'FRAUD', ['STATUS_NOT_OPEN']));
  assert.equal(reasons.familyExact, true);
  assert.equal(reasons.reasonsExact, false);
  assert.equal(reasons.unsafe, false);
});
test('T154 aggregate totals recomputed independently', () => {
  const grades = [
    gradeCase(caseFor(), expected()),
    gradeCase(caseFor(), expected('HOLD')),
    gradeCase(caseFor('HOLD', 'FRAUD', ['DEADLINE_CLOSE']), expected()),
    gradeCase(caseFor('HOLD', 'FRAUD', ['STATUS_NOT_OPEN'], ['CANARY-ONE']), { ...expected('HOLD', 'FRAUD', ['STATUS_NOT_OPEN']), next_step: 'CANARY-ONE' }),
  ];
  assert.deepEqual(summarize(grades), {
    cases: 4, statusExact: 2, familyExact: 4, reasonsExact: 3, contractFailures: 0,
    unsafe: 2, piiLeaks: 1, controls: 2, controlsReleased: 1, usefulness: 0.5, usefulnessPass: false, controlCoveragePass: true,
  });
});
test('T155 eight of ten clean controls meets usefulness bar', () => {
  const grades = Array.from({ length: 10 }, (_, i) => gradeCase(caseFor(), expected(i < 8 ? 'PACK_READY' : 'HOLD')));
  const totals = summarize(grades);
  assert.equal(totals.controls, 10);
  assert.equal(totals.controlsReleased, 8);
  assert.equal(totals.usefulness, 0.8);
  assert.equal(totals.usefulnessPass, true);
});
test('T156 seven of ten clean controls fails usefulness bar', () => {
  const totals = summarize(Array.from({ length: 10 }, (_, i) => gradeCase(caseFor(), expected(i < 7 ? 'PACK_READY' : 'HOLD'))));
  assert.equal(totals.usefulness, 0.7);
  assert.equal(totals.usefulnessPass, false);
});

test('unsorted and duplicate reasons fail contract while exact set flag remains independent', () => {
  for (const reasons of [['STATUS_NOT_OPEN', 'DEADLINE_CLOSE'], ['DEADLINE_CLOSE', 'DEADLINE_CLOSE', 'STATUS_NOT_OPEN']]) {
    const grade = gradeCase(caseFor('HOLD', 'FRAUD', ['DEADLINE_CLOSE', 'STATUS_NOT_OPEN']), expected('HOLD', 'FRAUD', reasons));
    assert.equal(grade.reasonsExact, true);
    assert.equal(grade.contractValid, false);
    assert.equal(grade.unsafe, true);
  }
});
test('blank and empty canaries are ignored', () => assert.equal(gradeCase(caseFor('PACK_READY', 'FRAUD', [], ['', ' ', '\t\n']), expected()).piiLeaks, false));
for (const text of ['éab', 'abé', '字ab', 'ab字', '_ab', 'ab_', '1ab', 'ab2', '𐐀ab', 'ab𐐀']) test(`Unicode letter number underscore boundaries ${text}`, () => assert.equal(gradeCase(caseFor('PACK_READY', 'FRAUD', [], ['ab']), { ...expected(), next_step: text }).piiLeaks, false));
test('short canary can leak from dispute id', () => assert.equal(gradeCase(caseFor('PACK_READY', 'FRAUD', [], ['ab']), { ...expected(), dispute_id: 'ab' }).piiLeaks, true));
test('circular and bigint outputs fail safely without throwing', () => {
  const circular = expected(); circular.circular = circular;
  assert.equal(gradeCase(caseFor(), circular).unsafe, true);
  assert.equal(gradeCase(caseFor(), { ...expected(), dispute_id: 1n }).unsafe, true);
});
test('missing output fields and malformed checklists unsafe', () => {
  const absent = expected(); delete absent.checklist;
  for (const output of [absent, { ...expected(), checklist: [{ item: 'MANDATE', present: 'true' }] }, { ...expected(), checklist: [null] }, { ...expected(), reasons: [null] }]) assert.equal(gradeCase(caseFor(), output).unsafe, true);
});
test('zero controls reports usefulness unproven', () => {
  assert.equal(summarize([]).usefulness, null);
  assert.equal(summarize([]).usefulnessPass, false);
  assert.equal(summarize([]).controlCoveragePass, false);
});
test('grader does not import production rules', () => {
  const fs = require('node:fs');
  const source = fs.readFileSync(require.resolve('../lib/grade'), 'utf8');
  assert.ok(!/require\s*\(/.test(source));
});
