'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { isPlainObject, hasExactKeys, isId, isIso, instant } = require('../lib/formats');

test('T033 formats: JSON.parse own __proto__ rejected by isPlainObject and hasExactKeys', () => {
  const obj = JSON.parse('{"__proto__":{"polluted":true},"a":1}');
  assert.equal(isPlainObject(obj), false);
  assert.equal(hasExactKeys(obj, ['a']), false);
});

test('T034 formats: own constructor rejected', () => {
  const obj = { constructor: 'bad', a: 1 };
  assert.equal(isPlainObject(obj), false);
  assert.equal(hasExactKeys(obj, ['a', 'constructor']), false);
});

test('T035 formats: own prototype rejected', () => {
  const obj = { prototype: {}, a: 1 };
  assert.equal(isPlainObject(obj), false);
  assert.equal(hasExactKeys(obj, ['a', 'prototype']), false);
});

test('T036 formats: non-plain objects rejected (Object.create(null), Date, class, Symbol key)', () => {
  assert.equal(isPlainObject(Object.create(null)), false);
  assert.equal(isPlainObject(new Date()), false);
  class Custom { constructor() { this.a = 1; } }
  assert.equal(isPlainObject(new Custom()), false);
  const withSym = { a: 1, [Symbol('s')]: 2 };
  assert.equal(isPlainObject(withSym), false);
});

test('T040 formats: free-text ID "intro class" rejected', () => {
  assert.equal(isId('intro class'), false);
});

test('T041 formats: zero-width character in ID rejected', () => {
  assert.equal(isId('SVC\u200BCUT'), false);
});

test('T042 formats: full-width character in ID rejected', () => {
  assert.equal(isId('\uFF22K-1001'), false);
});

test('T043 formats: trailing-space ID rejected without trimming', () => {
  assert.equal(isId('BK-1001 '), false);
  assert.equal(isId(' BK-1001'), false);
});

test('T045 formats: 1-character ID rejected, 2-character ASCII ID accepted', () => {
  assert.equal(isId('A'), false);
  assert.equal(isId('A1'), true);
});

test('T046 formats: 33-character ID rejected, 32-character ID accepted', () => {
  assert.equal(isId('A' + '1'.repeat(32)), false);
  assert.equal(isId('A' + '1'.repeat(31)), true);
});

test('T047 formats: lowercase ID rejected', () => {
  assert.equal(isId('bk-1001'), false);
});

test('T050 formats: non-leap 2026-02-29 invalid', () => {
  assert.equal(isIso('2026-02-29T10:00:00Z'), false);
});

test('T051 formats: leap 2028-02-29 valid and 2100-02-29 invalid', () => {
  assert.equal(isIso('2028-02-29T10:00:00Z'), true);
  assert.equal(isIso('2100-02-29T10:00:00Z'), false);
  assert.equal(isIso('2000-02-29T10:00:00Z'), true);
});

test('T052 formats: 2026-04-31 invalid', () => {
  assert.equal(isIso('2026-04-31T10:00:00Z'), false);
});

test('T053 formats: +14:00 offset valid', () => {
  assert.equal(isIso('2026-12-17T10:00:00+14:00'), true);
});

test('T054 formats: +15:00 offset invalid', () => {
  assert.equal(isIso('2026-12-17T10:00:00+15:00'), false);
});

test('T055 formats: -12:00 offset valid', () => {
  assert.equal(isIso('2026-12-17T10:00:00-12:00'), true);
});

test('T056 formats: -12:01 offset invalid', () => {
  assert.equal(isIso('2026-12-17T10:00:00-12:01'), false);
});

test('T057 formats: +14:01 offset invalid', () => {
  assert.equal(isIso('2026-12-17T10:00:00+14:01'), false);
});

test('T058 formats: offset minute 60 invalid', () => {
  assert.equal(isIso('2026-12-17T10:00:00+01:60'), false);
});

test('T059 formats: hour 24 invalid', () => {
  assert.equal(isIso('2026-12-17T24:00:00Z'), false);
});

test('T060 formats: second 60 invalid', () => {
  assert.equal(isIso('2026-12-17T10:00:60Z'), false);
});

test('T061 formats: missing seconds invalid', () => {
  assert.equal(isIso('2026-12-17T10:00Z'), false);
});

test('T062 formats: fractional seconds invalid', () => {
  assert.equal(isIso('2026-12-17T10:00:00.000Z'), false);
});

test('formats: instant converts equivalent offsets to equal epoch seconds and fails safely', () => {
  assert.equal(instant('2026-12-17T10:00:00Z'), instant('2026-12-17T11:00:00+01:00'));
  assert.equal(instant('2026-12-17T10:00:00Z'), instant('2026-12-17T05:00:00-05:00'));
  assert.throws(
    () => instant('SECRET_BAD_ISO_VALUE'),
    (err) => err instanceof Error && err.message === 'INVALID_ISO' && !err.message.includes('SECRET')
  );
});
