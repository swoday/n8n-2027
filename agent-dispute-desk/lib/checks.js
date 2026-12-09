'use strict';

const { isPlainObject, own, toMinor, isoMs, currency, token } = require('./formats');
const { resolveFamily, CHECKLISTS } = require('./family');

const nonblank = value => typeof value === 'string' && value.trim().length > 0;
const nonempty = value => typeof value === 'string' && value.length > 0;
const RECORD_NAMES = new Set(['mandate', 'agent_identity', 'confirmation', 'payment_auth', 'fulfilment', 'listing_snapshot', 'refund']);

function validateCase(input) {
  if (!isPlainObject(input)) return false;
  if (Object.hasOwn(input, 'records') && !isPlainObject(own(input, 'records'))) return false;
  const dispute = own(input, 'dispute');
  const order = own(input, 'order');
  if (!isPlainObject(dispute) || !isPlainObject(order)) return false;
  const items = own(order, 'items');
  return isoMs(own(input, 'as_of')) !== null &&
    nonempty(own(dispute, 'id')) && nonempty(own(order, 'id')) &&
    toMinor(own(dispute, 'amount')) !== null && toMinor(own(order, 'total')) !== null &&
    currency(own(dispute, 'currency')) !== null && currency(own(order, 'currency')) !== null &&
    isoMs(own(dispute, 'respond_by')) !== null && isoMs(own(order, 'created_at')) !== null &&
    Array.isArray(items) && items.length > 0 &&
    // Array holes are not item objects either.
    Array.from(items).every(isPlainObject);
}

function checkCase(input, settings) {
  const dispute = own(input, 'dispute');
  const order = own(input, 'order');
  const records = own(input, 'records');
  const mandate = own(records, 'mandate');
  const agent = own(records, 'agent_identity');
  const confirmation = own(records, 'confirmation');
  const auth = own(records, 'payment_auth');
  const delivery = own(records, 'fulfilment');
  const listing = own(records, 'listing_snapshot');
  const refund = own(records, 'refund');
  const { family, reasons } = resolveFamily(own(dispute, 'network'), own(dispute, 'reason_code'), own(dispute, 'claim'));
  const holds = [...reasons];
  const breaches = [];
  const created = isoMs(own(order, 'created_at'));
  const orderTotal = toMinor(own(order, 'total'));
  const amount = toMinor(own(dispute, 'amount'));
  const sameCurrency = currency(own(dispute, 'currency')) === currency(own(order, 'currency'));
  if (isoMs(own(dispute, 'respond_by')) - isoMs(own(input, 'as_of')) < settings.min_hours_to_deadline * 3600000) holds.push('DEADLINE_CLOSE');
  if (!['needs_response', 'warning_needs_response'].includes(token(own(dispute, 'status')))) holds.push('STATUS_NOT_OPEN');
  const message = own(dispute, 'customer_message');
  // Do not interpret, normalize, or copy customer text.
  if ((typeof message === 'string' && message.trim().length > 0) ||
      (Object.hasOwn(dispute, 'customer_message') && message !== null && typeof message !== 'string')) holds.push('CUSTOMER_TEXT');
  if (!sameCurrency) holds.push('CURRENCY_MISMATCH');
  if (sameCurrency && amount > orderTotal) holds.push('AMOUNT_OVER_ORDER');
  if (isPlainObject(refund)) {
    const refunded = toMinor(own(refund, 'refunded_amount'));
    if (refunded === null || refunded > 0) holds.push('ALREADY_REFUNDED');
  } else if (isPlainObject(records) && Object.hasOwn(records, 'refund') && refund !== null) {
    holds.push('ALREADY_REFUNDED');
  }
  if (isPlainObject(records) && Reflect.ownKeys(records).some(key => !RECORD_NAMES.has(key))) holds.push('UNKNOWN_RECORD');
  if (amount > toMinor(settings.max_pack_amount)) holds.push('HIGH_VALUE');

  const categories = own(mandate, 'categories');
  const expires = own(mandate, 'expires_at');
  const approved = isoMs(own(mandate, 'approved_at'));
  const limit = toMinor(own(mandate, 'max_amount'));
  const mandateCurrency = currency(own(mandate, 'currency'));
  const hasCategories = Array.isArray(categories) && categories.length > 0;
  const unclear = mandate !== null && mandate !== undefined && (
    !isPlainObject(mandate) || approved === null || limit === null || mandateCurrency === null ||
    mandateCurrency !== currency(own(order, 'currency')) ||
    (isPlainObject(mandate) && Object.hasOwn(mandate, 'categories') && categories !== null &&
      (!Array.isArray(categories) || !Array.from(categories).every(value => typeof value === 'string'))) ||
    (isPlainObject(mandate) && Object.hasOwn(mandate, 'expires_at') && expires !== null && isoMs(expires) === null) ||
    (hasCategories && own(order, 'items').some(item => !nonblank(own(item, 'category'))))
  );
  if (unclear) holds.push('MANDATE_UNCLEAR');
  if (isPlainObject(mandate) && !unclear) {
    if (orderTotal > limit) breaches.push('OVER_LIMIT');
    if (hasCategories) {
      const allowed = new Set(categories.map(token));
      if (own(order, 'items').some(item => !allowed.has(token(own(item, 'category'))))) breaches.push('CATEGORY_OUTSIDE');
    }
    if (isoMs(expires) !== null && created > isoMs(expires)) breaches.push('MANDATE_EXPIRED');
    if (approved > created) breaches.push('APPROVED_AFTER_ORDER');
  }

  const sentAt = isoMs(own(confirmation, 'sent_at'));
  const deliveredAt = isoMs(own(delivery, 'delivered_at'));
  const capturedAt = isoMs(own(listing, 'captured_at'));
  const present = {
    MANDATE: isPlainObject(mandate) && !unclear,
    AGENT_ID: isPlainObject(agent) && own(agent, 'signature_verified') === true,
    CONFIRMATION: isPlainObject(confirmation) && sentAt !== null && sentAt >= created,
    PAYMENT_AUTH: isPlainObject(auth) &&
      (['authenticated', 'attempted'].includes(token(own(auth, 'three_ds'))) ||
        (token(own(auth, 'avs')) === 'match' && token(own(auth, 'cvv')) === 'match')),
    DELIVERY: isPlainObject(delivery) && nonblank(own(delivery, 'tracking_id')) && deliveredAt !== null && deliveredAt >= created,
    LISTING: isPlainObject(listing) && own(listing, 'matches_item') === true && capturedAt !== null && capturedAt <= created,
  };
  const checklist = family === null ? [] : CHECKLISTS[family].map(item => ({ item, present: present[item] }));
  const missing = checklist.filter(entry => !entry.present).map(entry => `MISSING_${entry.item}`);
  return { family, holds, breaches, checklist, missing };
}

module.exports = { validateCase, checkCase };
