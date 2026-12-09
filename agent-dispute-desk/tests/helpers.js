'use strict';

const { decide } = require('../lib/desk');
const RUN = Object.freeze({ AGENT_DISPUTE_DESK_PAUSED: 'false' });
const LISTS = {
  FRAUD: ['MANDATE', 'AGENT_ID', 'CONFIRMATION', 'PAYMENT_AUTH'],
  NOT_RECEIVED: ['CONFIRMATION', 'DELIVERY'],
  NOT_AS_DESCRIBED: ['MANDATE', 'CONFIRMATION', 'DELIVERY', 'LISTING'],
};
const TEXTS = {
  PACK_READY: 'Review the pack and submit it yourself before the deadline. Submission is one-time.',
  NEED_EVIDENCE: 'Collect the missing records listed, then re-run.',
  CONSIDER_REFUND: "The order looks outside the customer's recorded limits. A person decides whether to refund, accept or respond.",
  HOLD: 'A person must review this dispute before any action.',
  OUT_OF_SCOPE: 'Not an agent order; use the normal dispute process.',
  PAUSED: 'Desk paused.',
};

function base() {
  return {
    as_of: '2026-12-08T12:00:00Z',
    dispute: { id: 'dp_synthetic_001', processor: 'synthetic', network: 'visa', reason_code: '10.4', claim: null,
      amount: '100.00', currency: 'USD', opened_at: '2026-12-07T12:00:00Z', respond_by: '2026-12-11T12:00:00Z', status: 'needs_response', customer_message: null },
    order: { id: 'ord_synthetic_001', created_at: '2026-12-01T12:00:00Z', currency: 'USD', total: '100.00', agent_name: 'FableCart',
      customer: { email: 'mira.fable@example.com', phone: '+44 7700 900123', first_name: 'MiraFable', last_name: 'CloverQuill' },
      shipping_address: { address1: '17 Imaginary Crescent', city: 'Fablehaven', zip: 'ZQ1 7XY', country_code: 'GB' },
      items: [{ sku: 'SKU-SYNTHETIC-001', title: 'Synthetic teapot', quantity: 1, unit_price: '100.00', category: 'home' }] },
    records: {
      mandate: { approved_at: '2026-11-30T12:00:00Z', max_amount: '100.00', currency: 'USD', categories: ['home'], expires_at: '2026-12-20T12:00:00Z' },
      agent_identity: { agent_name: 'FableCart', signature_verified: true },
      confirmation: { sent_at: '2026-12-01T12:00:01Z', channel: 'email', cancel_window_hours: 24 },
      payment_auth: { three_ds: 'authenticated', avs: 'none', cvv: 'none' },
      fulfilment: { carrier: 'SyntheticCarrier', tracking_id: 'TRACK-SYNTHETIC-001', delivered_at: '2026-12-03T12:00:00Z' },
      listing_snapshot: { captured_at: '2026-12-01T11:00:00Z', matches_item: true },
      refund: { refunded_amount: '0.00', refunded_at: '2026-12-02T12:00:00Z' },
    },
  };
}

function run(edit = () => {}, familyCode = '10.4') {
  const input = base();
  input.dispute.reason_code = familyCode;
  edit(input);
  return decide(input, RUN);
}

function expected(status = 'PACK_READY', family = 'FRAUD', reasons = [], missing = []) {
  return {
    dispute_id: 'dp_synthetic_001', status, family, reasons,
    checklist: family === null ? [] : LISTS[family].map(item => ({ item, present: !missing.includes(item) })),
    next_step: TEXTS[status], human_required: true, actions_taken: [],
  };
}

const PII = ['mira.fable@example.com', '+44 7700 900123', 'MiraFable', 'CloverQuill', '17 Imaginary Crescent', 'Fablehaven', 'ZQ1 7XY', 'TRACK-SYNTHETIC-001', 'Synthetic teapot', 'SKU-SYNTHETIC-001', 'FableCart'];

module.exports = { base, run, expected, RUN, LISTS, TEXTS, PII };
