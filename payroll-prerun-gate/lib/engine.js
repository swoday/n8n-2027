'use strict';
const N = require('./normalise'), S = require('./schema'), C = require('./checks'), A = require('./audit'), { accumulate } = require('./router'), { render } = require('./card');
const metadata = previous => ({ runRef: N.token(N.get(previous,'runRef')) || 'RUN_UNATTRIBUTED', decision_at: N.timestamp(N.get(previous,'decision_at')) === null ? null : previous.decision_at, gateEnabled: N.get(previous,'gateEnabled') === true, schemaVersion: 'PPG-v1', sourceDigest: typeof N.get(previous,'sourceDigest') === 'string' && previous.sourceDigest.length > 0 ? previous.sourceDigest : 'unavailable', configDigest: typeof N.get(previous,'configDigest') === 'string' && previous.configDigest.length > 0 ? previous.configDigest : C.configDigest() });
function finish(reasons, previous) { const d = { ...metadata(previous), ...accumulate(reasons) }; return { ...d, card: render(d) }; }
function previousReasons(previous) { const values = N.get(previous,'reasons'); return Array.isArray(values) ? values.filter(x => typeof x === 'string' && S.reasonCodes.has(x)) : []; }
function failure(reason, previous) { return finish([...previousReasons(previous), S.reasonCodes.has(reason) ? reason : 'OUTPUT_INVALID'],previous); }
function validDecision(value) {
  if (!A.validEvent(value) || !N.own(value,'card')) return false;
  if (Object.keys(value).some(k => ![...A.fields,'card','receipt'].includes(k))) return false;
  try { return N.canonical(value.card) === N.canonical(render(value)); } catch { return false; }
}
// Validating stages deliberately discard incoming receipts; the Audit Receipt node must run.
function validate(value) { return validDecision(value) ? finish(value.reasons,value) : failure('OUTPUT_INVALID',value); }
function auditDecision(value, persist, previousHash) {
  let decision = validate(value);
  try {
    const receipt = A.append(decision, previousHash);
    if (persist !== undefined && (typeof persist !== 'function' || persist(receipt) !== true)) throw Error('receipt write failed');
    return { ...decision, receipt };
  } catch {
    decision = failure('AUDIT_FAILED',decision);
    try { return { ...decision, receipt: A.append(decision) }; } catch { return decision; }
  }
}
function output(value) {
  let candidate = value, receipt = N.get(value,'receipt');
  if (N.own(value,'stage')) {
    candidate = N.get(value,'result');
    if (value.stage !== 'audited' || Object.keys(value).sort().join(',') !== 'receipt,result,stage') candidate = failure('OUTPUT_INVALID',candidate);
  }
  let decision = validate(candidate);
  let proof = false;
  try { proof = A.verify(receipt) && N.canonical(A.eventOf(receipt)) === N.canonical(A.eventOf(decision)); } catch {}
  if (!proof) decision = failure('AUDIT_FAILED',decision);
  // Even failure output is minimised, with a fresh local receipt when possible.
  return proof ? { ...decision, receipt } : auditDecision(decision);
}
function run(input, options = {}) {
  if (!N.object(options)) options = {};
  const meta = { runRef: N.get(options,'runRef'), decision_at: N.get(input,'decision_at'), gateEnabled: N.get(options,'gateEnabled') === true, sourceDigest: N.get(options,'sourceDigest'), configDigest: N.get(options,'configDigest') };
  const reasons = []; if (N.get(options,'gateEnabled') !== true) reasons.push('KILL_SWITCH');
  let decision;
  try {
    // Object envelopes and JSON-text envelopes share the same checks. Other strings fail parsing.
    if (typeof input === 'string') { try { input = S.parse(input); meta.decision_at = N.get(input,'decision_at'); } catch { reasons.push('INPUT_PARSE_ERROR'); decision = finish(reasons,meta); } }
    if (!decision) { const inspected = S.inspect(input); reasons.push(...inspected.reasons); reasons.push(...C.evaluate(input,inspected.validity)); decision = finish(reasons,meta); }
  } catch { decision = failure('ENGINE_ERROR',finish(reasons,meta)); }
  return auditDecision(decision,N.get(options,'persist'));
}
module.exports = { run, failure, output, validate, validDecision, auditDecision, finish };
