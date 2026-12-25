'use strict';
const S = require('../SCHEMA.json'), N = require('./normalise');
const reasonCodes = new Set(S.$defs.ReasonCode.enum);
const reserved = new Set(['status','approval','approved','check_result','checks','reasons']);
const objects = ['row','employee_register','prior_pay','timesheet','punch_summary','bank_change','overtime_policy','payroll_system','signoffs','seen_lines'];
function inspect(input) {
  const reasons = [], validity = Object.create(null);
  if (!N.object(input)) return { reasons: ['INPUT_NOT_OBJECT'], validity };
  for (const name of objects) validity[name] = N.object(N.get(input, name));
  let budget = 20000;
  const limit = () => { reasons.push('UNKNOWN_KEY'); };
  function unknown(v, depth) {
    if (depth > 32 || --budget < 0) { limit(); return; }
    if (typeof v === 'string') { if (!N.blankText(v)) reasons.push('FREE_TEXT_PRESENT'); }
    else if (v !== null && typeof v === 'object') for (const k of Object.keys(v)) { if (budget < 0) break; unknown(v[k], depth + 1); }
  }
  function walk(v, schema, path, depth) {
    if (depth > 32 || --budget < 0) { limit(); return; }
    if (schema.$ref) schema = S.$defs[schema.$ref.slice(8)];
    if (schema.oneOf) schema = schema.oneOf[0].$ref ? S.$defs[schema.oneOf[0].$ref.slice(8)] : schema.oneOf[0];
    if (schema.type === 'array') { if (Array.isArray(v)) for (const x of v) { if (budget < 0) break; walk(x, schema.items, path + '[]', depth + 1); } return; }
    // Wrong-type parents have no classified descendants, including scalar leaves containing objects.
    if (schema.type !== 'object' || !N.object(v)) return;
    for (const k of Object.keys(v)) {
      if (budget < 0) break;
      if (path === 'row' && reserved.has(k)) { reasons.push('ASSERTED_RESULT'); continue; }
      if (!N.own(schema.properties, k)) { reasons.push('UNKNOWN_KEY'); unknown(v[k], depth + 1); }
      else walk(v[k], schema.properties[k], path ? path + '.' + k : k, depth + 1);
    }
  }
  walk(input, S.$defs.Envelope, '', 0);
  return { reasons: [...new Set(reasons)].sort(), validity };
}
function validLabel(v) {
  return N.object(v) && ['READY_FOR_PAYROLL_SUBMIT','HOLD_PAYROLL_REVIEW'].includes(N.get(v,'status')) && Array.isArray(N.get(v,'reasons')) && v.reasons.every(x => reasonCodes.has(x)) && JSON.stringify(v.reasons) === JSON.stringify([...new Set(v.reasons)].sort()) && (v.status === 'READY_FOR_PAYROLL_SUBMIT') === (v.reasons.length === 0);
}
// Parse every JSON-text boundary with duplicate detection, including escaped duplicate keys.
function parse(text) {
  if (typeof text !== 'string') throw Error('JSON text required'); let i = 0, budget = 200000;
  const ws = () => { while (i < text.length && /[ \t\r\n]/.test(text[i])) i++; };
  function string() { const start = i++; while (i < text.length) { if (text[i] === '"') { i++; return JSON.parse(text.slice(start, i)); } if (text[i] === '\\') i += 2; else i++; } throw Error('invalid JSON'); }
  function value(depth) {
    if (depth > 32 || --budget < 0) throw Error('JSON limit'); ws();
    if (text[i] === '{') { i++; ws(); const keys = new Set(); if (text[i] === '}') { i++; return; } while (i < text.length) { ws(); if (text[i] !== '"') throw Error('invalid JSON'); const k = string(); if (keys.has(k)) throw Error('duplicate key'); keys.add(k); ws(); if (text[i++] !== ':') throw Error('invalid JSON'); value(depth + 1); ws(); const c = text[i++]; if (c === '}') return; if (c !== ',') throw Error('invalid JSON'); } throw Error('invalid JSON'); }
    if (text[i] === '[') { i++; ws(); if (text[i] === ']') { i++; return; } while (i < text.length) { value(depth + 1); ws(); const c = text[i++]; if (c === ']') return; if (c !== ',') throw Error('invalid JSON'); } throw Error('invalid JSON'); }
    if (text[i] === '"') { string(); return; }
    const m = /^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(text.slice(i)); if (!m) throw Error('invalid JSON'); i += m[0].length;
  }
  value(0); ws(); if (i !== text.length) throw Error('invalid JSON'); return JSON.parse(text);
}
module.exports = { inspect, validLabel, parse, reasonCodes };
