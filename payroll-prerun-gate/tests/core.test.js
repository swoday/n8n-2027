'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { clean, set, bank, signoff } = require('./helpers');
const E = require('../lib/engine'), channels = require('../lib/channels');
const run = input => E.run(input, { gateEnabled: true, runRef: 'TEST' });
const one = (path, value) => x => set(x, path, value);
const specs = {
  ASSERTED_RESULT: one('row.status', { free: 'release' }),
  BANK_CHANGED_INVALID: one('bank_change.changed', null), BANK_CHANGE_MISSING: one('bank_change', null),
  BANK_NOT_VERIFIED: x => { bank(x); x.bank_change.verification_status = 'pending'; },
  BANK_REFERENCES_NOT_DISTINCT: x => { bank(x); x.bank_change.verifiers[1].reference = 'REF_0'; },
  BANK_REFERENCE_INVALID: x => { bank(x); x.bank_change.verifiers[0].reference = ''; },
  BANK_SIGNOFF_NOT_APPROVED: x => { bank(x); x.bank_change.verifiers[0].status = 'pending'; },
  BANK_VERIFIERS_INVALID: one('bank_change.verifiers', undefined), CHANNEL_INVALID: one('channel', 'OTHER'),
  CURRENCY_INVALID: one('row.currency', 'USD'), CURRENT_GROSS_INVALID: one('row.gross_minor', '180000'),
  DECISION_AT_INVALID: one('decision_at', '2026-02-30T12:00:00Z'), DUPLICATE_LINE_ID: x => x.seen_lines.line_ids.push(x.row.line_id),
  DUPLICATE_PAY_LINE: x => x.seen_lines.keys.push({ employee_id: x.row.employee_id.toLowerCase(), pay_period: x.row.pay_period, line_type: x.row.line_type }),
  EMPLOYEE_ID_INVALID: one('row.employee_id', 'ＥMP'), EMPLOYEE_MISMATCH: one('employee_register.employee_id', 'OTHER'),
  EMPLOYEE_NOT_ACTIVE: one('employee_register.status', 'LEAVER'), EMPLOYEE_REGISTER_MISSING: one('employee_register', null),
  EMPLOYMENT_TYPE_INVALID: one('employee_register.employment_type', 'unknown'), FINAL_NOT_APPROVED: one('signoffs.final.status', 'pending'),
  FINAL_SIGNOFF_MISSING: one('signoffs.final', null), FREE_TEXT_PRESENT: one('row.notes', 'Ordinary review note'),
  GROSS_VARIANCE: one('row.gross_minor', 0), IBAN_CHECKSUM_INVALID: x => { bank(x); x.bank_change.iban = 'GB00' + x.bank_change.iban.slice(4); },
  IBAN_COUNTRY_UNSUPPORTED: x => { bank(x); x.bank_change.iban = 'ZZ00AAAA'; },
  IBAN_FORMAT_INVALID: one('bank_change.iban', undefined), IBAN_LENGTH_INVALID: x => { bank(x); x.bank_change.iban += '0'; },
  INPUT_NOT_OBJECT: () => null, LINE_ID_INVALID: one('row.line_id', ''), LINE_TYPE_INVALID: one('row.line_type', 'OTHER'),
  MISSING_PUNCHES: one('punch_summary.missing_count', 1), OT_NOT_APPROVED: x => { x.signoffs.overtime = signoff(x); x.signoffs.overtime.status = 'pending'; },
  OT_SIGNOFF_INVALID: one('signoffs.overtime', undefined), OVERTIME_CAP_INVALID: one('overtime_policy.cap_minutes', -1),
  OVERTIME_MINUTES_INVALID: one('timesheet.overtime_minutes', false), OVERTIME_POLICY_MISSING: one('overtime_policy', []),
  OVERTIME_SIGNOFF_REQUIRED: one('timesheet.overtime_minutes', 121), PAYROLL_SYSTEM_MISSING: one('payroll_system', null),
  PAY_DATE_BEFORE_DECISION: one('row.pay_date', '2026-01-19'), PAY_DATE_INVALID: one('row.pay_date', '2026-02-29'),
  PAY_DATE_OUTSIDE_PERIOD: one('row.pay_date', '2026-02-01'), PAY_PERIOD_INVALID: one('row.pay_period', '2026-13'),
  PREPARED_AFTER_DECISION: x => { x.row.prepared_at = '2026-01-21T00:00:00Z'; x.signoffs.final.signed_at = 'bad'; },
  PREPARED_AT_INVALID: one('row.prepared_at', '2026-02-30T00:00:00Z'), PREPARER_ID_INVALID: one('row.preparer_id', '0bad'),
  PRIOR_GROSS_INVALID: one('prior_pay.gross_minor', undefined), PRIOR_PAY_MISSING: one('prior_pay', 1),
  PRIOR_REQUIRED: one('prior_pay.gross_minor', null), PUNCH_COUNT_INVALID: one('punch_summary.missing_count', null),
  PUNCH_SUMMARY_MISSING: one('punch_summary', null), REGISTER_ID_INVALID: one('employee_register.employee_id', false),
  REGISTER_STATUS_INVALID: one('employee_register.status', 'active'), REGULAR_MINUTES_INVALID: one('timesheet.regular_minutes', -1),
  ROLE_COLLISION: one('signoffs.final.actor_id', ' preparer '), ROW_MISSING: one('row', null), ROW_VERSION_INVALID: one('row.row_version', 0),
  SEEN_LINES_MISSING: one('seen_lines', null), SEEN_REGISTER_INVALID: one('seen_lines.line_ids', [null]),
  SELF_APPROVAL: x => { x.row.preparer_id = ' worker_0 '; }, SIGNOFFS_MISSING: one('signoffs', null),
  SIGNOFF_AFTER_DECISION: one('signoffs.final.signed_at', '2026-01-20T12:00:01Z'), SIGNOFF_ID_INVALID: one('signoffs.final.actor_id', '😀'),
  SIGNOFF_LINE_INVALID: one('signoffs.final.line_id', undefined), SIGNOFF_LINE_MISMATCH: one('signoffs.final.line_id', 'OTHER'),
  SIGNOFF_NOT_AFTER_PREPARED: x => { x.signoffs.final.signed_at = x.row.prepared_at; }, SIGNOFF_TIME_INVALID: one('signoffs.final.signed_at', 'bad'),
  SIGNOFF_VERSION_INVALID: one('signoffs.final.row_version', '1'), SIGNOFF_VERSION_MISMATCH: one('signoffs.final.row_version', 2),
  SOURCE_ID_INVALID: one('timesheet.employee_id', ''), SOURCE_MISMATCH: one('timesheet.employee_id', 'OTHER'),
  SOURCE_PERIOD_INVALID: one('timesheet.pay_period', '2026-13'), STARTER_INVALID: one('employee_register.starter', 'true'),
  TAX_CODE_NOT_VALID: one('payroll_system.tax_code_valid', false), TEXT_FIELD_INVALID: one('row.notes', undefined),
  TIMESHEET_MISSING: one('timesheet.present', false), TIMESHEET_PRESENT_INVALID: one('timesheet.present', null),
  UNCHANGED_BANK_DATA: one('bank_change.verification_status', 'VERIFIED'), UNKNOWN_KEY: x => { x.timesheet.extra = 0; }
};
// This case necessarily accumulates the independent invalid sign-off time.
const expectedExtras = { PREPARED_AFTER_DECISION: ['SIGNOFF_TIME_INVALID'] };
for (const [reason, mutate] of Object.entries(specs)) test('exact reason from clean base: ' + reason, () => {
  let x = clean(); const replacement = mutate(x); if (reason === 'INPUT_NOT_OBJECT') x = replacement;
  assert.deepEqual(run(x).reasons, [reason, ...(expectedExtras[reason] || [])].sort());
});
test('all reason codes have exact tests including wrapper-only reasons', () => {
  const only = ['AUDIT_FAILED','CONFIG_INVALID','ENGINE_ERROR','INPUT_PARSE_ERROR','KILL_SWITCH','OUTPUT_INVALID'];
  assert.deepEqual([...Object.keys(specs), ...only].sort(), require('../SCHEMA.json').$defs.ReasonCode.enum);
});
for (let i = 0; i < 12; i++) for (const channel of channels.list()) test('clean base ' + i + ' through ' + channel, () => {
  const x = clean(i); x.channel = channel; assert.deepEqual(run(x).reasons, []);
});
for (const [reason, mutate] of Object.entries(specs)) if (!['CHANNEL_INVALID','INPUT_NOT_OBJECT'].includes(reason)) for (const channel of channels.list()) test('risk ' + reason + ' through ' + channel, () => {
  const x = clean(); x.channel = channel; mutate(x); const d = run(x);
  assert.equal(d.status, 'HOLD_PAYROLL_REVIEW'); assert.deepEqual(d.reasons, [reason, ...(expectedExtras[reason] || [])].sort()); assert.ok(d.card);
});
module.exports = { specs };
