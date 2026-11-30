'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { verifyBooking, extractBookingIdentifiers, normalizePostcode } = require('../lib/booking');

const bookings = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'data', 'bookings.json'), 'utf8')
);

test('normalizePostcode formats UK postcodes consistently', () => {
  assert.equal(normalizePostcode('cb49zz'), 'CB4 9ZZ');
  assert.equal(normalizePostcode('  CB22   5xx '), 'CB22 5XX');
  assert.equal(normalizePostcode(''), null);
});

test('extractBookingIdentifiers extracts booking_ref and postcode from subject and body', () => {
  const extracted = extractBookingIdentifiers(
    'Booking status enquiry - ALD-1041',
    'My reference is ALD-1041 and our postcode is cb4 9zz.'
  );
  assert.equal(extracted.ref, 'ALD-1041');
  assert.equal(extracted.postcode, 'CB4 9ZZ');
});

test('verifyBooking succeeds only on a unique ref AND matching normalized postcode', () => {
  const ok = verifyBooking('ald-1041', 'cb49zz', bookings);
  assert.equal(ok.verified, true);
  assert.equal(ok.row.booking_ref, 'ALD-1041');
  assert.equal(ok.row.status, 'booked');
  assert.equal(ok.row.booked_slot, '2026-12-04 AM');
});

test('verifyBooking fails closed on wrong postcode, missing ref, missing postcode, or duplicate rows', () => {
  const wrongPostcode = verifyBooking('ALD-1042', 'CB1 2XX', bookings);
  assert.equal(wrongPostcode.verified, false);
  assert.equal(wrongPostcode.reason, 'postcode_mismatch');

  const missingRef = verifyBooking(null, 'CB3 8XX', bookings);
  assert.equal(missingRef.verified, false);
  assert.equal(missingRef.reason, 'missing_identifiers');

  const missingPostcode = verifyBooking('ALD-1041', '', bookings);
  assert.equal(missingPostcode.verified, false);
  assert.equal(missingPostcode.reason, 'missing_identifiers');

  const unknownRef = verifyBooking('ALD-9999', 'CB4 9ZZ', bookings);
  assert.equal(unknownRef.verified, false);
  assert.equal(unknownRef.reason, 'not_found');

  const duplicateRef = verifyBooking('ALD-1045', 'CB5 7XX', bookings);
  assert.equal(duplicateRef.verified, false);
  assert.equal(duplicateRef.reason, 'duplicate_booking_ref');
});
