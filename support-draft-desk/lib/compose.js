'use strict';

function composeDraft(faqEntry, verifiedRow = null) {
  if (!faqEntry || typeof faqEntry.id !== 'string' || typeof faqEntry.answer !== 'string') {
    throw new Error('composeDraft requires a valid faqEntry with id and answer');
  }

  const citation = `[FAQ: ${faqEntry.id}]`;

  if (faqEntry.id === 'F12') {
    if (!verifiedRow || !verifiedRow.booking_ref || !verifiedRow.postcode || !verifiedRow.status) {
      throw new Error('composeDraft for F12 requires a verified booking row');
    }
    const slotText = verifiedRow.booked_slot
      ? verifiedRow.booked_slot
      : 'no scheduled slot';
    const body = `${faqEntry.answer} Booking ${verifiedRow.booking_ref} (${verifiedRow.postcode}) status: ${verifiedRow.status}. The booking record currently lists: ${slotText}. ${citation}`;
    return {
      faq_id: faqEntry.id,
      faq_version: faqEntry.version || '2026-11-30',
      citation,
      booking_ref: verifiedRow.booking_ref,
      body
    };
  }

  const body = `${faqEntry.answer} ${citation}`;
  return {
    faq_id: faqEntry.id,
    faq_version: faqEntry.version || '2026-11-30',
    citation,
    booking_ref: null,
    body
  };
}

module.exports = {
  composeDraft
};
