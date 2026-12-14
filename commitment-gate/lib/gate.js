'use strict';

const { validate } = require('./validate');
const { resolveSlots, compareDraftSlots, render } = require('./slots');

const COMMITTING_ACTIONS = new Set([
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

function buildOutput({ case_id, decision, reasons, template_id, rendered_text, policy_version }) {
  return {
    case_id,
    decision,
    reasons,
    template_id,
    rendered_text,
    policy_version,
    human_required: true,
    actions_taken: []
  };
}

function isGateUnpaused(env) {
  if (env === null || typeof env !== 'object') {
    return false;
  }
  if (!Object.hasOwn(env, 'COMMITMENT_GATE_PAUSED')) {
    return false;
  }
  const desc = Object.getOwnPropertyDescriptor(env, 'COMMITMENT_GATE_PAUSED');
  return Boolean(desc && desc.value === 'false');
}

function decide(input, env = process.env) {
  try {
    if (!isGateUnpaused(env)) {
      return buildOutput({
        case_id: null,
        decision: 'PAUSED',
        reasons: ['PAUSED'],
        template_id: null,
        rendered_text: null,
        policy_version: null
      });
    }

    const validation = validate(input);
    if (!validation.ok) {
      return buildOutput({
        case_id: validation.case_id,
        decision: 'HOLD',
        reasons: ['INPUT_INVALID'],
        template_id: null,
        rendered_text: null,
        policy_version: validation.policy_version
      });
    }

    const reasons = new Set();
    let selectedTemplate = null;
    let resolvedValues = null;

    if (input.draft.mode === 'FREE_TEXT') {
      reasons.add('FREE_TEXT');
    } else {
      for (let i = 0; i < input.policy.templates.length; i += 1) {
        if (input.policy.templates[i].template_id === input.draft.template_id) {
          selectedTemplate = input.policy.templates[i];
          break;
        }
      }

      if (selectedTemplate === null) {
        reasons.add('TEMPLATE_UNKNOWN');
      } else {
        if (!selectedTemplate.topics.includes(input.case.topic)) {
          reasons.add('TEMPLATE_TOPIC_MISMATCH');
        }
        const { values, unresolved } = resolveSlots(selectedTemplate, input.order, input.policy);
        resolvedValues = values;
        if (unresolved.length > 0) {
          reasons.add('SLOT_UNRESOLVED');
        }
        const slotReasons = compareDraftSlots(input.draft.slots, values, selectedTemplate);
        for (let i = 0; i < slotReasons.length; i += 1) {
          reasons.add(slotReasons[i]);
        }
        if (selectedTemplate.remedy !== null) {
          for (let i = 0; i < input.ledger.length; i += 1) {
            const c = input.ledger[i];
            if (c.status === 'ACCEPTED' && c.type !== selectedTemplate.remedy) {
              reasons.add('LEDGER_CONFLICT');
              break;
            }
          }
        }
      }
    }

    for (let i = 0; i < input.draft.actions.length; i += 1) {
      if (COMMITTING_ACTIONS.has(input.draft.actions[i].type)) {
        reasons.add('CONFIRM_ACTION');
        break;
      }
    }

    if (input.draft.supersedes.length > 0) {
      reasons.add('SUPERSEDE');
    }

    for (let i = 0; i < input.ledger.length; i += 1) {
      if (input.ledger[i].status === 'PENDING') {
        reasons.add('LEDGER_PENDING');
        break;
      }
    }

    const sortedReasons = Array.from(reasons).sort();
    if (sortedReasons.length === 0) {
      return buildOutput({
        case_id: validation.case_id,
        decision: 'READY',
        reasons: [],
        template_id: selectedTemplate.template_id,
        rendered_text: render(selectedTemplate, resolvedValues),
        policy_version: validation.policy_version
      });
    }

    return buildOutput({
      case_id: validation.case_id,
      decision: 'HOLD',
      reasons: sortedReasons,
      template_id: null,
      rendered_text: null,
      policy_version: validation.policy_version
    });
  } catch {
    return buildOutput({
      case_id: null,
      decision: 'HOLD',
      reasons: ['INPUT_INVALID'],
      template_id: null,
      rendered_text: null,
      policy_version: null
    });
  }
}

module.exports = {
  decide
};
