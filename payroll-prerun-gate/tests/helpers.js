'use strict';
const clone = value => JSON.parse(JSON.stringify(value));
function set(object, path, value) {
  const keys = path.split('.'), key = keys.pop();
  for (const part of keys) object = object[part];
  if (value === undefined) delete object[key]; else object[key] = value;
}
function iban(country, length, seed = '9') {
  const bban = seed.repeat(length - 4).slice(0, length - 4);
  let mod = 0;
  for (const c of bban + country + '00') for (const n of /[A-Z]/.test(c) ? String(c.charCodeAt(0) - 55) : c) mod = (mod * 10 + Number(n)) % 97;
  return country + String(98 - mod).padStart(2, '0') + bban;
}
function signoff(input, actor = 'REVIEW_OT') {
  return { actor_id: actor, status: 'APPROVED', signed_at: input.decision_at, line_id: input.row.line_id, row_version: input.row.row_version };
}
function bank(input, country = 'GB') {
  const lengths = { GB: 22, IE: 22, DE: 22, FR: 27, NL: 18 };
  input.bank_change.changed = true;
  input.bank_change.verification_status = 'VERIFIED';
  input.bank_change.iban = iban(country, lengths[country]);
  input.bank_change.verifiers = ['VERIFY_A', 'VERIFY_B'].map((actor, i) => ({ ...signoff(input, actor), reference: 'REF_' + i }));
  return input;
}
// Authored here, independent of either fixture set.
function clean(i = 0) {
  const month = String(i % 12 + 1).padStart(2, '0'), period = '2026-' + month;
  const prior = i % 12 === 0 ? '2025-12' : '2026-' + String(i % 12).padStart(2, '0');
  const employee = 'WORKER_' + i, gross = 180000 + i * 7231;
  const input = {
    channel: require('../lib/channels').list()[i % require('../lib/channels').list().length],
    decision_at: period + '-20T12:00:00Z',
    row: { line_id: 'SMOKE_LINE_' + i, employee_id: employee, pay_period: period, pay_date: period + '-28', line_type: i % 2 ? 'BONUS' : 'REGULAR', currency: 'GBP', gross_minor: gross, row_version: i + 1, preparer_id: 'PREPARER', prepared_at: period + '-19T09:00:00Z', notes: null, payslip_message: '' },
    employee_register: { employee_id: employee, status: 'ACTIVE', employment_type: i % 3 === 1 ? 'SALARIED' : 'HOURLY', starter: false },
    prior_pay: { employee_id: employee, pay_period: prior, gross_minor: gross },
    timesheet: { employee_id: employee, pay_period: period, present: i % 3 !== 1, regular_minutes: 8400 + i * 60, overtime_minutes: 120 },
    punch_summary: { employee_id: employee, pay_period: period, missing_count: i % 3 === 1 ? null : 0 },
    bank_change: { employee_id: employee, changed: false, verification_status: null, iban: null, verifiers: [] },
    overtime_policy: { cap_minutes: 120 },
    payroll_system: { employee_id: employee, pay_period: period, tax_code_valid: true },
    signoffs: { final: null, overtime: null }, seen_lines: { line_ids: [], keys: [] }
  };
  input.signoffs.final = signoff(input, 'REVIEW_FINAL');
  if (i % 4 === 1) { input.employee_register.starter = true; input.prior_pay.gross_minor = null; }
  if (i % 4 === 2) { input.timesheet.overtime_minutes = 180; input.signoffs.overtime = signoff(input); }
  if (i % 4 === 3) bank(input, ['DE', 'IE', 'FR', 'NL', 'GB'][i % 5]);
  return input;
}
module.exports = { clean, clone, set, signoff, bank, iban };
