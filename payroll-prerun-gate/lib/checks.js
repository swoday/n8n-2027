'use strict';
const N = require('./normalise'), { sha256 } = require('./sha256'), channels = require('./channels');
const defaults = { gate: require('../config/gate.json'), channels: require('../config/channels.json'), reasons: require('../config/reasons.json') };
const pins = { gate: 'fcf6a56a8e9d2713d685e9a7a0867c127e32381d534578e89bb942f1b694da00', channels: 'c57d27931ed8f0bc2791615fd10c9646c38b38c5b912026417c0bbf959618961', reasons: '3a69f0ffccba07b3f2e8ef4fe9f5c196c0381fbe9c55655e7a48977bab042af3' };
const digest = value => sha256(N.canonical(value));
function configState() {
  const state = Object.create(null);
  for (const name of Object.keys(pins)) { try { state[name] = digest(defaults[name]) === pins[name]; } catch { state[name] = false; } }
  return state;
}
function configDigest() { try { return digest(defaults); } catch { return 'invalid'; } }
function evaluate(input, validity) {
  if (!N.object(input)) return [];
  const out = [], add = (test, code) => { if (test) out.push(code); }, g = N.get;
  const cfg = configState(); add(!cfg.gate || !cfg.channels || !cfg.reasons, 'CONFIG_INVALID');
  const obj = name => validity[name] ? g(input, name) : null;
  const r = obj('row'), reg = obj('employee_register'), prior = obj('prior_pay'), ts = obj('timesheet'), punch = obj('punch_summary'), b = obj('bank_change'), policy = obj('overtime_policy'), tax = obj('payroll_system'), signs = obj('signoffs'), seen = obj('seen_lines');
  for (const [v, reason] of [[r,'ROW_MISSING'],[reg,'EMPLOYEE_REGISTER_MISSING'],[prior,'PRIOR_PAY_MISSING'],[ts,'TIMESHEET_MISSING'],[punch,'PUNCH_SUMMARY_MISSING'],[b,'BANK_CHANGE_MISSING'],[policy,'OVERTIME_POLICY_MISSING'],[tax,'PAYROLL_SYSTEM_MISSING'],[signs,'SIGNOFFS_MISSING'],[seen,'SEEN_LINES_MISSING']]) add(!v, reason);
  if (cfg.channels) add(!channels.list().includes(g(input,'channel')), 'CHANNEL_INVALID');
  const decision = N.timestamp(g(input,'decision_at')); add(decision === null, 'DECISION_AT_INVALID');
  const id = N.actor(g(r,'employee_id')), line = N.token(g(r,'line_id')), version = g(r,'row_version'), period = N.period(g(r,'pay_period')), payDate = N.date(g(r,'pay_date')), prepared = N.timestamp(g(r,'prepared_at'));
  const amount = g(r,'gross_minor'), currencyOK = g(r,'currency') === 'GBP', lineTypeOK = ['REGULAR','BONUS'].includes(g(r,'line_type'));
  const participants = [], references = [];
  if (r) {
    add(id === null, 'EMPLOYEE_ID_INVALID'); add(line === null, 'LINE_ID_INVALID'); add(!N.integer(version,1), 'ROW_VERSION_INVALID');
    add(period === null, 'PAY_PERIOD_INVALID'); add(payDate === null, 'PAY_DATE_INVALID'); add(prepared === null, 'PREPARED_AT_INVALID');
    add(!N.integer(amount), 'CURRENT_GROSS_INVALID'); add(!currencyOK, 'CURRENCY_INVALID'); add(!lineTypeOK, 'LINE_TYPE_INVALID');
    const preparer = N.actor(g(r,'preparer_id')); add(preparer === null,'PREPARER_ID_INVALID'); if (preparer !== null) participants.push(preparer);
    for (const key of ['notes','payslip_message']) { const text = g(r,key); if (text !== null && typeof text !== 'string') out.push('TEXT_FIELD_INVALID'); else add(!N.blankText(text),'FREE_TEXT_PRESENT'); }
    add(payDate !== null && period !== null && payDate.slice(0,7) !== period,'PAY_DATE_OUTSIDE_PERIOD');
    if (cfg.gate && payDate !== null && decision !== null) add(payDate < N.londonDate(decision),'PAY_DATE_BEFORE_DECISION');
    add(prepared !== null && decision !== null && prepared > decision,'PREPARED_AFTER_DECISION');
  }
  const type = g(reg,'employment_type'), starter = g(reg,'starter'), salaried = type === 'SALARIED';
  if (reg) {
    const regID = N.actor(g(reg,'employee_id')), status = g(reg,'status');
    add(regID === null,'REGISTER_ID_INVALID'); add(id !== null && regID !== null && id !== regID,'EMPLOYEE_MISMATCH');
    const statusOK = N.clearing(status,'ACTIVE') || status === 'INACTIVE' || status === 'LEAVER';
    add(!statusOK,'REGISTER_STATUS_INVALID'); add(status === 'INACTIVE' || status === 'LEAVER','EMPLOYEE_NOT_ACTIVE');
    add(!['HOURLY','SALARIED'].includes(type),'EMPLOYMENT_TYPE_INVALID'); add(typeof starter !== 'boolean','STARTER_INVALID');
  }
  function source(o, previous = false) {
    if (!o) return;
    const sourceID = N.actor(g(o,'employee_id')); add(sourceID === null,'SOURCE_ID_INVALID'); add(id !== null && sourceID !== null && sourceID !== id,'SOURCE_MISMATCH');
    if (o !== b) { const p = N.period(g(o,'pay_period'), previous); add(p === null,'SOURCE_PERIOD_INVALID'); add(p !== null && period !== null && p !== (previous ? N.previousPeriod(period) : period),'SOURCE_MISMATCH'); }
  }
  source(prior,true); for (const o of [ts,punch,b,tax]) source(o);
  if (prior) {
    const old = g(prior,'gross_minor'), oldOK = old === null || N.integer(old); add(!oldOK,'PRIOR_GROSS_INVALID');
    add(starter === false && (old === null || old === 0),'PRIOR_REQUIRED');
    if (cfg.gate && N.integer(old) && old > 0 && N.integer(amount) && currencyOK) { let delta = BigInt(amount) - BigInt(old); if (delta < 0n) delta = -delta; add(delta * 100n > BigInt(old) * 15n,'GROSS_VARIANCE'); }
  }
  if (ts) { const present = g(ts,'present'); add(typeof present !== 'boolean','TIMESHEET_PRESENT_INVALID'); add(present === false && !salaried,'TIMESHEET_MISSING'); add(!N.integer(g(ts,'regular_minutes')),'REGULAR_MINUTES_INVALID'); add(!N.integer(g(ts,'overtime_minutes')),'OVERTIME_MINUTES_INVALID'); }
  if (punch) { const count = g(punch,'missing_count'), valid = N.integer(count) || count === null && salaried; add(!valid,'PUNCH_COUNT_INVALID'); add(N.integer(count) && count !== 0 && !salaried,'MISSING_PUNCHES'); }
  if (policy) add(!N.integer(g(policy,'cap_minutes')),'OVERTIME_CAP_INVALID');
  function signoff(s, statusReason, verifier = false) {
    const actor = N.actor(g(s,'actor_id')), boundLine = N.token(g(s,'line_id')), boundVersion = g(s,'row_version'), signed = N.timestamp(g(s,'signed_at'));
    add(!N.clearing(g(s,'status'),'APPROVED'),statusReason); add(actor === null,'SIGNOFF_ID_INVALID'); if (actor !== null) participants.push(actor);
    add(boundLine === null,'SIGNOFF_LINE_INVALID'); add(!N.integer(boundVersion,1),'SIGNOFF_VERSION_INVALID'); add(signed === null,'SIGNOFF_TIME_INVALID');
    add(boundLine !== null && line !== null && boundLine !== line,'SIGNOFF_LINE_MISMATCH'); add(N.integer(boundVersion,1) && N.integer(version,1) && boundVersion !== version,'SIGNOFF_VERSION_MISMATCH');
    add(signed !== null && prepared !== null && signed <= prepared,'SIGNOFF_NOT_AFTER_PREPARED'); add(signed !== null && decision !== null && signed > decision,'SIGNOFF_AFTER_DECISION');
    if (verifier) { const ref = N.token(g(s,'reference')); add(ref === null,'BANK_REFERENCE_INVALID'); if (ref !== null) references.push(ref); }
  }
  if (signs) {
    const final = g(signs,'final'), ot = g(signs,'overtime');
    if (!N.object(final)) out.push('FINAL_SIGNOFF_MISSING'); else signoff(final,'FINAL_NOT_APPROVED');
    if (ot !== null && !N.object(ot)) out.push('OT_SIGNOFF_INVALID'); else if (N.object(ot)) signoff(ot,'OT_NOT_APPROVED');
  }
  // An unavailable parent skips its dependent overtime sign-off requirement.
  if (signs && ts && policy && N.integer(g(ts,'overtime_minutes')) && N.integer(g(policy,'cap_minutes'))) add(g(ts,'overtime_minutes') > g(policy,'cap_minutes') && !N.object(g(signs,'overtime')),'OVERTIME_SIGNOFF_REQUIRED');
  if (b) {
    const changed = g(b,'changed'), verified = g(b,'verification_status'), raw = g(b,'iban'), verifiers = g(b,'verifiers');
    add(typeof changed !== 'boolean','BANK_CHANGED_INVALID'); add(changed === true && !N.clearing(verified,'VERIFIED'),'BANK_NOT_VERIFIED');
    add(!Array.isArray(verifiers) || changed === true && verifiers.length !== 2,'BANK_VERIFIERS_INVALID');
    // Missing IBAN and missing/non-array verifiers have only their specific reason.
    add(changed === false && (verified !== null || N.own(b,'iban') && raw !== null || Array.isArray(verifiers) && verifiers.length !== 0),'UNCHANGED_BANK_DATA');
    if (Array.isArray(verifiers)) for (const s of verifiers) { if (!N.object(s)) out.push('BANK_VERIFIERS_INVALID'); else signoff(s,'BANK_SIGNOFF_NOT_APPROVED',true); }
    add(new Set(references).size !== references.length,'BANK_REFERENCES_NOT_DISTINCT');
    if (raw !== null) {
      const value = N.iban(raw);
      if (value === null) out.push('IBAN_FORMAT_INVALID');
      else if (cfg.gate) { const country = value.slice(0,2), lengths = defaults.gate.ibanCountryLengths;
        if (!N.own(lengths,country)) out.push('IBAN_COUNTRY_UNSUPPORTED');
        else if (value.length !== lengths[country]) out.push('IBAN_LENGTH_INVALID');
        else if (N.ibanMod97(value) !== 1) out.push('IBAN_CHECKSUM_INVALID');
      }
    }
  }
  add(new Set(participants).size !== participants.length,'ROLE_COLLISION'); add(id !== null && participants.includes(id),'SELF_APPROVAL');
  if (tax) add(g(tax,'tax_code_valid') !== true,'TAX_CODE_NOT_VALID');
  if (seen) {
    const lines = g(seen,'line_ids'), keys = g(seen,'keys'); add(!Array.isArray(lines) || !Array.isArray(keys),'SEEN_REGISTER_INVALID');
    if (Array.isArray(lines)) for (const entry of lines) { const t = N.token(entry); add(t === null,'SEEN_REGISTER_INVALID'); add(t !== null && line !== null && t === line,'DUPLICATE_LINE_ID'); }
    if (Array.isArray(keys)) for (const entry of keys) {
      if (!N.object(entry)) { out.push('SEEN_REGISTER_INVALID'); continue; }
      const employee = N.actor(g(entry,'employee_id')), p = N.period(g(entry,'pay_period')), lineType = g(entry,'line_type'), goodType = ['REGULAR','BONUS'].includes(lineType);
      add(employee === null,'SOURCE_ID_INVALID'); add(p === null,'SOURCE_PERIOD_INVALID'); add(!goodType,'SEEN_REGISTER_INVALID');
      add(employee !== null && p !== null && goodType && id !== null && period !== null && lineTypeOK && employee === id && p === period && lineType === g(r,'line_type'),'DUPLICATE_PAY_LINE');
    }
  }
  return [...new Set(out)].sort();
}
module.exports = { evaluate, defaults, configState, configDigest };
