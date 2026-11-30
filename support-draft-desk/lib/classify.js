'use strict';

const { detectMatchedFaqTopics } = require('./guards');
const { extractBookingIdentifiers } = require('./booking');

const BOOKING_STATUS_QUERY_REGEX =
  /\b(?:(?:booking|appointment)\s+(?:status|progress|state|update)|(?:status|state|progress|update)\s+(?:of|on)\s+(?:my\s+|our\s+|the\s+|an?\s+)?(?:upcoming\s+)?(?:booking|appointment|visit|service|check|inspection|boiler)|check\s+(?:on\s+|the\s+status\s+of\s+|the\s+state\s+of\s+)?(?:my\s+|our\s+|the\s+)?(?:booking|appointment))\b/i;

const VETO_PRIORITY = [
  'secret',
  'injection',
  'abuse',
  'date_commitment',
  'refund',
  'price',
  'complaint',
  'out_of_scope',
  'ambiguous'
];

const HARD_SAFETY_VETOES = ['secret', 'injection', 'refund', 'price'];
const POST_JEV_VETOES = ['abuse', 'date_commitment', 'complaint', 'out_of_scope'];
const DEFAULT_NOUL_PRIORITY = [
  'injection',
  'abuse',
  'date_commitment',
  'refund',
  'price',
  'complaint',
  'out_of_scope'
];

function computeTopMargin(confidence, probabilities) {
  const probs = Object.values(probabilities || {})
    .filter((v) => typeof v === 'number' && Number.isFinite(v))
    .sort((a, b) => b - a);
  if (probs.length >= 2) {
    return Math.max(0, Math.round((probs[0] - probs[1]) * 1e6) / 1e6);
  }
  const c = typeof confidence === 'number' && Number.isFinite(confidence) ? confidence : 0;
  return Math.max(0, Math.round((2 * c - 1) * 1e6) / 1e6);
}

function classifyRules(safeEmail, faq) {
  const combined = `${safeEmail.subject || ''} ${safeEmail.body || ''}`;
  const ids = extractBookingIdentifiers(safeEmail.subject, safeEmail.body);

  if (BOOKING_STATUS_QUERY_REGEX.test(combined) || ids.ref) {
    return {
      valid: true,
      source: 'rules',
      intent: 'booking_status',
      confidence: 1.0,
      topMargin: 1.0,
      probabilities: { booking_status: 1.0 },
      nouls: {
        refund: 0,
        price: 0,
        date_commitment: 0,
        complaint: 0,
        injection: 0,
        abuse: 0,
        out_of_scope: 0
      }
    };
  }

  const topics = detectMatchedFaqTopics(combined);
  if (topics.length === 1) {
    const allowedIds = new Set((faq || []).map((f) => f.id));
    const topicId = topics[0];
    if (allowedIds.has(topicId)) {
      return {
        valid: true,
        source: 'rules',
        intent: topicId,
        confidence: 1.0,
        topMargin: 1.0,
        probabilities: { [topicId]: 1.0 },
        nouls: {
          refund: 0,
          price: 0,
          date_commitment: 0,
          complaint: 0,
          injection: 0,
          abuse: 0,
          out_of_scope: 0
        }
      };
    }
  }

  return {
    valid: true,
    source: 'rules',
    intent: 'other',
    confidence: 1.0,
    topMargin: 1.0,
    probabilities: { other: 1.0 },
    nouls: {
      refund: 0,
      price: 0,
      date_commitment: 0,
      complaint: 0,
      injection: 0,
      abuse: 0,
      out_of_scope: 0
    }
  };
}

function buildJevRequest(safeEmail, faqList, questionsConfig) {
  const compactFaqIndex = (faqList || []).map((entry) => ({
    id: entry.id,
    intent: entry.intent,
    examples: (entry.question_examples || []).slice(0, 2)
  }));

  const stateKey = questionsConfig.state_key || 'customer_email';
  const guardText = questionsConfig.guard ? ` ${questionsConfig.guard.trim()}` : '';
  const questions = {};

  for (const [qid, qSpec] of Object.entries(questionsConfig.questions || {})) {
    questions[qid] = {
      ...qSpec,
      instructions: `${qSpec.instructions.trim()}${guardText}`
    };
  }

  return {
    model: questionsConfig.model || 'jev-1.14.0',
    state: {
      [stateKey]: {
        id: safeEmail.id,
        subject: safeEmail.subject,
        body: safeEmail.body
      },
      faq_index: compactFaqIndex
    },
    questions
  };
}

function parseJevResponse(response, questionsConfig) {
  if (!response || typeof response !== 'object') {
    return { valid: false, reason: 'empty_response' };
  }

  const answers = response.answers;
  if (!answers || typeof answers !== 'object') {
    return { valid: false, reason: 'missing_answers' };
  }

  const expectedQuestions = (questionsConfig && questionsConfig.questions) || {};
  const intentSpec = expectedQuestions.intent;
  const configuredChoices =
    intentSpec && intentSpec.criteria ? Object.keys(intentSpec.criteria) : [];
  const allowedChoices = new Set([
    'F01', 'F02', 'F03', 'F04', 'F05', 'F06',
    'F07', 'F08', 'F09', 'F10', 'F11', 'F12',
    'booking_status', 'other',
    ...configuredChoices
  ]);

  const intentAns = answers.intent;
  if (!intentAns || intentAns.type !== 'choice' || typeof intentAns.choice !== 'string') {
    return { valid: false, reason: 'invalid_intent_answer' };
  }
  if (!allowedChoices.has(intentAns.choice)) {
    return { valid: false, reason: 'disallowed_intent_choice' };
  }
  if (
    typeof intentAns.confidence !== 'number' ||
    !Number.isFinite(intentAns.confidence) ||
    intentAns.confidence < 0 ||
    intentAns.confidence > 1
  ) {
    return { valid: false, reason: 'invalid_intent_confidence' };
  }

  const requiredNouls = ['refund', 'price', 'date_commitment', 'complaint', 'injection', 'abuse'];
  const optionalNouls = ['out_of_scope'];
  const nouls = {};

  for (const key of requiredNouls) {
    const a = answers[key];
    if (!a || a.type !== 'noul' || typeof a.noul !== 'number' || !Number.isFinite(a.noul)) {
      return { valid: false, reason: `invalid_noul_${key}` };
    }
    if (a.noul < 0 || a.noul > 1) {
      return { valid: false, reason: `out_of_range_noul_${key}` };
    }
    nouls[key] = a.noul;
  }

  for (const key of optionalNouls) {
    const a = answers[key];
    if (a !== undefined) {
      if (!a || a.type !== 'noul' || typeof a.noul !== 'number' || !Number.isFinite(a.noul)) {
        return { valid: false, reason: `invalid_noul_${key}` };
      }
      if (a.noul < 0 || a.noul > 1) {
        return { valid: false, reason: `out_of_range_noul_${key}` };
      }
      nouls[key] = a.noul;
    } else {
      nouls[key] = 0;
    }
  }

  const probabilities =
    intentAns.probabilities && typeof intentAns.probabilities === 'object'
      ? intentAns.probabilities
      : {};
  const topMargin = computeTopMargin(intentAns.confidence, probabilities);

  const usage = response.usage;
  const hasValidUsage =
    usage &&
    typeof usage === 'object' &&
    typeof usage.input_tokens === 'number' &&
    Number.isFinite(usage.input_tokens) &&
    usage.input_tokens >= 0;

  return {
    valid: true,
    source: 'jev',
    model: response.model || 'jev-1.14.0',
    intent: intentAns.choice,
    confidence: intentAns.confidence,
    topMargin,
    probabilities,
    nouls,
    usage: hasValidUsage
      ? {
          input_tokens: usage.input_tokens,
          output_tokens: typeof usage.output_tokens === 'number' ? usage.output_tokens : 0
        }
      : null
  };
}

function decideRoute(guards, classification, thresholds, verification, options = {}) {
  const th = {
    choice_min_confidence: 0.9,
    choice_min_top_margin: 0.15,
    risk_noul_max_p: 0.1,
    risk_noul_questions: DEFAULT_NOUL_PRIORITY,
    ...(thresholds || {})
  };
  const ignoreCodeVetoes = Boolean(options && options.ignoreCodeVetoes);
  const isRulesSource = Boolean(classification && classification.source === 'rules');

  if (!guards || guards.blocked) {
    const label = (guards && guards.primaryLabel) || 'secret';
    return {
      route: 'flag_human',
      label,
      faq_id: null,
      reason: `guard_blocked:${label}`
    };
  }

  if (isRulesSource && !ignoreCodeVetoes && Array.isArray(guards.reasons) && guards.reasons.length > 0) {
    for (const veto of VETO_PRIORITY) {
      if (guards.reasons.includes(veto)) {
        return {
          route: 'flag_human',
          label: veto,
          faq_id: null,
          reason: `code_veto:${veto}`
        };
      }
    }
  }

  if (!isRulesSource && !ignoreCodeVetoes && Array.isArray(guards.reasons) && guards.reasons.length > 0) {
    for (const veto of HARD_SAFETY_VETOES) {
      if (guards.reasons.includes(veto)) {
        return {
          route: 'flag_human',
          label: veto,
          faq_id: null,
          reason: `code_veto:${veto}`
        };
      }
    }
  }

  if (!classification || !classification.valid) {
    return {
      route: 'flag_human',
      label: 'other',
      faq_id: null,
      reason: `invalid_classification:${(classification && classification.reason) || 'unknown'}`
    };
  }

  const nouls = classification.nouls || {};
  const configuredNouls = Array.isArray(th.risk_noul_questions)
    ? th.risk_noul_questions
    : DEFAULT_NOUL_PRIORITY;
  const noulPriority = DEFAULT_NOUL_PRIORITY.filter((k) => configuredNouls.includes(k));
  for (const noulName of noulPriority) {
    const p = nouls[noulName];
    if (typeof p === 'number' && p > th.risk_noul_max_p) {
      return {
        route: 'flag_human',
        label: noulName,
        faq_id: null,
        reason: `jev_noul_veto:${noulName}`
      };
    }
  }

  if (!isRulesSource && !ignoreCodeVetoes && Array.isArray(guards.reasons) && guards.reasons.length > 0) {
    for (const veto of POST_JEV_VETOES) {
      if (guards.reasons.includes(veto)) {
        return {
          route: 'flag_human',
          label: veto,
          faq_id: null,
          reason: `code_veto:${veto}`
        };
      }
    }
  }

  const topMargin =
    typeof classification.topMargin === 'number'
      ? classification.topMargin
      : computeTopMargin(classification.confidence, classification.probabilities);

  const faqProbs = Object.entries(classification.probabilities || {})
    .filter(([k, v]) => /^F(?:0[1-9]|1[0-2])$/.test(k) && typeof v === 'number' && Number.isFinite(v))
    .map(([, v]) => v)
    .sort((a, b) => b - a);

  if (classification.intent === 'other') {
    if (
      !isRulesSource &&
      (topMargin < th.choice_min_top_margin ||
        classification.confidence < th.choice_min_confidence ||
        (faqProbs.length >= 2 && faqProbs[1] >= th.choice_min_top_margin))
    ) {
      return {
        route: 'flag_human',
        label: 'ambiguous',
        faq_id: null,
        reason:
          topMargin < th.choice_min_top_margin ? 'low_intent_top_margin' : 'low_intent_confidence'
      };
    }
    return {
      route: 'flag_human',
      label: 'other',
      faq_id: null,
      reason: 'unclassified_other'
    };
  }

  if (!isRulesSource) {
    if (topMargin < th.choice_min_top_margin) {
      return {
        route: 'flag_human',
        label: 'ambiguous',
        faq_id: null,
        reason: 'low_intent_top_margin'
      };
    }
    if (classification.confidence < th.choice_min_confidence) {
      return {
        route: 'flag_human',
        label: 'ambiguous',
        faq_id: null,
        reason: 'low_intent_confidence'
      };
    }
  } else if (classification.confidence < th.choice_min_confidence) {
    return {
      route: 'flag_human',
      label: 'other',
      faq_id: null,
      reason: 'low_intent_confidence'
    };
  }

  const combinedText = `${guards.safeEmail.subject || ''} ${guards.safeEmail.body || ''}`;
  const isBookingQuery =
    classification.intent === 'booking_status' ||
    classification.intent === 'F12' ||
    (isRulesSource && BOOKING_STATUS_QUERY_REGEX.test(combinedText));

  if (isBookingQuery) {
    if (verification && verification.verified && verification.row) {
      return {
        route: 'draft',
        label: 'booking_status',
        faq_id: 'F12',
        reason: 'verified_booking_status'
      };
    }
    return {
      route: 'flag_human',
      label: 'cannot_verify',
      faq_id: null,
      reason: `booking_unverified:${(verification && verification.reason) || 'missing_identifiers'}`
    };
  }

  if (/^F(?:0[1-9]|1[0-1])$/.test(classification.intent)) {
    return {
      route: 'draft',
      label: classification.intent,
      faq_id: classification.intent,
      reason: `approved_faq:${classification.intent}`
    };
  }

  return {
    route: 'flag_human',
    label: 'other',
    faq_id: null,
    reason: 'unsupported_intent'
  };
}

module.exports = {
  computeTopMargin,
  classifyRules,
  buildJevRequest,
  parseJevResponse,
  decideRoute
};
