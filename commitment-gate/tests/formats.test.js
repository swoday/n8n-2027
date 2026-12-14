'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { isObject, hasExactKeys, isISO, isDate, isID, isMoney } = require('../lib/formats');

describe('lib/formats', () => {
  it('11. numeric MONEY amount fails', () => {
    assert.equal(isMoney({ amount: 49, currency: 'GBP' }), false);
    assert.equal(isMoney({ amount: 49.0, currency: 'GBP' }), false);
  });

  it('12. MONEY amount signs, exponent, leading zeros, decimal count, overflow, and currency validation', () => {
    assert.equal(isMoney({ amount: '0.00', currency: 'GBP' }), true);
    assert.equal(isMoney({ amount: '999999999.99', currency: 'USD' }), true);

    const invalidCases = [
      { amount: '+10.00', currency: 'GBP' },
      { amount: '-10.00', currency: 'GBP' },
      { amount: '1e2.00', currency: 'GBP' },
      { amount: '01.00', currency: 'GBP' },
      { amount: '00.50', currency: 'GBP' },
      { amount: '10.0', currency: 'GBP' },
      { amount: '10.000', currency: 'GBP' },
      { amount: '10', currency: 'GBP' },
      { amount: '.50', currency: 'GBP' },
      { amount: '1000000000.00', currency: 'GBP' },
      { amount: ' 10.00', currency: 'GBP' },
      { amount: '10.00\n', currency: 'GBP' },
      { amount: '10.00', currency: 'gbp' },
      { amount: '10.00', currency: 'GB' },
      { amount: '10.00', currency: 'GBPX' },
      { amount: '10.00', currency: '12A' },
      { amount: '10.00', currency: 'GBP\n' }
    ];
    for (const m of invalidCases) {
      assert.equal(isMoney(m), false, `expected invalid money: ${JSON.stringify(m)}`);
    }
  });

  it('14. zero-width characters inside ID fail', () => {
    assert.equal(isID('ID\u200B1'), false);
    assert.equal(isID('ID\u200D1'), false);
    assert.equal(isID('\uFEFFID1'), false);
  });

  it('15. full-width, whitespace, newline, empty, overlength, punctuation IDs fail; 1/64-char IDs pass', () => {
    assert.equal(isID('A'), true);
    assert.equal(isID('0'), true);
    assert.equal(isID('A'.repeat(64)), true);
    assert.equal(isID('a1_b-2'), true);

    const invalidIds = [
      '',
      ' ',
      ' ID',
      'ID ',
      'ID\n',
      'ID\t1',
      'ＡBC',
      '-abc',
      '_abc',
      'abc.def',
      'abc/def',
      'A'.repeat(65),
      123,
      null
    ];
    for (const id of invalidIds) {
      assert.equal(isID(id), false, `expected invalid ID: ${JSON.stringify(id)}`);
    }
  });

  it('16. calendar dates: 2026-02-29 fails, 2028-02-29 passes, April 31 and month/day zero fail', () => {
    assert.equal(isDate('2028-02-29'), true);
    assert.equal(isISO('2028-02-29T12:00:00Z'), true);

    const invalidDates = ['2026-02-29', '2026-04-31', '2026-00-10', '2026-01-00', '2026-13-01', '2026-02-29\n'];
    for (const d of invalidDates) {
      assert.equal(isDate(d), false, `expected invalid date: ${d}`);
      assert.equal(isISO(`${d.trim()}T12:00:00Z`), false, `expected invalid ISO date: ${d}`);
    }
  });

  it('17. leap-century 1900-02-29 fails and 2000-02-29 passes', () => {
    assert.equal(isDate('1900-02-29'), false);
    assert.equal(isISO('1900-02-29T00:00:00Z'), false);
    assert.equal(isDate('2000-02-29'), true);
    assert.equal(isISO('2000-02-29T00:00:00Z'), true);
  });

  it('18. ISO Z and offsets +14:00/-14:00 pass; +15:00/-15:00 fail', () => {
    assert.equal(isISO('2026-12-14T10:00:00Z'), true);
    assert.equal(isISO('2026-12-14T10:00:00+14:00'), true);
    assert.equal(isISO('2026-12-14T10:00:00-14:00'), true);
    assert.equal(isISO('2026-12-14T10:00:00+15:00'), false);
    assert.equal(isISO('2026-12-14T10:00:00-15:00'), false);
  });

  it('19. ISO offset minutes 00/30/45 pass, 15/60 fail', () => {
    assert.equal(isISO('2026-12-14T10:00:00+05:00'), true);
    assert.equal(isISO('2026-12-14T10:00:00+05:30'), true);
    assert.equal(isISO('2026-12-14T10:00:00+05:45'), true);
    assert.equal(isISO('2026-12-14T10:00:00+14:45'), true);
    assert.equal(isISO('2026-12-14T10:00:00+05:15'), false);
    assert.equal(isISO('2026-12-14T10:00:00+05:60'), false);
  });

  it('20. ISO hour 24, minute/second 60, missing zone, excess fractions, trailing newline fail', () => {
    assert.equal(isISO('2026-12-14T23:59:59.1Z'), true);
    assert.equal(isISO('2026-12-14T23:59:59.12Z'), true);
    assert.equal(isISO('2026-12-14T23:59:59.123Z'), true);

    const badIso = [
      '2026-12-14T24:00:00Z',
      '2026-12-14T12:60:00Z',
      '2026-12-14T12:00:60Z',
      '2026-12-14T12:00:00',
      '2026-12-14T12:00:00.1234Z',
      '2026-12-14T12:00:00.Z',
      '2026-12-14T12:00:00Z\n',
      '2026-12-14 12:00:00Z'
    ];
    for (const s of badIso) {
      assert.equal(isISO(s), false, `expected invalid ISO: ${JSON.stringify(s)}`);
    }
  });

  it('isObject and hasExactKeys reject non-plain prototypes and JSON __proto__/constructor extra keys', () => {
    assert.equal(isObject({}), true);
    assert.equal(isObject(Object.create(null)), true);
    assert.equal(isObject([]), false);
    assert.equal(isObject(null), false);
    assert.equal(isObject(new Date()), false);
    assert.equal(isObject(Object.create({ a: 1 })), false);

    const parsedProto = JSON.parse('{"amount":"10.00","currency":"GBP","__proto__":{"x":1}}');
    assert.equal(hasExactKeys(parsedProto, ['amount', 'currency']), false);
    assert.equal(isMoney(parsedProto), false);

    const parsedCtor = JSON.parse('{"amount":"10.00","currency":"GBP","constructor":"x"}');
    assert.equal(hasExactKeys(parsedCtor, ['amount', 'currency']), false);
  });
});
