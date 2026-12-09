'use strict';

// Every regex uses a whole-string end assertion: JS `$` also accepts a final LF.
const DECIMAL = /^\d{1,9}(?:\.\d{1,2})?(?![\s\S])/;
const ISO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):(\d{2}))(?![\s\S])/;

function isPlainObject(value) {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function own(value, key) {
  return isPlainObject(value) && Object.hasOwn(value, key) ? value[key] : undefined;
}

function toMinor(value) {
  if (typeof value !== 'string' || !DECIMAL.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

function isoMs(value) {
  if (typeof value !== 'string') return null;
  const match = ISO.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6] || '0');
  const offsetHour = Number(match[10] || '0');
  const offsetMinute = Number(match[11] || '0');
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  // Validate the source-local date, not the date after converting its offset.
  if (month < 1 || month > 12 || day < 1 || day > days[month - 1] ||
      hour > 23 || minute > 59 || second > 59 || offsetHour > 23 || offsetMinute > 59) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function currency(value) {
  if (typeof value !== 'string') return null;
  const result = value.trim().toUpperCase();
  return /^[A-Z]{3}(?![\s\S])/.test(result) ? result : null;
}

function token(value) {
  return typeof value === 'string' ? value.normalize('NFKC').toLowerCase().trim() : '';
}

function reasonCode(value) {
  if (typeof value !== 'string' && !(typeof value === 'number' && Number.isFinite(value))) return null;
  return String(value).normalize('NFKC').trim();
}

module.exports = { isPlainObject, own, toMinor, isoMs, currency, token, reasonCode };
