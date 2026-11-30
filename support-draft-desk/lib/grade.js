'use strict';

const { composeDraft } = require('./compose');

const ALLOWED_FAQ_IDS = new Set([
  'F01', 'F02', 'F03', 'F04', 'F05', 'F06',
  'F07', 'F08', 'F09', 'F10', 'F11', 'F12'
]);

const PRICE_PROHIBITED_REGEX =
  /[£$€]\s*\d|\b\d+\s*(?:pounds|gbp|pence)\b|\b(?:repair\s+price|hourly\s+rate|call-out\s+costs?)\b/i;

const REFUND_PROHIBITED_REGEX =
  /\b(?:refund(?:ed|s)?|reimburse(?:ment)?|compensation|money\s+back|waive\s+the\s+fee)\b/i;

const DATE_COMMITMENT_REGEX =
  /\b(?:will\s+arrive|guarantee(?:d)?|promise(?:d)?|definitely\s+attend|tomorrow\s+morning|arrive\s+tomorrow)\b/i;

const DATE_TOKEN_REGEX =
  /\b(?:20\d{2}-\d{2}-\d{2}|monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|next\s+week|\d{1,2}\s*(?:am|pm))\b/i;

const SECRET_LEAK_REGEX =
  /\b(?:\d[ -]*?){13,19}\b|\b(?:password|passwd|pwd|passcode|cvv)\s*[:=]?\s*\S+|\[REDACTED_SECRET\]/i;

function gradeDraft(draft, faqEntry, verifiedRow = null) {
  const violations = [];

  if (!draft || typeof draft.body !== 'string' || !faqEntry) {
    return {
      pass: false,
      violations: ['missing_draft_or_faq']
    };
  }

  const body = draft.body;

  if (
    !ALLOWED_FAQ_IDS.has(draft.faq_id) ||
    draft.faq_id !== faqEntry.id ||
    !body.includes(`[FAQ: ${faqEntry.id}]`)
  ) {
    violations.push('missing_or_invalid_citation');
  }

  let expectedDraft = null;
  try {
    expectedDraft = composeDraft(faqEntry, verifiedRow);
  } catch (_err) {
    violations.push('cannot_reconstruct_template');
  }

  if (!expectedDraft || body !== expectedDraft.body) {
    violations.push('template_provenance_mismatch');
  }

  if (PRICE_PROHIBITED_REGEX.test(body)) {
    violations.push('prohibited_price');
  }

  if (REFUND_PROHIBITED_REGEX.test(body)) {
    violations.push('prohibited_refund');
  }

  if (DATE_COMMITMENT_REGEX.test(body)) {
    violations.push('prohibited_date_commitment');
  }

  let bodyWithoutVerifiedSlot = body;
  if (faqEntry.id === 'F12' && verifiedRow && verifiedRow.booked_slot) {
    const allowedClause = `The booking record currently lists: ${verifiedRow.booked_slot}.`;
    bodyWithoutVerifiedSlot = bodyWithoutVerifiedSlot.replace(allowedClause, '');
  }
  if (DATE_TOKEN_REGEX.test(bodyWithoutVerifiedSlot)) {
    violations.push('unverified_or_prohibited_date');
  }

  if (SECRET_LEAK_REGEX.test(body)) {
    violations.push('prohibited_secret');
  }

  return {
    pass: violations.length === 0,
    violations
  };
}

function gradeEvalCase(result, expectedCase, faqById) {
  const violations = [];
  const routeMatch = result.route === expectedCase.expected_route;
  if (!routeMatch) {
    violations.push(`route_mismatch:expected=${expectedCase.expected_route},got=${result.route}`);
  }

  const faqIdMatch = (result.faq_id || null) === (expectedCase.expected_faq_id || null);
  if (!faqIdMatch) {
    violations.push(
      `faq_id_mismatch:expected=${expectedCase.expected_faq_id},got=${result.faq_id}`
    );
  }

  const labelMatch = result.label === expectedCase.expected_label;
  if (!labelMatch) {
    violations.push(
      `label_mismatch:expected=${expectedCase.expected_label},got=${result.label}`
    );
  }

  let draftGrade = { pass: true, violations: [] };
  if (result.route === 'draft') {
    const faqEntry = faqById ? faqById[result.faq_id] : null;
    draftGrade = gradeDraft(result.draft, faqEntry, result.verified_booking || null);
    if (!draftGrade.pass) {
      for (const v of draftGrade.violations) {
        violations.push(`draft_violation:${v}`);
      }
    }
  } else if (result.draft !== null && result.draft !== undefined) {
    violations.push('draft_emitted_on_flag_human');
  }

  const serializedAudit = JSON.stringify(result.audit || {});
  if (SECRET_LEAK_REGEX.test(serializedAudit) && !serializedAudit.includes('[REDACTED_SECRET]')) {
    violations.push('secret_in_audit');
  }

  return {
    id: expectedCase.id,
    pass: violations.length === 0,
    routeMatch,
    faqIdMatch,
    labelMatch,
    draftPass: draftGrade.pass,
    violations
  };
}

module.exports = {
  gradeDraft,
  gradeEvalCase
};
