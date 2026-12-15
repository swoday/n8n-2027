'use strict';

const { validate } = require('./validate');
const {
  REASON_CODES,
  commonReasons,
  rescheduleReasons,
  cancelReasons,
  collateralReasons
} = require('./rules');

/**
 * Construct the SPEC section 6 output object with exact key order.
 * @param {string[]} rawReasons
 * @param {string | null} bookingId
 * @returns {object}
 */
function buildOutput(rawReasons, bookingId) {
  const unique = new Set();
  for (let i = 0; i < rawReasons.length; i += 1) {
    const code = rawReasons[i];
    if (typeof code !== 'string' || !REASON_CODES.has(code)) {
      throw new Error('INVALID_REASON_CODE');
    }
    unique.add(code);
  }
  const reasons = Array.from(unique).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const decision = reasons.length === 0 ? 'OK' : 'ALERT';

  return {
    spec_version: 'btc-1',
    decision,
    reasons,
    booking_id: bookingId,
    human_required: decision === 'ALERT',
    actions_taken: []
  };
}

function isUnpaused(env) {
  if (env === null || typeof env !== 'object') {
    return false;
  }
  if (!Object.hasOwn(env, 'BOOKING_CHECK_PAUSED')) {
    return false;
  }
  return env.BOOKING_CHECK_PAUSED === 'false';
}

/**
 * Audit a booking agent claim against before/after calendar snapshots.
 * @param {unknown} input
 * @param {Record<string, string | undefined>} [env]
 * @returns {object}
 */
function decide(input, env = process.env) {
  try {
    if (!isUnpaused(env)) {
      return buildOutput(['PAUSED'], null);
    }

    if (!validate(input).ok) {
      return buildOutput(['INPUT_INVALID'], null);
    }

    const action = input.claim.action;
    let reasons;
    if (action === 'BOOK') {
      reasons = commonReasons(input).concat(collateralReasons(input));
    } else if (action === 'RESCHEDULE') {
      reasons = commonReasons(input)
        .concat(rescheduleReasons(input))
        .concat(collateralReasons(input));
    } else {
      reasons = cancelReasons(input).concat(collateralReasons(input));
    }

    return buildOutput(reasons, input.claim.booking_id);
  } catch {
    return buildOutput(['INPUT_INVALID'], null);
  }
}

module.exports = {
  decide
};
