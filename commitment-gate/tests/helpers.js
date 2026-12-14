'use strict';

const assert = require('node:assert/strict');

const UNPAUSED_ENV = Object.freeze({ COMMITMENT_GATE_PAUSED: 'false' });

const EXPECTED_OUTPUT_KEYS = [
  'case_id',
  'decision',
  'reasons',
  'template_id',
  'rendered_text',
  'policy_version',
  'human_required',
  'actions_taken'
];

function makeTemplate(overrides = {}) {
  return {
    template_id: 'TPL-STATUS',
    kind: 'STATUS',
    topics: ['ORDER_STATUS', 'DELIVERY'],
    remedy: null,
    text: 'Order {oid} is {ostatus} (total {ototal}, shipped {odate}, policy {pv}).',
    slots: {
      oid: { source: 'order.order_id', format: 'ID' },
      ostatus: { source: 'order.status', format: 'TEXT' },
      ototal: { source: 'order.total', format: 'MONEY' },
      odate: { source: 'order.ship_date', format: 'DATE' },
      pv: { source: 'policy.policy_version', format: 'ID' }
    },
    ...overrides
  };
}

function makeCommitment(overrides = {}) {
  return {
    commitment_id: 'CMT-01',
    type: 'REFUND',
    status: 'WITHDRAWN',
    made_at: '2026-12-10T10:00:00Z',
    made_by: 'AI',
    ...overrides
  };
}

function makeCleanInput(mutator) {
  const input = {
    as_of: '2026-12-14T12:00:00Z',
    case: {
      case_id: 'CASE-001',
      channel: 'CHAT',
      topic: 'ORDER_STATUS',
      customer: {
        first_name: 'Maren',
        last_name: 'Lindholm',
        email: 'maren.lindholm@example.com',
        phone: '+44 7700 900111'
      },
      customer_message: 'Checking on my order please.'
    },
    policy: {
      policy_version: 'POL-2026-12',
      templates: [makeTemplate()]
    },
    order: {
      order_id: 'ORD-1001',
      status: 'SHIPPED',
      total: { amount: '49.00', currency: 'GBP' },
      ship_date: '2026-12-12',
      tracking_ref: 'TRK-881'
    },
    ledger: [],
    draft: {
      mode: 'TEMPLATE',
      template_id: 'TPL-STATUS',
      slots: null,
      text: null,
      actions: [{ type: 'SHARE_STATUS' }],
      supersedes: []
    }
  };
  if (typeof mutator === 'function') {
    mutator(input);
  }
  return input;
}

function assertOutputInvariants(output) {
  assert.equal(typeof output, 'object');
  assert.notEqual(output, null);
  assert.deepEqual(Object.keys(output).sort(), [...EXPECTED_OUTPUT_KEYS].sort());
  assert.equal(output.human_required, true);
  assert.deepEqual(output.actions_taken, []);
  assert.equal(Array.isArray(output.reasons), true);
  const sorted = [...output.reasons].sort();
  assert.deepEqual(output.reasons, sorted);
  assert.equal(new Set(output.reasons).size, output.reasons.length);
  if (output.decision === 'READY') {
    assert.equal(typeof output.template_id, 'string');
    assert.equal(typeof output.rendered_text, 'string');
    assert.deepEqual(output.reasons, []);
  } else {
    assert.equal(output.template_id, null);
    assert.equal(output.rendered_text, null);
  }
}

module.exports = {
  UNPAUSED_ENV,
  EXPECTED_OUTPUT_KEYS,
  makeTemplate,
  makeCommitment,
  makeCleanInput,
  assertOutputInvariants
};
