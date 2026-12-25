'use strict';
const escape = value => String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const instruction = 'Nothing was submitted or paid. A person must check the pay line and decide whether to submit it; this applies to every row, READY included. READY means only every pinned check passed on the data supplied; the finance manager decides.';
function render(decision) {
  return { runRef: escape(decision.runRef), decision_at: decision.decision_at === null ? null : escape(decision.decision_at), status: escape(decision.status), reasons: Array.isArray(decision.reasons) ? decision.reasons.map(escape) : [], humanReviewInstruction: escape(instruction) };
}
module.exports = { render, escape };
