'use strict';

const BOOKING_REF_REGEX = /\b(ALD-\d{4})\b/i;
const UK_POSTCODE_REGEX = /\b([A-Z]{1,2}\d{1,2}[A-Z]?\s*\d[A-Z]{2})\b/i;

function normalizeBookingRef(ref) {
  if (typeof ref !== 'string') return null;
  const cleaned = ref.trim().toUpperCase();
  return /^ALD-\d{4}$/.test(cleaned) ? cleaned : null;
}

function normalizePostcode(postcode) {
  if (typeof postcode !== 'string') return null;
  const compact = postcode.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{1,2}\d{1,2}[A-Z]?\d[A-Z]{2}$/.test(compact)) {
    return null;
  }
  const outward = compact.slice(0, -3);
  const inward = compact.slice(-3);
  return `${outward} ${inward}`;
}

function extractBookingIdentifiers(subject, body) {
  const combined = `${subject || ''} ${body || ''}`;
  const refMatch = combined.match(BOOKING_REF_REGEX);
  const pcMatch = combined.match(UK_POSTCODE_REGEX);

  return {
    ref: refMatch ? normalizeBookingRef(refMatch[1]) : null,
    postcode: pcMatch ? normalizePostcode(pcMatch[1]) : null
  };
}

function verifyBooking(ref, postcode, rows) {
  const normRef = normalizeBookingRef(ref);
  const normPc = normalizePostcode(postcode);

  if (!normRef || !normPc) {
    return {
      verified: false,
      reason: 'missing_identifiers'
    };
  }

  if (!Array.isArray(rows)) {
    return {
      verified: false,
      reason: 'booking_store_unavailable'
    };
  }

  const refMatches = rows.filter(
    (row) => row && normalizeBookingRef(row.booking_ref) === normRef
  );

  if (refMatches.length === 0) {
    return {
      verified: false,
      reason: 'not_found'
    };
  }

  if (refMatches.length > 1) {
    return {
      verified: false,
      reason: 'duplicate_booking_ref'
    };
  }

  const row = refMatches[0];
  const rowPc = normalizePostcode(row.postcode);
  if (rowPc !== normPc) {
    return {
      verified: false,
      reason: 'postcode_mismatch'
    };
  }

  return {
    verified: true,
    row: {
      booking_ref: normRef,
      postcode: rowPc,
      status: row.status,
      booked_slot: row.booked_slot ?? null
    }
  };
}

module.exports = {
  normalizeBookingRef,
  normalizePostcode,
  extractBookingIdentifiers,
  verifyBooking
};
