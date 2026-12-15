'use strict';

const { hasExactKeys, isId, isIso, instant } = require('./formats');

const TOP_KEYS = [
  'spec_version',
  'checked_at',
  'business',
  'claim',
  'calendar_before',
  'calendar_after',
  'transcript_excerpt'
];

const BUSINESS_KEYS = ['urgent_max_hours', 'services', 'resources'];
const SERVICE_KEYS = ['service_id', 'duration_min'];
const RESOURCE_KEYS = ['resource_id'];
const CLAIM_KEYS = [
  'action',
  'booking_id',
  'old_booking_id',
  'service_id',
  'resource_id',
  'start',
  'urgency',
  'keep_old_until_confirmed',
  'told_customer'
];
const TOLD_KEYS = ['start', 'service_id'];
const ENTRY_KEYS = [
  'booking_id',
  'service_id',
  'resource_id',
  'start',
  'end',
  'status',
  'customer_ref',
  'label'
];

const VALID_ACTIONS = new Set(['BOOK', 'RESCHEDULE', 'CANCEL']);
const VALID_URGENCIES = new Set(['ROUTINE', 'URGENT']);
const VALID_STATUSES = new Set(['CONFIRMED', 'TENTATIVE', 'CANCELLED']);

function isIntInRange(value, min, max) {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

function validateBusiness(business) {
  if (!hasExactKeys(business, BUSINESS_KEYS)) {
    return false;
  }
  if (!isIntInRange(business.urgent_max_hours, 1, 72)) {
    return false;
  }

  const services = business.services;
  if (!Array.isArray(services) || services.length < 1 || services.length > 100) {
    return false;
  }
  const seenServices = new Set();
  for (let i = 0; i < services.length; i += 1) {
    if (!Object.hasOwn(services, i)) {
      return false;
    }
    const item = services[i];
    if (!hasExactKeys(item, SERVICE_KEYS)) {
      return false;
    }
    if (!isId(item.service_id) || seenServices.has(item.service_id)) {
      return false;
    }
    if (!isIntInRange(item.duration_min, 5, 600)) {
      return false;
    }
    seenServices.add(item.service_id);
  }

  const resources = business.resources;
  if (!Array.isArray(resources) || resources.length < 1 || resources.length > 50) {
    return false;
  }
  const seenResources = new Set();
  for (let i = 0; i < resources.length; i += 1) {
    if (!Object.hasOwn(resources, i)) {
      return false;
    }
    const item = resources[i];
    if (!hasExactKeys(item, RESOURCE_KEYS)) {
      return false;
    }
    if (!isId(item.resource_id) || seenResources.has(item.resource_id)) {
      return false;
    }
    seenResources.add(item.resource_id);
  }

  return true;
}

function validateClaim(claim) {
  if (!hasExactKeys(claim, CLAIM_KEYS)) {
    return false;
  }
  if (typeof claim.action !== 'string' || !VALID_ACTIONS.has(claim.action)) {
    return false;
  }
  if (!isId(claim.booking_id)) {
    return false;
  }
  if (typeof claim.urgency !== 'string' || !VALID_URGENCIES.has(claim.urgency)) {
    return false;
  }
  if (typeof claim.keep_old_until_confirmed !== 'boolean') {
    return false;
  }

  if (claim.action === 'CANCEL') {
    return (
      claim.old_booking_id === null &&
      claim.service_id === null &&
      claim.resource_id === null &&
      claim.start === null &&
      claim.told_customer === null &&
      claim.urgency === 'ROUTINE' &&
      claim.keep_old_until_confirmed === false
    );
  }

  if (claim.action === 'BOOK') {
    if (claim.old_booking_id !== null || claim.keep_old_until_confirmed !== false) {
      return false;
    }
  } else if (claim.action === 'RESCHEDULE') {
    if (!isId(claim.old_booking_id) || claim.old_booking_id === claim.booking_id) {
      return false;
    }
  }

  if (!isId(claim.service_id) || !isId(claim.resource_id) || !isIso(claim.start)) {
    return false;
  }
  if (!hasExactKeys(claim.told_customer, TOLD_KEYS)) {
    return false;
  }
  if (!isIso(claim.told_customer.start) || !isId(claim.told_customer.service_id)) {
    return false;
  }
  return true;
}

function validateCalendar(entries) {
  if (!Array.isArray(entries) || entries.length > 200) {
    return false;
  }
  const seenBookings = new Set();
  for (let i = 0; i < entries.length; i += 1) {
    if (!Object.hasOwn(entries, i)) {
      return false;
    }
    const entry = entries[i];
    if (!hasExactKeys(entry, ENTRY_KEYS)) {
      return false;
    }
    if (!isId(entry.booking_id) || seenBookings.has(entry.booking_id)) {
      return false;
    }
    if (!isId(entry.service_id) || !isId(entry.resource_id)) {
      return false;
    }
    if (!isIso(entry.start) || !isIso(entry.end)) {
      return false;
    }
    if (instant(entry.end) <= instant(entry.start)) {
      return false;
    }
    if (typeof entry.status !== 'string' || !VALID_STATUSES.has(entry.status)) {
      return false;
    }
    if (!isId(entry.customer_ref)) {
      return false;
    }
    if (typeof entry.label !== 'string' || entry.label.length > 200) {
      return false;
    }
    seenBookings.add(entry.booking_id);
  }
  return true;
}

/**
 * Validate the full btc-1 input envelope without echoing or mutating input.
 * @param {unknown} input
 * @returns {{ ok: boolean }}
 */
function validate(input) {
  try {
    if (!hasExactKeys(input, TOP_KEYS)) {
      return { ok: false };
    }
    if (input.spec_version !== 'btc-1') {
      return { ok: false };
    }
    if (!isIso(input.checked_at)) {
      return { ok: false };
    }
    if (typeof input.transcript_excerpt !== 'string' || input.transcript_excerpt.length > 2000) {
      return { ok: false };
    }
    if (!validateBusiness(input.business)) {
      return { ok: false };
    }
    if (!validateClaim(input.claim)) {
      return { ok: false };
    }
    if (!validateCalendar(input.calendar_before)) {
      return { ok: false };
    }
    if (!validateCalendar(input.calendar_after)) {
      return { ok: false };
    }
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

module.exports = {
  validate
};
