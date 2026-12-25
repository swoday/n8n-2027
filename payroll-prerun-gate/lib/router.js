'use strict';
function accumulate(findings) { const reasons = [...new Set(findings)].sort(); return { status: reasons.length ? 'HOLD_PAYROLL_REVIEW' : 'READY_FOR_PAYROLL_SUBMIT', reasons }; }
module.exports = { accumulate };
