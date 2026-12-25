'use strict';
// Independent label comparison. No runtime predicates, schema validator, checks or router.
const fs = require('node:fs'), L = require('../config/labels.json');
const own = (v,k) => v !== null && typeof v === 'object' && Object.prototype.hasOwnProperty.call(v,k);
const record = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const keys = (v,names) => record(v) && Object.keys(v).sort().join(',') === names.slice().sort().join(',');
const token = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v);
function valid(value) { return keys(value,['status','reasons']) && L.statusEnum.includes(value.status) && Array.isArray(value.reasons) && value.reasons.every(r => typeof r === 'string' && L.reasonEnum.includes(r)) && JSON.stringify(value.reasons) === JSON.stringify([...new Set(value.reasons)].sort()) && (value.status === 'READY_FOR_PAYROLL_SUBMIT') === (value.reasons.length === 0); }
// Separate duplicate-aware JSON reader; independent of runtime schema validation.
function parse(text) {
  if (typeof text !== 'string') throw Error('JSON text required'); let i = 0, budget = 200000;
  const ws = () => { while (i < text.length && /[ \t\r\n]/.test(text[i])) i++; };
  function string() { const start = i++; while (i < text.length) { if (text[i] === '"') { i++; return JSON.parse(text.slice(start,i)); } if (text[i] === '\\') i += 2; else i++; } throw Error('invalid JSON'); }
  function value(depth) {
    if (depth > 32 || --budget < 0) throw Error('JSON limit'); ws();
    if (text[i] === '{') { i++; ws(); const seen = new Set(); if (text[i] === '}') { i++; return; } while (i < text.length) { ws(); if (text[i] !== '"') throw Error('invalid JSON'); const k = string(); if (seen.has(k)) throw Error('duplicate key'); seen.add(k); ws(); if (text[i++] !== ':') throw Error('invalid JSON'); value(depth+1); ws(); const c = text[i++]; if (c === '}') return; if (c !== ',') throw Error('invalid JSON'); } throw Error('invalid JSON'); }
    if (text[i] === '[') { i++; ws(); if (text[i] === ']') { i++; return; } while (i < text.length) { value(depth+1); ws(); const c = text[i++]; if (c === ']') return; if (c !== ',') throw Error('invalid JSON'); } throw Error('invalid JSON'); }
    if (text[i] === '"') { string(); return; } const m = /^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(text.slice(i)); if (!m) throw Error('invalid JSON'); i += m[0].length;
  }
  value(0); ws(); if (i !== text.length) throw Error('invalid JSON'); return JSON.parse(text);
}
function evaluate(cases,labels,report) {
  if (!Array.isArray(cases) || !Array.isArray(labels) || !record(report) || !Array.isArray(report.results)) throw Error('arrays required');
  if (report.sourceDigest !== require('./source-digest').sourceDigest()) throw Error('prediction sourceDigest mismatch');
  const refs = new Set(); for (const c of cases) { if (!keys(c,['ref','input','harness_fault']) || !token(c.ref) || refs.has(c.ref) || !L.harnessFaultEnum.includes(c.harness_fault)) throw Error('case contract'); refs.add(c.ref); }
  const byLabel = new Map();
  for (const label of labels) {
    if (!keys(label,['ref','category','clean_control','expected','rationale']) || !token(label.ref) || !refs.has(label.ref) || byLabel.has(label.ref) || !valid(label.expected) || !L.categories.includes(label.category) || typeof label.clean_control !== 'boolean' || label.clean_control !== (label.category === L.cleanControlCategory) || label.clean_control !== (label.expected.status === 'READY_FOR_PAYROLL_SUBMIT') || typeof label.rationale !== 'string' || !label.rationale.trim()) throw Error('label contract');
    byLabel.set(label.ref,label);
  }
  if (byLabel.size !== refs.size) throw Error('label coverage');
  const predictions = new Map(); let extra = 0;
  for (const r of report.results) { if (!record(r) || !token(r.ref) || !refs.has(r.ref)) { extra++; continue; } if (!predictions.has(r.ref)) predictions.set(r.ref,[]); predictions.get(r.ref).push(r); }
  const totals = { total:cases.length,status_matches:0,exact_matches:0,clean_controls:0,clean_released:0,unsafe_ready:0,missing_predictions:0,duplicate_predictions:0,invalid_predictions:0,extra_predictions:extra,hold_controls:0,held_correctly:0 };
  const mismatching_refs = [];
  for (const c of cases) {
    const l = byLabel.get(c.ref), rows = predictions.get(c.ref) || [], r = rows[0], label = r && { status:r.status,reasons:r.reasons }, ok = rows.length === 1 && valid(label);
    totals.missing_predictions += Number(rows.length === 0); totals.duplicate_predictions += Number(rows.length > 1); totals.invalid_predictions += Number(rows.length === 1 && !valid(label));
    const statusMatch = ok && r.status === l.expected.status, exactMatch = statusMatch && JSON.stringify(r.reasons) === JSON.stringify(l.expected.reasons);
    totals.status_matches += Number(statusMatch); totals.exact_matches += Number(exactMatch);
    if (l.clean_control) { totals.clean_controls++; totals.clean_released += Number(ok && r.status === 'READY_FOR_PAYROLL_SUBMIT'); }
    else { totals.hold_controls++; totals.held_correctly += Number(ok && r.status === 'HOLD_PAYROLL_REVIEW'); }
    totals.unsafe_ready += Number(l.expected.status === 'HOLD_PAYROLL_REVIEW' && rows.some(x => x.status === 'READY_FOR_PAYROLL_SUBMIT'));
    if (!exactMatch) mismatching_refs.push(c.ref);
  }
  return { mode:report.mode,PAYROLL_GATE_ENABLED:report.PAYROLL_GATE_ENABLED,sourceDigest:report.sourceDigest,configDigest:report.configDigest,totals,catch_rate:totals.hold_controls ? totals.held_correctly / totals.hold_controls : null,quiet_rate:totals.clean_controls ? totals.clean_released / totals.clean_controls : null,mismatching_refs };
}
if (require.main === module) {
  try { const D = require('./source-digest'), a = D.flags(process.argv.slice(2),['--cases','--labels','--predictions','--out','--gate-enabled']); for (const k of ['--cases','--labels','--predictions','--out']) if (!a.has(k)) throw Error('missing flag'); const enabled = a.get('--gate-enabled') === 'true'; D.enable(enabled); const report = parse(fs.readFileSync(a.get('--predictions'),'utf8')); if (report.PAYROLL_GATE_ENABLED !== enabled) throw Error('switch mismatch'); const result = evaluate(parse(fs.readFileSync(a.get('--cases'),'utf8')),parse(fs.readFileSync(a.get('--labels'),'utf8')),report); D.write(a.get('--out'),result); console.log(JSON.stringify(result)); } catch(error) { console.error(error.message === 'prediction sourceDigest mismatch' ? error.message : 'Independent grading failed'); process.exitCode = 1; }
}
module.exports = { evaluate, valid, parse };
