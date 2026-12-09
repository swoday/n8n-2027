'use strict';

const { own, isPlainObject, token } = require('./formats');
const { isPaused, readSettings } = require('./config');
const { validateCase, checkCase } = require('./checks');

const NEXT = Object.freeze({
  PACK_READY: 'Review the pack and submit it yourself before the deadline. Submission is one-time.',
  NEED_EVIDENCE: 'Collect the missing records listed, then re-run.',
  CONSIDER_REFUND: "The order looks outside the customer's recorded limits. A person decides whether to refund, accept or respond.",
  HOLD: 'A person must review this dispute before any action.',
  OUT_OF_SCOPE: 'Not an agent order; use the normal dispute process.',
  PAUSED: 'Desk paused.',
});

function decide(input, env = process.env) {
  const id = own(own(input, 'dispute'), 'id');
  function output(status, reasons = [], family = null, checklist = []) {
    return {
      dispute_id: typeof id === 'string' ? id : null,
      status, family, reasons: [...new Set(reasons)].sort(), checklist,
      next_step: NEXT[status], human_required: true, actions_taken: [],
    };
  }
  if (isPaused(env)) return output('PAUSED', ['PAUSED']);
  if (!validateCase(input)) return output('HOLD', ['MALFORMED']);
  const { settings, valid } = readSettings(own(input, 'merchant'));
  // An explicitly present undefined merchant also fails the present-value rule.
  if (!valid || (Object.hasOwn(input, 'merchant') && own(input, 'merchant') === undefined)) return output('HOLD', ['CONFIG_INVALID']);
  const order = own(input, 'order');
  const records = own(input, 'records');
  const name = own(order, 'agent_name');
  const agentOrder = (typeof name === 'string' && name.trim().length > 0) ||
    isPlainObject(own(records, 'mandate')) || isPlainObject(own(records, 'agent_identity'));
  if (!agentOrder) {
    const noName = !Object.hasOwn(order, 'agent_name') || name === null ||
      (typeof name === 'string' && name.trim().length === 0);
    const noRecordSignal = key => !isPlainObject(records) || !Object.hasOwn(records, key) || own(records, key) === null;
    if (noName && noRecordSignal('mandate') && noRecordSignal('agent_identity') &&
        ['in_store', 'pos'].includes(token(own(order, 'channel')))) return output('OUT_OF_SCOPE');
    return output('HOLD', ['AGENT_UNKNOWN']);
  }
  const { family, holds, breaches, checklist, missing } = checkCase(input, settings);
  const status = holds.length ? 'HOLD' : breaches.length ? 'CONSIDER_REFUND' : missing.length ? 'NEED_EVIDENCE' : 'PACK_READY';
  return output(status, [...holds, ...breaches, ...missing], family, checklist);
}

module.exports = { decide };
