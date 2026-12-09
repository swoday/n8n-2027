'use strict';

const { token, reasonCode } = require('./formats');

const REASONS = Object.freeze({
  visa: Object.freeze({ '10.4': 'FRAUD', '13.1': 'NOT_RECEIVED', '13.3': 'NOT_AS_DESCRIBED' }),
  mastercard: Object.freeze({ '4837': 'FRAUD', '4853': null }),
});
const CHECKLISTS = Object.freeze({
  FRAUD: Object.freeze(['MANDATE', 'AGENT_ID', 'CONFIRMATION', 'PAYMENT_AUTH']),
  NOT_RECEIVED: Object.freeze(['CONFIRMATION', 'DELIVERY']),
  NOT_AS_DESCRIBED: Object.freeze(['MANDATE', 'CONFIRMATION', 'DELIVERY', 'LISTING']),
});

function resolveFamily(network, code, claim) {
  const normalizedNetwork = token(network);
  if (!Object.hasOwn(REASONS, normalizedNetwork)) return { family: null, reasons: ['NETWORK_UNSUPPORTED'] };
  const table = REASONS[normalizedNetwork];
  const normalizedCode = reasonCode(code);
  if (normalizedCode === null || !Object.hasOwn(table, normalizedCode)) return { family: null, reasons: ['REASON_UNSUPPORTED'] };
  if (normalizedNetwork === 'mastercard' && normalizedCode === '4853') {
    const normalizedClaim = token(claim);
    if (normalizedClaim === 'not_received') return { family: 'NOT_RECEIVED', reasons: [] };
    if (normalizedClaim === 'not_as_described') return { family: 'NOT_AS_DESCRIBED', reasons: [] };
    return { family: null, reasons: ['CLAIM_UNCLEAR'] };
  }
  return { family: table[normalizedCode], reasons: [] };
}

module.exports = { resolveFamily, REASONS, CHECKLISTS };
