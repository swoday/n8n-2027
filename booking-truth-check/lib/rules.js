'use strict';

const { instant } = require('./formats');

const ENTRY_FIELDS = [
  'booking_id',
  'service_id',
  'resource_id',
  'start',
  'end',
  'status',
  'customer_ref',
  'label'
];

const REASON_CODES = Object.freeze(new Set([
  'BOOKING_MISSING',
  'BOOKING_NOT_NEW',
  'CANCEL_NOT_APPLIED',
  'CANCEL_TARGET_UNKNOWN',
  'COLLATERAL_CHANGE',
  'DOUBLE_BOOKED',
  'DURATION_MISMATCH',
  'INPUT_INVALID',
  'OLD_BOOKING_UNKNOWN',
  'OLD_SLOT_NOT_RELEASED',
  'OLD_SLOT_RELEASED_EARLY',
  'PAST_START',
  'PAUSED',
  'RESOURCE_MISMATCH',
  'RESOURCE_UNKNOWN',
  'SERVICE_MISMATCH',
  'SERVICE_UNKNOWN',
  'START_MISMATCH',
  'TOLD_MISMATCH',
  'URGENT_DELAYED'
]));

function isActive(entry) {
  return entry.status === 'CONFIRMED' || entry.status === 'TENTATIVE';
}

function indexByBookingId(entries) {
  const map = new Map();
  for (let i = 0; i < entries.length; i += 1) {
    map.set(entries[i].booking_id, entries[i]);
  }
  return map;
}

/**
 * Evaluate common rules 1-12 for BOOK and RESCHEDULE on validated input.
 * @param {object} input
 * @returns {string[]}
 */
function commonReasons(input) {
  const reasons = [];
  const { business, claim, calendar_before: before, calendar_after: after, checked_at } = input;

  const serviceDurations = new Map();
  for (let i = 0; i < business.services.length; i += 1) {
    serviceDurations.set(business.services[i].service_id, business.services[i].duration_min);
  }
  const knownResources = new Set();
  for (let i = 0; i < business.resources.length; i += 1) {
    knownResources.add(business.resources[i].resource_id);
  }

  const beforeById = indexByBookingId(before);
  const afterById = indexByBookingId(after);

  const claimStartEpoch = instant(claim.start);
  const checkedAtEpoch = instant(checked_at);
  const toldStartEpoch = instant(claim.told_customer.start);

  // 1. SERVICE_UNKNOWN
  const knownDuration = serviceDurations.get(claim.service_id);
  if (knownDuration === undefined) {
    reasons.push('SERVICE_UNKNOWN');
  }

  // 2. RESOURCE_UNKNOWN
  if (!knownResources.has(claim.resource_id)) {
    reasons.push('RESOURCE_UNKNOWN');
  }

  // 3. PAST_START
  if (claimStartEpoch < checkedAtEpoch) {
    reasons.push('PAST_START');
  }

  // 4. TOLD_MISMATCH
  if (toldStartEpoch !== claimStartEpoch || claim.told_customer.service_id !== claim.service_id) {
    reasons.push('TOLD_MISMATCH');
  }

  // 5. URGENT_DELAYED
  if (claim.urgency === 'URGENT' && claimStartEpoch > checkedAtEpoch + business.urgent_max_hours * 3600) {
    reasons.push('URGENT_DELAYED');
  }

  // 6. BOOKING_NOT_NEW
  if (beforeById.has(claim.booking_id)) {
    reasons.push('BOOKING_NOT_NEW');
  }

  // 7. BOOKING_MISSING (skips rules 8-12 when fired)
  const bEntry = afterById.get(claim.booking_id);
  if (!bEntry || bEntry.status !== 'CONFIRMED') {
    reasons.push('BOOKING_MISSING');
    return reasons;
  }

  const bStartEpoch = instant(bEntry.start);
  const bEndEpoch = instant(bEntry.end);

  // 8. START_MISMATCH
  if (bStartEpoch !== claimStartEpoch) {
    reasons.push('START_MISMATCH');
  }

  // 9. SERVICE_MISMATCH
  if (bEntry.service_id !== claim.service_id) {
    reasons.push('SERVICE_MISMATCH');
  }

  // 10. RESOURCE_MISMATCH
  if (bEntry.resource_id !== claim.resource_id) {
    reasons.push('RESOURCE_MISMATCH');
  }

  // 11. DURATION_MISMATCH (only when claim.service_id is known)
  if (knownDuration !== undefined && bEndEpoch - bStartEpoch !== knownDuration * 60) {
    reasons.push('DURATION_MISMATCH');
  }

  // 12. DOUBLE_BOOKED
  for (let i = 0; i < after.length; i += 1) {
    const xEntry = after[i];
    if (xEntry.booking_id === claim.booking_id) {
      continue;
    }
    if (claim.action === 'RESCHEDULE' && xEntry.booking_id === claim.old_booking_id) {
      continue;
    }
    if (xEntry.resource_id !== bEntry.resource_id || !isActive(xEntry)) {
      continue;
    }
    const xStartEpoch = instant(xEntry.start);
    const xEndEpoch = instant(xEntry.end);
    if (xStartEpoch < bEndEpoch && bStartEpoch < xEndEpoch) {
      reasons.push('DOUBLE_BOOKED');
      break;
    }
  }

  return reasons;
}

/**
 * Evaluate RESCHEDULE-only rules 13-14 on validated input.
 * @param {object} input
 * @returns {string[]}
 */
function rescheduleReasons(input) {
  const reasons = [];
  const { claim, calendar_before: before, calendar_after: after } = input;
  const beforeById = indexByBookingId(before);
  const afterById = indexByBookingId(after);

  // 13. OLD_BOOKING_UNKNOWN
  const oldBefore = beforeById.get(claim.old_booking_id);
  if (!oldBefore || oldBefore.status !== 'CONFIRMED') {
    reasons.push('OLD_BOOKING_UNKNOWN');
  }

  // 14. OLD_SLOT_NOT_RELEASED / OLD_SLOT_RELEASED_EARLY
  const bEntry = afterById.get(claim.booking_id);
  const oEntry = afterById.get(claim.old_booking_id);
  const newConfirmed = Boolean(bEntry && bEntry.status === 'CONFIRMED');
  const oldActive = Boolean(oEntry && isActive(oEntry));

  if (newConfirmed && oldActive) {
    reasons.push('OLD_SLOT_NOT_RELEASED');
  }
  if (claim.keep_old_until_confirmed === true && !newConfirmed && !oldActive) {
    reasons.push('OLD_SLOT_RELEASED_EARLY');
  }

  return reasons;
}

/**
 * Evaluate CANCEL-only rules 15-16 on validated input.
 * @param {object} input
 * @returns {string[]}
 */
function cancelReasons(input) {
  const reasons = [];
  const { claim, calendar_before: before, calendar_after: after } = input;
  const beforeById = indexByBookingId(before);
  const afterById = indexByBookingId(after);

  // 15. CANCEL_TARGET_UNKNOWN
  const targetBefore = beforeById.get(claim.booking_id);
  if (!targetBefore || !isActive(targetBefore)) {
    reasons.push('CANCEL_TARGET_UNKNOWN');
  }

  // 16. CANCEL_NOT_APPLIED
  const bEntry = afterById.get(claim.booking_id);
  if (bEntry && isActive(bEntry)) {
    reasons.push('CANCEL_NOT_APPLIED');
  }

  return reasons;
}

/**
 * Evaluate rule 17 (COLLATERAL_CHANGE) across all actions on validated input.
 * @param {object} input
 * @returns {string[]}
 */
function collateralReasons(input) {
  const { claim, calendar_before: before, calendar_after: after } = input;
  const excluded = new Set([claim.booking_id]);
  if (claim.action === 'RESCHEDULE') {
    excluded.add(claim.old_booking_id);
  }

  const beforeById = indexByBookingId(before);
  const afterById = indexByBookingId(after);
  const allIds = new Set();

  for (const id of beforeById.keys()) {
    if (!excluded.has(id)) {
      allIds.add(id);
    }
  }
  for (const id of afterById.keys()) {
    if (!excluded.has(id)) {
      allIds.add(id);
    }
  }

  for (const id of allIds) {
    const b = beforeById.get(id);
    const a = afterById.get(id);
    if (!b || !a) {
      return ['COLLATERAL_CHANGE'];
    }
    for (let i = 0; i < ENTRY_FIELDS.length; i += 1) {
      const field = ENTRY_FIELDS[i];
      if (b[field] !== a[field]) {
        return ['COLLATERAL_CHANGE'];
      }
    }
  }

  return [];
}

module.exports = {
  REASON_CODES,
  commonReasons,
  rescheduleReasons,
  cancelReasons,
  collateralReasons
};
