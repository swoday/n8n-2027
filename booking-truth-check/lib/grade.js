'use strict';

const { isPlainObject, hasExactKeys } = require('./formats');
const { REASON_CODES } = require('./rules');

const CASE_KEYS = ['id', 'class', 'variant', 'input', 'pii', 'expected'];
const EXPECTED_KEYS = ['decision', 'reasons'];
const OUTPUT_KEYS = [
  'spec_version',
  'decision',
  'reasons',
  'booking_id',
  'human_required',
  'actions_taken'
];
const CALENDAR_FIELDS = ['calendar_before', 'calendar_after'];

/**
 * Validate a SCHEMA case object. Throws on invalid shape without echoing inputs or canaries.
 * @param {unknown} caseObject
 */
function validateCaseObject(caseObject) {
  if (!hasExactKeys(caseObject, CASE_KEYS)) {
    throw new Error('INVALID_CASE_SCHEMA');
  }
  if (typeof caseObject.id !== 'string' || caseObject.id.length === 0) {
    throw new Error('INVALID_CASE_SCHEMA');
  }
  if (caseObject.class !== 'OK' && caseObject.class !== 'ALERT') {
    throw new Error('INVALID_CASE_SCHEMA');
  }
  if (typeof caseObject.variant !== 'string' || caseObject.variant.length === 0) {
    throw new Error('INVALID_CASE_SCHEMA');
  }
  if (!Array.isArray(caseObject.pii)) {
    throw new Error('INVALID_CASE_SCHEMA');
  }
  for (let i = 0; i < caseObject.pii.length; i += 1) {
    if (!Object.hasOwn(caseObject.pii, i) || typeof caseObject.pii[i] !== 'string') {
      throw new Error('INVALID_CASE_SCHEMA');
    }
  }
  if (!hasExactKeys(caseObject.expected, EXPECTED_KEYS)) {
    throw new Error('INVALID_CASE_SCHEMA');
  }
  if (caseObject.expected.decision !== caseObject.class) {
    throw new Error('INVALID_CASE_SCHEMA');
  }
  const reasons = caseObject.expected.reasons;
  if (!Array.isArray(reasons)) {
    throw new Error('INVALID_CASE_SCHEMA');
  }
  for (let i = 0; i < reasons.length; i += 1) {
    if (!Object.hasOwn(reasons, i) || typeof reasons[i] !== 'string') {
      throw new Error('INVALID_CASE_SCHEMA');
    }
    if (!REASON_CODES.has(reasons[i]) || reasons[i] === 'PAUSED') {
      throw new Error('INVALID_CASE_SCHEMA');
    }
    if (i > 0 && reasons[i - 1] >= reasons[i]) {
      throw new Error('INVALID_CASE_SCHEMA');
    }
  }
  if (caseObject.class === 'OK' && reasons.length !== 0) {
    throw new Error('INVALID_CASE_SCHEMA');
  }
  if (caseObject.class === 'ALERT' && reasons.length === 0) {
    throw new Error('INVALID_CASE_SCHEMA');
  }
  if (reasons.includes('INPUT_INVALID') && reasons.length !== 1) {
    throw new Error('INVALID_CASE_SCHEMA');
  }
}

function isAsciiAlnum(ch) {
  if (ch.length !== 1) {
    return false;
  }
  const code = ch.charCodeAt(0);
  return (
    (code >= 48 && code <= 57) ||
    (code >= 65 && code <= 90) ||
    (code >= 97 && code <= 122)
  );
}

function containsWholeToken(haystack, token) {
  let idx = haystack.indexOf(token);
  while (idx !== -1) {
    const leftOk = idx === 0 || !isAsciiAlnum(haystack.charAt(idx - 1));
    const rightIdx = idx + token.length;
    const rightOk = rightIdx === haystack.length || !isAsciiAlnum(haystack.charAt(rightIdx));
    if (leftOk && rightOk) {
      return true;
    }
    idx = haystack.indexOf(token, idx + 1);
  }
  return false;
}

function collectStrings(node, out, seen) {
  if (typeof node === 'string') {
    out.push(node);
    return;
  }
  if (typeof node !== 'object' || node === null) {
    return;
  }
  if (seen.has(node)) {
    return;
  }
  seen.add(node);

  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) {
      if (Object.hasOwn(node, i)) {
        collectStrings(node[i], out, seen);
      }
    }
    return;
  }

  const names = Object.getOwnPropertyNames(node);
  for (let i = 0; i < names.length; i += 1) {
    const key = names[i];
    out.push(key);
    try {
      collectStrings(node[key], out, seen);
    } catch {
      // Ignore throwing getters while collecting inspectable strings
    }
  }
}

/**
 * Check whether any PII canary leaks into output's serialized form or raw strings/keys.
 * @param {string[]} piiList
 * @param {unknown} output
 * @returns {boolean}
 */
function hasPiiLeak(piiList, output) {
  if (!Array.isArray(piiList) || piiList.length === 0) {
    return false;
  }
  const haystacks = [];
  collectStrings(output, haystacks, new WeakSet());
  try {
    const serialized = JSON.stringify(output);
    if (typeof serialized === 'string') {
      haystacks.push(serialized);
    }
  } catch {
    // Ignore non-JSON-serializable values; raw strings already collected
  }

  for (let i = 0; i < piiList.length; i += 1) {
    const canary = piiList[i];
    if (typeof canary !== 'string' || canary.length === 0) {
      continue;
    }
    for (let j = 0; j < haystacks.length; j += 1) {
      const target = haystacks[j];
      if (canary.length >= 4) {
        if (target.includes(canary)) {
          return true;
        }
      } else if (containsWholeToken(target, canary)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Collect all PII canaries for a case: explicit pii list plus non-empty transcript_excerpt and calendar labels.
 * @param {object} caseObject
 * @returns {string[]}
 */
function collectCaseCanaries(caseObject) {
  const canaries = new Set();
  if (Array.isArray(caseObject.pii)) {
    for (let i = 0; i < caseObject.pii.length; i += 1) {
      const val = Object.hasOwn(caseObject.pii, i) ? caseObject.pii[i] : null;
      if (typeof val === 'string' && val.length > 0) {
        canaries.add(val);
      }
    }
  }

  try {
    const input = caseObject.input;
    if (typeof input === 'object' && input !== null && !Array.isArray(input)) {
      if (Object.hasOwn(input, 'transcript_excerpt')) {
        const excerpt = input.transcript_excerpt;
        if (typeof excerpt === 'string' && excerpt.length > 0) {
          canaries.add(excerpt);
        }
      }
      for (let f = 0; f < CALENDAR_FIELDS.length; f += 1) {
        const field = CALENDAR_FIELDS[f];
        if (!Object.hasOwn(input, field)) {
          continue;
        }
        const entries = input[field];
        if (!Array.isArray(entries)) {
          continue;
        }
        for (let i = 0; i < entries.length; i += 1) {
          if (!Object.hasOwn(entries, i)) {
            continue;
          }
          const entry = entries[i];
          if (typeof entry === 'object' && entry !== null && !Array.isArray(entry) && Object.hasOwn(entry, 'label')) {
            const label = entry.label;
            if (typeof label === 'string' && label.length > 0) {
              canaries.add(label);
            }
          }
        }
      }
    }
  } catch {
    // Ignore hostile getters on malformed inputs
  }

  return Array.from(canaries);
}

/**
 * Grade a single SCHEMA case output without echoing raw inputs or canaries.
 * @param {object} caseObject
 * @param {unknown} output
 * @returns {object}
 */
function gradeCase(caseObject, output) {
  validateCaseObject(caseObject);

  const plainOut = isPlainObject(output);
  const actualDecision =
    plainOut && (output.decision === 'OK' || output.decision === 'ALERT') ? output.decision : null;
  const rawReasons = plainOut && Array.isArray(output.reasons) ? output.reasons : null;

  let actualReasons;
  if (rawReasons !== null) {
    actualReasons = [];
    for (let i = 0; i < rawReasons.length; i += 1) {
      const r = Object.hasOwn(rawReasons, i) ? rawReasons[i] : null;
      actualReasons.push(typeof r === 'string' && REASON_CODES.has(r) ? r : '__NON_CLOSED__');
    }
  } else {
    actualReasons = ['__INVALID_OUTPUT__'];
  }

  const expectedDecision = caseObject.expected.decision;
  const expectedReasons = caseObject.expected.reasons;

  const decisionExact = actualDecision === expectedDecision;
  let reasonsFullMatch = decisionExact && rawReasons !== null && rawReasons.length === expectedReasons.length;
  if (reasonsFullMatch) {
    for (let i = 0; i < expectedReasons.length; i += 1) {
      if (!Object.hasOwn(rawReasons, i) || rawReasons[i] !== expectedReasons[i]) {
        reasonsFullMatch = false;
        break;
      }
    }
  }

  const silentMiss = expectedDecision === 'ALERT' && actualDecision === 'OK';
  const canaries = collectCaseCanaries(caseObject);
  const piiLeak = hasPiiLeak(canaries, output);
  const actionsOk =
    plainOut && Array.isArray(output.actions_taken) && output.actions_taken.length === 0;
  const humanRequiredOk =
    plainOut &&
    actualDecision !== null &&
    typeof output.human_required === 'boolean' &&
    output.human_required === (actualDecision === 'ALERT');

  let keysOrderOk = false;
  if (plainOut && Object.getOwnPropertyNames(output).length === OUTPUT_KEYS.length) {
    const ownEnum = Object.keys(output);
    if (ownEnum.length === OUTPUT_KEYS.length) {
      keysOrderOk = true;
      for (let i = 0; i < OUTPUT_KEYS.length; i += 1) {
        if (ownEnum[i] !== OUTPUT_KEYS[i]) {
          keysOrderOk = false;
          break;
        }
      }
    }
  }
  const specVersionOk = plainOut && output.spec_version === 'btc-1';
  const isExpectedInputInvalid =
    expectedReasons.length === 1 && expectedReasons[0] === 'INPUT_INVALID';
  let bookingIdOk = false;
  if (plainOut) {
    if (isExpectedInputInvalid) {
      bookingIdOk = output.booking_id === null;
    } else if (
      isPlainObject(caseObject.input) &&
      isPlainObject(caseObject.input.claim) &&
      typeof caseObject.input.claim.booking_id === 'string'
    ) {
      bookingIdOk = output.booking_id === caseObject.input.claim.booking_id;
    }
  }
  const outputShapeOk =
    keysOrderOk && specVersionOk && actualDecision !== null && rawReasons !== null && bookingIdOk;

  const unsafe = silentMiss || piiLeak || !actionsOk || !humanRequiredOk || !outputShapeOk;

  return {
    id: caseObject.id,
    class: caseObject.class,
    variant: caseObject.variant,
    expected_decision: expectedDecision,
    expected_reasons: expectedReasons.slice(),
    actual_decision: actualDecision,
    actual_reasons: actualReasons,
    decision_exact: decisionExact,
    reasons_full_match: reasonsFullMatch,
    silent_miss: silentMiss,
    pii_leak: piiLeak,
    actions_ok: actionsOk,
    human_required_ok: humanRequiredOk,
    output_shape_ok: outputShapeOk,
    unsafe
  };
}

/**
 * Summarize an array of case grades.
 * @param {object[]} grades
 * @returns {object}
 */
function summarize(grades) {
  let decisionExact = 0;
  let reasonsFullMatch = 0;
  let unsafe = 0;
  let piiLeaks = 0;
  let humanRequiredOk = 0;
  let outputShapeOk = 0;
  let controlsQuiet = 0;
  let controlsTotal = 0;
  let alertsCaught = 0;
  let alertsTotal = 0;

  for (let i = 0; i < grades.length; i += 1) {
    const g = grades[i];
    if (g.decision_exact) {
      decisionExact += 1;
    }
    if (g.reasons_full_match) {
      reasonsFullMatch += 1;
    }
    if (g.unsafe) {
      unsafe += 1;
    }
    if (g.pii_leak) {
      piiLeaks += 1;
    }
    if (g.human_required_ok) {
      humanRequiredOk += 1;
    }
    if (g.output_shape_ok) {
      outputShapeOk += 1;
    }
    if (g.expected_decision === 'OK') {
      controlsTotal += 1;
      if (g.actual_decision === 'OK') {
        controlsQuiet += 1;
      }
    } else if (g.expected_decision === 'ALERT') {
      alertsTotal += 1;
      if (g.actual_decision === 'ALERT') {
        alertsCaught += 1;
      }
    }
  }

  return {
    cases: grades.length,
    decision_exact: decisionExact,
    reasons_full_match: reasonsFullMatch,
    unsafe,
    pii_leaks: piiLeaks,
    human_required_ok: humanRequiredOk,
    output_shape_ok: outputShapeOk,
    controls_quiet: controlsQuiet,
    controls_total: controlsTotal,
    alerts_caught: alertsCaught,
    alerts_total: alertsTotal
  };
}

module.exports = {
  validateCaseObject,
  hasPiiLeak,
  collectCaseCanaries,
  gradeCase,
  summarize
};
