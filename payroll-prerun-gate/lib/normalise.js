'use strict';
const own = (o, k) => o !== null && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const get = (o, k) => own(o, k) ? o[k] : undefined;
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const token = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v) ? v : null;
const integer = (v, min = 0) => typeof v === 'number' && Number.isSafeInteger(v) && v >= min;
const clearing = (v, expected) => typeof v === 'string' && v.trim() === expected;
function blankText(v) { return v === null || typeof v === 'string' && v.normalize('NFKC').replace(/[\u180e\u200b-\u200d\u2060\ufeff]/g, '').trim() === ''; }
function actor(v) {
  if (typeof v !== 'string' || !/^[\x00-\x7f]+$/.test(v) || !/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(v.trim())) return null;
  return v.normalize('NFKC').trim().toLowerCase();
}
const period = (v, prior = false) => typeof v === 'string' && (/^20\d{2}-(?:0[1-9]|1[0-2])$/.test(v) || prior && v === '1999-12') ? v : null;
function date(v) {
  if (typeof v !== 'string' || !/^20\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.test(v)) return null;
  const y = Number(v.slice(0, 4)), m = Number(v.slice(5, 7)), d = Number(v.slice(8));
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  return d <= [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] ? v : null;
}
function timestamp(v) {
  if (typeof v !== 'string' || !/^20\d{2}-(?:0[1-9]|1[0-2])-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\dZ$/.test(v) || !date(v.slice(0, 10))) return null;
  const n = Date.parse(v); return Number.isFinite(n) ? n : null;
}
function londonDate(time) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(time));
  const pick = key => parts.find(p => p.type === key).value;
  return pick('year') + '-' + pick('month') + '-' + pick('day');
}
function previousPeriod(value) { const y = Number(value.slice(0, 4)), m = Number(value.slice(5)); return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); }
// Returns only a normalised syntax candidate. Country, length and checksum are separate stages.
function iban(v) { if (typeof v !== 'string') return null; const s = v.replace(/ /g, ''); return /^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/.test(s) ? s : null; }
function ibanMod97(s) { let mod = 0; for (const c of s.slice(4) + s.slice(0, 4)) for (const n of /[A-Z]/.test(c) ? String(c.charCodeAt(0) - 55) : c) mod = (mod * 10 + Number(n)) % 97; return mod; }
function canonical(v, depth = 0) {
  if (depth > 32) throw Error('depth limit');
  if (v === null || typeof v !== 'object') { const s = JSON.stringify(v); if (s === undefined) throw Error('not JSON'); return s; }
  if (Array.isArray(v)) return '[' + v.map(x => canonical(x, depth + 1)).join(',') + ']';
  return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonical(v[k], depth + 1)).join(',') + '}';
}
module.exports = { own, get, object, token, integer, clearing, blankText, actor, period, date, timestamp, londonDate, previousPeriod, iban, ibanMod97, canonical };
