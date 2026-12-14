'use strict';

const PLACEHOLDER_RE = /\{([a-z_][a-z0-9_]{0,31})\}/g;

function readSourceValue(source, order, policy) {
  switch (source) {
    case 'order.order_id':
      return order === null ? null : order.order_id;
    case 'order.status':
      return order === null ? null : order.status;
    case 'order.total':
      return order === null ? null : `${order.total.currency} ${order.total.amount}`;
    case 'order.ship_date':
      return order === null ? null : order.ship_date;
    case 'order.tracking_ref':
      return order === null ? null : order.tracking_ref;
    case 'policy.policy_version':
      return policy.policy_version;
    default:
      return null;
  }
}

function resolveSlots(template, order, policy) {
  const values = Object.create(null);
  const unresolved = [];
  const slotNames = Object.keys(template.slots);
  for (let i = 0; i < slotNames.length; i += 1) {
    const name = slotNames[i];
    const desc = Object.getOwnPropertyDescriptor(template.slots, name).value;
    const resolved = readSourceValue(desc.source, order, policy);
    if (resolved === null) {
      unresolved.push(name);
    } else {
      Object.defineProperty(values, name, {
        value: resolved,
        enumerable: true,
        writable: true,
        configurable: true
      });
    }
  }
  return { values, unresolved };
}

function compareDraftSlots(draftSlots, values, template) {
  if (draftSlots === null) {
    return [];
  }
  const reasons = new Set();
  const keys = Object.keys(draftSlots);
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i];
    if (!Object.hasOwn(template.slots, key)) {
      reasons.add('SLOT_UNKNOWN');
    } else if (Object.hasOwn(values, key)) {
      const draftVal = Object.getOwnPropertyDescriptor(draftSlots, key).value;
      const resolvedVal = Object.getOwnPropertyDescriptor(values, key).value;
      if (draftVal !== resolvedVal) {
        reasons.add('SLOT_MISMATCH');
      }
    }
  }
  return Array.from(reasons);
}

function render(template, values) {
  return template.text.replace(PLACEHOLDER_RE, (full, name) => {
    if (Object.hasOwn(values, name)) {
      return Object.getOwnPropertyDescriptor(values, name).value;
    }
    return full;
  });
}

module.exports = {
  resolveSlots,
  compareDraftSlots,
  render
};
