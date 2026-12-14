'use strict';

const DATE_RE = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/;
const ISO_RE = /^([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})(?:\.[0-9]{1,3})?(Z|[+-]([0-9]{2}):([0-9]{2}))$/;
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const AMOUNT_RE = /^(0|[1-9][0-9]{0,8})\.[0-9]{2}$/;
const CURRENCY_RE = /^[A-Z]{3}$/;

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const VALID_OFFSET_MINUTES = new Set([0, 30, 45]);

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

function isValidCalendarDate(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (month < 1 || month > 12) {
    return false;
  }
  const maxDay = month === 2 && isLeapYear(year) ? 29 : DAYS_IN_MONTH[month - 1];
  return day >= 1 && day <= maxDay;
}

function isObject(v) {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) {
    return false;
  }
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

function hasExactKeys(v, keys) {
  if (!isObject(v)) {
    return false;
  }
  const actualKeys = Object.keys(v);
  if (actualKeys.length !== keys.length) {
    return false;
  }
  for (let i = 0; i < keys.length; i += 1) {
    if (!Object.hasOwn(v, keys[i])) {
      return false;
    }
  }
  return true;
}

function isDate(v) {
  if (typeof v !== 'string') {
    return false;
  }
  const match = DATE_RE.exec(v);
  if (match === null) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return isValidCalendarDate(year, month, day);
}

function isISO(v) {
  if (typeof v !== 'string') {
    return false;
  }
  const match = ISO_RE.exec(v);
  if (match === null) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!isValidCalendarDate(year, month, day)) {
    return false;
  }
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
    return false;
  }
  const zone = match[7];
  if (zone === 'Z') {
    return true;
  }
  const offH = Number(match[8]);
  const offM = Number(match[9]);
  return offH >= 0 && offH <= 14 && VALID_OFFSET_MINUTES.has(offM);
}

function isID(v) {
  return typeof v === 'string' && ID_RE.test(v);
}

function isMoney(v) {
  if (!hasExactKeys(v, ['amount', 'currency'])) {
    return false;
  }
  return (
    typeof v.amount === 'string' &&
    typeof v.currency === 'string' &&
    AMOUNT_RE.test(v.amount) &&
    CURRENCY_RE.test(v.currency)
  );
}

module.exports = {
  isObject,
  hasExactKeys,
  isISO,
  isDate,
  isID,
  isMoney
};
