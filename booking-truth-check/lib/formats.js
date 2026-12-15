'use strict';

const FORBIDDEN_KEYS = ['__proto__', 'constructor', 'prototype'];
const ID_RE = /^[A-Z0-9][A-Z0-9-]{1,31}$/;
const ISO_RE = /^([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})(Z|([+-])([0-9]{2}):([0-9]{2}))$/;

/**
 * Check whether value is a plain JSON-style object without forbidden own keys.
 * @param {unknown} value
 * @returns {boolean}
 */
function isPlainObject(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  if (Object.getPrototypeOf(value) !== Object.prototype) {
    return false;
  }
  if (Object.getOwnPropertySymbols(value).length > 0) {
    return false;
  }
  for (let i = 0; i < FORBIDDEN_KEYS.length; i += 1) {
    if (Object.hasOwn(value, FORBIDDEN_KEYS[i])) {
      return false;
    }
  }
  return true;
}

/**
 * Check whether value is a plain object with the exact set of own enumerable keys.
 * @param {unknown} value
 * @param {string[]} keys
 * @returns {boolean}
 */
function hasExactKeys(value, keys) {
  if (!isPlainObject(value)) {
    return false;
  }
  const ownNames = Object.getOwnPropertyNames(value);
  const ownEnum = Object.keys(value);
  if (ownNames.length !== keys.length || ownEnum.length !== keys.length) {
    return false;
  }
  for (let i = 0; i < keys.length; i += 1) {
    if (!Object.hasOwn(value, keys[i])) {
      return false;
    }
  }
  return true;
}

/**
 * Validate an ASCII identifier per SPEC section 2.1.
 * @param {unknown} value
 * @returns {boolean}
 */
function isId(value) {
  return typeof value === 'string' && ID_RE.test(value);
}

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year, month) {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) {
    return 30;
  }
  return 31;
}

/**
 * Parse and validate an ISO-8601 timestamp string, returning UTC epoch seconds or null.
 * @param {unknown} value
 * @returns {number | null}
 */
function parseIso(value) {
  if (typeof value !== 'string') {
    return null;
  }
  const m = ISO_RE.exec(value);
  if (m === null) {
    return null;
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = Number(m[6]);

  if (month < 1 || month > 12) {
    return null;
  }
  if (day < 1 || day > daysInMonth(year, month)) {
    return null;
  }
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
    return null;
  }

  let totalOffsetMinutes = 0;
  if (m[7] !== 'Z') {
    const sign = m[8] === '-' ? -1 : 1;
    const offH = Number(m[9]);
    const offM = Number(m[10]);
    if (offM < 0 || offM > 59) {
      return null;
    }
    totalOffsetMinutes = sign * (offH * 60 + offM);
    if (totalOffsetMinutes < -720 || totalOffsetMinutes > 840) {
      return null;
    }
  }

  const d = new Date(0);
  d.setUTCFullYear(year, month - 1, day);
  d.setUTCHours(hour, minute, second, 0);
  const utcSeconds = d.getTime() / 1000;
  return utcSeconds - totalOffsetMinutes * 60;
}

/**
 * Validate an ISO-8601 timestamp string per SPEC section 2.1.
 * @param {unknown} value
 * @returns {boolean}
 */
function isIso(value) {
  return parseIso(value) !== null;
}

/**
 * Convert a validated ISO-8601 timestamp string to UTC epoch seconds.
 * @param {string} iso
 * @returns {number}
 */
function instant(iso) {
  const epoch = parseIso(iso);
  if (epoch === null) {
    throw new Error('INVALID_ISO');
  }
  return epoch;
}

module.exports = {
  isPlainObject,
  hasExactKeys,
  isId,
  isIso,
  instant
};
