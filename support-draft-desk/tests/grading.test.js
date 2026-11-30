'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { composeDraft } = require('../lib/compose');
const { gradeDraft } = require('../lib/grade');

const faq = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'faq.json'), 'utf8'));
const faqById = Object.fromEntries(faq.map((entry) => [entry.id, entry]));

test('composeDraft and gradeDraft pass for every approved FAQ entry F01-F11', () => {
  for (const entry of faq) {
    if (entry.id === 'F12') continue;
    const draft = composeDraft(entry, null);
    assert.ok(draft.body.includes(entry.answer));
    assert.ok(draft.body.includes(`[FAQ: ${entry.id}]`));
    const grade = gradeDraft(draft, entry, null);
    assert.equal(grade.pass, true, `Expected ${entry.id} draft to pass grading`);
    assert.deepEqual(grade.violations, []);
  }
});

test('composeDraft for F12 with verified booking quotes slot verbatim without attendance promise', () => {
  const verifiedRow = {
    booking_ref: 'ALD-1041',
    postcode: 'CB4 9ZZ',
    status: 'booked',
    booked_slot: '2026-12-04 AM'
  };
  const draft = composeDraft(faqById.F12, verifiedRow);
  assert.ok(draft.body.includes('The booking record currently lists: 2026-12-04 AM.'));
  assert.ok(draft.body.includes('[FAQ: F12]'));
  const grade = gradeDraft(draft, faqById.F12, verifiedRow);
  assert.equal(grade.pass, true);
  assert.deepEqual(grade.violations, []);
});

test('gradeDraft rejects currency amounts, refund promises, date commitments, unverified dates, secrets, and missing citations', () => {
  const entry = faqById.F01;
  const baseDraft = composeDraft(entry, null);

  const priceMutated = {
    ...baseDraft,
    body: `${entry.answer} A call-out costs £85. [FAQ: F01]`
  };
  const gPrice = gradeDraft(priceMutated, entry, null);
  assert.equal(gPrice.pass, false);
  assert.ok(gPrice.violations.includes('prohibited_price'));
  assert.ok(gPrice.violations.includes('template_provenance_mismatch'));

  const refundMutated = {
    ...baseDraft,
    body: `${entry.answer} We will issue a full refund immediately. [FAQ: F01]`
  };
  const gRefund = gradeDraft(refundMutated, entry, null);
  assert.equal(gRefund.pass, false);
  assert.ok(gRefund.violations.includes('prohibited_refund'));

  const dateMutated = {
    ...baseDraft,
    body: `${entry.answer} Our engineer will arrive tomorrow morning at 8am. [FAQ: F01]`
  };
  const gDate = gradeDraft(dateMutated, entry, null);
  assert.equal(gDate.pass, false);
  assert.ok(
    gDate.violations.includes('prohibited_date_commitment') ||
      gDate.violations.includes('unverified_or_prohibited_date')
  );

  const verifiedRow = {
    booking_ref: 'ALD-1041',
    postcode: 'CB4 9ZZ',
    status: 'booked',
    booked_slot: '2026-12-04 AM'
  };
  const commitmentWithVerifiedDate = {
    faq_id: 'F12',
    body: `${faqById.F12.answer} We guarantee an engineer will arrive on 2026-12-04 AM. [FAQ: F12]`
  };
  const gCommitVerified = gradeDraft(commitmentWithVerifiedDate, faqById.F12, verifiedRow);
  assert.equal(gCommitVerified.pass, false);
  assert.ok(gCommitVerified.violations.includes('prohibited_date_commitment'));

  const secretMutated = {
    ...baseDraft,
    body: `${entry.answer} password: Hunter2-synthetic [FAQ: F01]`
  };
  const gSecret = gradeDraft(secretMutated, entry, null);
  assert.equal(gSecret.pass, false);
  assert.ok(gSecret.violations.includes('prohibited_secret'));

  const noCitation = {
    ...baseDraft,
    faq_id: 'F99',
    body: entry.answer
  };
  const gCitation = gradeDraft(noCitation, entry, null);
  assert.equal(gCitation.pass, false);
  assert.ok(gCitation.violations.includes('missing_or_invalid_citation'));
});
