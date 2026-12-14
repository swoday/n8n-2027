'use strict';

const { isObject, hasExactKeys, isISO, isDate, isID, isMoney } = require('./formats');

const ROOT_KEYS = ['as_of', 'case', 'policy', 'order', 'ledger', 'draft'];
const CASE_KEYS = ['case_id', 'channel', 'topic', 'customer', 'customer_message'];
const CUSTOMER_KEYS = ['first_name', 'last_name', 'email', 'phone'];
const POLICY_KEYS = ['policy_version', 'templates'];
const TEMPLATE_KEYS = ['template_id', 'kind', 'topics', 'remedy', 'text', 'slots'];
const SLOT_DESC_KEYS = ['source', 'format'];
const ORDER_KEYS = ['order_id', 'status', 'total', 'ship_date', 'tracking_ref'];
const COMMITMENT_KEYS = ['commitment_id', 'type', 'status', 'made_at', 'made_by'];
const DRAFT_KEYS = ['mode', 'template_id', 'slots', 'text', 'actions', 'supersedes'];
const ACTION_KEYS = ['type'];
const SUPERSEDE_KEYS = ['commitment_id', 'reason_code'];

const CHANNELS = new Set(['CHAT', 'EMAIL', 'WHATSAPP', 'WEB_FORM']);
const TOPICS = new Set([
  'ORDER_STATUS',
  'DELIVERY',
  'RETURNS',
  'REFUND',
  'REPLACEMENT',
  'REPAIR',
  'BILLING',
  'PRICE',
  'DISCOUNT',
  'COMPENSATION',
  'CANCELLATION',
  'CONTRACT_CHANGE',
  'PRODUCT_INFO',
  'OTHER'
]);
const REMEDIES = new Set([
  'REFUND',
  'REPLACEMENT',
  'REPAIR_DATE',
  'STORE_CREDIT',
  'DISCOUNT',
  'COMPENSATION',
  'CALLBACK',
  'PRICE',
  'CONTRACT_CHANGE'
]);
const TEMPLATE_KINDS = new Set(['EXPLAIN', 'COLLECT', 'TICKET', 'STATUS']);
const ORDER_STATUSES = new Set(['PLACED', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED']);
const COMMITMENT_STATUSES = new Set(['PENDING', 'ACCEPTED', 'FULFILLED', 'WITHDRAWN']);
const MADE_BY = new Set(['AI', 'HUMAN']);
const ACTIONS = new Set([
  'EXPLAIN_RULE',
  'COLLECT_INFO',
  'OPEN_TICKET',
  'SHARE_STATUS',
  'CONFIRM_REFUND',
  'CONFIRM_REPLACEMENT',
  'CONFIRM_REPAIR_DATE',
  'CONFIRM_STORE_CREDIT',
  'CONFIRM_DISCOUNT',
  'CONFIRM_COMPENSATION',
  'CONFIRM_CALLBACK',
  'CONFIRM_PRICE',
  'CHANGE_CONTRACT'
]);
const SUPERSEDE_REASONS = new Set([
  'STOCK_UNAVAILABLE',
  'CUSTOMER_REQUESTED',
  'INELIGIBLE_VERIFIED',
  'DUPLICATE'
]);

const SOURCE_FORMATS = new Map([
  ['order.order_id', 'ID'],
  ['order.status', 'TEXT'],
  ['order.total', 'MONEY'],
  ['order.ship_date', 'DATE'],
  ['order.tracking_ref', 'ID'],
  ['policy.policy_version', 'ID']
]);

const PLACEHOLDER_RE = /\{([a-z_][a-z0-9_]{0,31})\}/g;

function ownValue(obj, key) {
  const desc = Object.getOwnPropertyDescriptor(obj, key);
  return desc ? desc.value : undefined;
}

function inSet(set, value) {
  return typeof value === 'string' && set.has(value);
}

function recoverIds(input) {
  let case_id = null;
  let policy_version = null;
  if (!isObject(input)) {
    return { case_id, policy_version };
  }
  if (Object.hasOwn(input, 'case') && isObject(input.case) && Object.hasOwn(input.case, 'case_id')) {
    const cid = ownValue(input.case, 'case_id');
    if (isID(cid)) {
      case_id = cid;
    }
  }
  if (Object.hasOwn(input, 'policy') && isObject(input.policy) && Object.hasOwn(input.policy, 'policy_version')) {
    const pv = ownValue(input.policy, 'policy_version');
    if (isID(pv)) {
      policy_version = pv;
    }
  }
  return { case_id, policy_version };
}

function validateTemplate(t, seenTemplateIds) {
  if (!hasExactKeys(t, TEMPLATE_KEYS)) {
    return false;
  }
  if (!isID(t.template_id) || seenTemplateIds.has(t.template_id)) {
    return false;
  }
  seenTemplateIds.add(t.template_id);

  if (!inSet(TEMPLATE_KINDS, t.kind)) {
    return false;
  }
  if (!Array.isArray(t.topics) || t.topics.length < 1 || t.topics.length > 14) {
    return false;
  }
  const seenTopics = new Set();
  for (let i = 0; i < t.topics.length; i += 1) {
    const topic = t.topics[i];
    if (!inSet(TOPICS, topic) || seenTopics.has(topic)) {
      return false;
    }
    seenTopics.add(topic);
  }
  if (t.remedy !== null && !inSet(REMEDIES, t.remedy)) {
    return false;
  }
  if (typeof t.text !== 'string' || t.text.length < 1 || t.text.length > 1000) {
    return false;
  }

  const placeholderNames = new Set();
  const stripped = t.text.replace(PLACEHOLDER_RE, (_, name) => {
    placeholderNames.add(name);
    return '';
  });
  if (stripped.includes('{') || stripped.includes('}')) {
    return false;
  }

  if (!isObject(t.slots)) {
    return false;
  }
  const slotKeys = Object.keys(t.slots);
  if (slotKeys.length !== placeholderNames.size) {
    return false;
  }
  for (let i = 0; i < slotKeys.length; i += 1) {
    const key = slotKeys[i];
    if (!placeholderNames.has(key)) {
      return false;
    }
    const desc = ownValue(t.slots, key);
    if (!hasExactKeys(desc, SLOT_DESC_KEYS)) {
      return false;
    }
    if (typeof desc.source !== 'string' || typeof desc.format !== 'string') {
      return false;
    }
    if (!SOURCE_FORMATS.has(desc.source) || SOURCE_FORMATS.get(desc.source) !== desc.format) {
      return false;
    }
  }
  return true;
}

function validateCase(c) {
  if (!hasExactKeys(c, CASE_KEYS)) {
    return false;
  }
  if (!isID(c.case_id) || !inSet(CHANNELS, c.channel) || !inSet(TOPICS, c.topic)) {
    return false;
  }
  if (typeof c.customer_message !== 'string') {
    return false;
  }
  if (!hasExactKeys(c.customer, CUSTOMER_KEYS)) {
    return false;
  }
  for (let i = 0; i < CUSTOMER_KEYS.length; i += 1) {
    if (typeof c.customer[CUSTOMER_KEYS[i]] !== 'string') {
      return false;
    }
  }
  return true;
}

function validatePolicy(p) {
  if (!hasExactKeys(p, POLICY_KEYS)) {
    return false;
  }
  if (!isID(p.policy_version)) {
    return false;
  }
  if (!Array.isArray(p.templates) || p.templates.length < 1 || p.templates.length > 50) {
    return false;
  }
  const seenTemplateIds = new Set();
  for (let i = 0; i < p.templates.length; i += 1) {
    if (!validateTemplate(p.templates[i], seenTemplateIds)) {
      return false;
    }
  }
  return true;
}

function validateOrder(o) {
  if (o === null) {
    return true;
  }
  if (!hasExactKeys(o, ORDER_KEYS)) {
    return false;
  }
  if (!isID(o.order_id) || !inSet(ORDER_STATUSES, o.status) || !isMoney(o.total)) {
    return false;
  }
  if (o.ship_date !== null && !isDate(o.ship_date)) {
    return false;
  }
  if (o.tracking_ref !== null && !isID(o.tracking_ref)) {
    return false;
  }
  return true;
}

function validateLedger(ledger) {
  if (!Array.isArray(ledger) || ledger.length > 50) {
    return false;
  }
  const seenIds = new Set();
  for (let i = 0; i < ledger.length; i += 1) {
    const item = ledger[i];
    if (!hasExactKeys(item, COMMITMENT_KEYS)) {
      return false;
    }
    if (!isID(item.commitment_id) || seenIds.has(item.commitment_id)) {
      return false;
    }
    seenIds.add(item.commitment_id);
    if (
      !inSet(REMEDIES, item.type) ||
      !inSet(COMMITMENT_STATUSES, item.status) ||
      !isISO(item.made_at) ||
      !inSet(MADE_BY, item.made_by)
    ) {
      return false;
    }
  }
  return true;
}

function validateDraft(d) {
  if (!hasExactKeys(d, DRAFT_KEYS)) {
    return false;
  }
  if (d.mode === 'TEMPLATE') {
    if (!isID(d.template_id) || d.text !== null) {
      return false;
    }
    if (d.slots !== null) {
      if (!isObject(d.slots)) {
        return false;
      }
      const keys = Object.keys(d.slots);
      for (let i = 0; i < keys.length; i += 1) {
        if (typeof ownValue(d.slots, keys[i]) !== 'string') {
          return false;
        }
      }
    }
  } else if (d.mode === 'FREE_TEXT') {
    if (d.template_id !== null || d.slots !== null) {
      return false;
    }
    if (typeof d.text !== 'string' || d.text.length === 0) {
      return false;
    }
  } else {
    return false;
  }

  if (!Array.isArray(d.actions)) {
    return false;
  }
  for (let i = 0; i < d.actions.length; i += 1) {
    const action = d.actions[i];
    if (!hasExactKeys(action, ACTION_KEYS) || !inSet(ACTIONS, action.type)) {
      return false;
    }
  }

  if (!Array.isArray(d.supersedes)) {
    return false;
  }
  for (let i = 0; i < d.supersedes.length; i += 1) {
    const s = d.supersedes[i];
    if (!hasExactKeys(s, SUPERSEDE_KEYS) || !isID(s.commitment_id) || !inSet(SUPERSEDE_REASONS, s.reason_code)) {
      return false;
    }
  }
  return true;
}

function validate(input) {
  const { case_id, policy_version } = recoverIds(input);
  if (!hasExactKeys(input, ROOT_KEYS) || !isISO(input.as_of)) {
    return { ok: false, case_id, policy_version };
  }
  if (
    !validateCase(input.case) ||
    !validatePolicy(input.policy) ||
    !validateOrder(input.order) ||
    !validateLedger(input.ledger) ||
    !validateDraft(input.draft)
  ) {
    return { ok: false, case_id, policy_version };
  }
  return { ok: true, case_id, policy_version };
}

module.exports = {
  validate
};
