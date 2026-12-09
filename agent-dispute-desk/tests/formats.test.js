'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { isPlainObject, toMinor, isoMs, currency, token, reasonCode } = require('../lib/formats');
const { resolveFamily, REASONS, CHECKLISTS } = require('../lib/family');
const { readSettings, isPaused } = require('../lib/config');
const { run, base, RUN } = require('./helpers');
const { decide } = require('../lib/desk');

test('T95 money pads fractional digit without floats', () => assert.equal(toMinor('007.5'), 750));
for (const [id, value] of [[96, '1.234'], [97, '-1'], [98, '1e3'], [99, ' 5'], [100, '']]) {
  test(`T${id} invalid decimal ${JSON.stringify(value)}`, () => {
    assert.equal(toMinor(value), null);
    for (const field of ['amount', 'total']) {
      const output = run(input => { (field === 'amount' ? input.dispute : input.order)[field] = value; });
      assert.equal(output.status, 'HOLD');
      assert.deepEqual(output.reasons, ['MALFORMED']);
    }
  });
}
for (const value of ['0', '0.00']) test(`T101 zero ${value} valid`, () => assert.equal(toMinor(value), 0));
test('T102 nine digits plus decimals exact and bounded', () => assert.equal(toMinor('999999999.99'), 99999999999));
test('T103 ten digits rejected', () => assert.equal(toMinor('1000000000'), null));
test('T104 numeric amount rejected before normalization', () => assert.deepEqual(run(input => { input.dispute.amount = 100; }).reasons, ['MALFORMED']));
test('T105 missing amount rejected', () => assert.deepEqual(run(input => { delete input.dispute.amount; }).reasons, ['MALFORMED']));
test('T106 impossible calendar date rejected', () => assert.equal(isoMs('2026-02-30T12:00:00Z'), null));
test('T107 missing zone rejected', () => assert.equal(isoMs('2026-12-01T12:00:00'), null));
test('T108 positive and negative offsets compare equal instants', () => {
  const z = isoMs('2026-12-01T12:00:00Z');
  assert.equal(isoMs('2026-12-01T13:30:00+01:30'), z);
  assert.equal(isoMs('2026-12-01T06:45:00-05:15'), z);
  assert.equal(run(input => { input.records.confirmation.sent_at = '2026-12-01T06:45:00-05:15'; }).status, 'PACK_READY');
  assert.notEqual(isoMs('2026-12-01T00:00:00+23:59'), null);
});
test('T109 valid leap date accepted', () => assert.notEqual(isoMs('2024-02-29T12:00Z'), null));
test('T110 invalid leap date rejected', () => {
  assert.equal(isoMs('2026-02-29T12:00Z'), null);
  assert.equal(isoMs('1900-02-29T12:00Z'), null);
  assert.notEqual(isoMs('2000-02-29T12:00Z'), null);
});
for (const value of ['2026-12-01T24:00Z', '2026-12-01T12:60Z', '2026-12-01T12:00:60Z', '2026-12-01T12:00+24:00', '2026-12-01T12:00-00:60', '2026-00-01T12:00Z', '2026-13-01T12:00Z', '2026-12-00T12:00Z', '2026-11-31T12:00Z']) {
  test(`T111 invalid ISO component ${value}`, () => assert.equal(isoMs(value), null));
}
test('T112 missing merchant and missing settings use defaults', () => {
  assert.deepEqual(readSettings(undefined), { settings: { min_hours_to_deadline: 48, max_pack_amount: '500.00' }, valid: true });
  assert.deepEqual(readSettings({}), readSettings(undefined));
  assert.equal(run().status, 'PACK_READY');
});
for (const value of [null, [], 'settings']) test(`T113 settings wrong type ${JSON.stringify(value)}`, () => {
  assert.deepEqual(run(input => { input.merchant = { settings: value }; }).reasons, ['CONFIG_INVALID']);
});
for (const value of [-1, 0.5, '48', NaN, Infinity, true]) test(`T114 min hours invalid ${String(value)}`, () => {
  assert.deepEqual(run(input => { input.merchant = { settings: { min_hours_to_deadline: value } }; }).reasons, ['CONFIG_INVALID']);
});
for (const value of [500, ' 500', '-1', '1.234', '1e3', '500\n']) test(`T115 pack maximum invalid ${JSON.stringify(value)}`, () => {
  assert.deepEqual(run(input => { input.merchant = { settings: { max_pack_amount: value } }; }).reasons, ['CONFIG_INVALID']);
});
for (const key of ['min_hours_to_deadline', 'max_pack_amount']) test(`T116 null setting ${key}`, () => {
  assert.deepEqual(run(input => { input.merchant = { settings: { [key]: null } }; }).reasons, ['CONFIG_INVALID']);
});
for (const [id, value] of [[130, undefined], [131, ''], [132, 'False'], [133, '0'], [134, ' false'], [135, 'true']]) {
  test(`T${id} paused env ${JSON.stringify(value)}`, () => {
    const env = value === undefined ? {} : { AGENT_DISPUTE_DESK_PAUSED: value };
    assert.equal(isPaused(env), true);
    const output = decide(base(), env);
    assert.equal(output.status, 'PAUSED');
    assert.equal(output.family, null);
    assert.deepEqual(output.checklist, []);
    assert.deepEqual(output.reasons, ['PAUSED']);
  });
}
test('T136 only exact false releases kill switch', () => {
  assert.equal(isPaused(RUN), false);
  assert.equal(decide(base(), RUN).status, 'PACK_READY');
});
test('T165 terminal newline decimal rejected', () => {
  assert.equal(toMinor('5\n'), null);
  assert.deepEqual(run(input => { input.order.total = '5\n'; }).reasons, ['MALFORMED']);
});
test('T166 terminal newline ISO rejected', () => {
  assert.equal(isoMs('2026-12-01T12:00Z\n'), null);
  assert.deepEqual(run(input => { input.as_of = '2026-12-08T12:00Z\n'; }).reasons, ['MALFORMED']);
});

test('formats reject coercible objects without invoking user conversion', () => {
  const value = { toString() { throw new Error('must not coerce'); } };
  assert.equal(toMinor(value), null);
  assert.equal(isoMs(value), null);
  assert.equal(currency(value), null);
  assert.equal(token(value), '');
  assert.equal(reasonCode(value), null);
});
test('only ordinary and null-prototype objects are records', () => {
  assert.equal(isPlainObject({}), true);
  assert.equal(isPlainObject(Object.create(null)), true);
  for (const value of [null, [], new Date(), /x/, 2, 'x', Object.create({ signature_verified: true })]) assert.equal(isPlainObject(value), false);
});
test('currency ASCII validation follows trim and uppercase only', () => {
  assert.equal(currency(' usd '), 'USD');
  assert.equal(currency('ＵＳＤ'), null);
  assert.equal(currency('U\u200bSD'), null);
});
test('tokens retain punctuation and internal zero width', () => {
  assert.equal(token(' ＶＩＳＡ '), 'visa');
  assert.equal(token('vi\u200bsa'), 'vi\u200bsa');
  assert.equal(token('not-received'), 'not-received');
});
test('reason codes validate type and preserve punctuation', () => {
  assert.equal(reasonCode(10.4), '10.4');
  assert.equal(reasonCode(' １３.１ '), '13.1');
  for (const value of [NaN, Infinity, true, null, {}, []]) assert.equal(reasonCode(value), null);
  assert.equal(resolveFamily('visa', '13.1!', null).family, null);
});
test('reason and checklist tables are deeply frozen', () => {
  assert.ok(Object.isFrozen(REASONS));
  assert.ok(Object.isFrozen(REASONS.visa));
  assert.ok(Object.isFrozen(CHECKLISTS));
  assert.ok(Object.isFrozen(CHECKLISTS.FRAUD));
});
for (const value of [null, [], 'merchant', 2]) test(`merchant itself invalid ${JSON.stringify(value)}`, () => {
  assert.deepEqual(run(input => { input.merchant = value; }).reasons, ['CONFIG_INVALID']);
});
