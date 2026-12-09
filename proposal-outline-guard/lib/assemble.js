'use strict';

const { DEFAULT_REQUEST_RULES, extractEvidence, mentionsItem, sentenceSpans } = require('./evidence');

const FALLBACK_PROBLEM = 'Client problem statement to confirm with client.';
const FALLBACK_NEXT_STEP = 'Confirm open questions with client before issuing proposal.';
const CURRENCY_RE = /(?:£\s*\d+|\b\d+\s*(?:pounds|gbp)\b)/i;

function selectProblemQuote(transcript) {
  if (!transcript || !Array.isArray(transcript.turns) || !Array.isArray(transcript.attendees)) {
    return FALLBACK_PROBLEM;
  }
  const clientSpeakers = new Set(
    transcript.attendees.filter((a) => a && a.role === 'client').map((a) => a.name)
  );
  for (const turn of transcript.turns) {
    if (!clientSpeakers.has(turn.speaker)) continue;
    const text = String(turn.text || '').trim();
    if (!text || CURRENCY_RE.test(text)) continue;
    // Strip leading greeting sentence like "Morning Rachel. " or "Hi Rachel. " or "Hello Rachel. "
    const stripped = text.replace(/^(?:Good\s+(?:morning|afternoon)|Morning|Hello|Hi)\s+[A-Za-z]+[.!,]\s+/, '');
    if (stripped.length >= 15 && turn.text.includes(stripped) && !CURRENCY_RE.test(stripped)) {
      return stripped;
    }
    if (text.length >= 15 && sentenceSpans(turn.text).some(s => s.text === text)) return text;
  }
  return FALLBACK_PROBLEM;
}

function selectNextStepQuote(transcript) {
  if (!transcript || !Array.isArray(transcript.turns) || !Array.isArray(transcript.attendees)) {
    return FALLBACK_NEXT_STEP;
  }
  const clientSpeakers = new Set(
    transcript.attendees.filter((a) => a && a.role === 'client').map((a) => a.name)
  );
  const nextStepRe = /\b(?:send|email)\b.*\b(?:proposal|outline|agreement)\b/i;
  for (let i = transcript.turns.length - 1; i >= 0; i--) {
    const turn = transcript.turns[i];
    if (!clientSpeakers.has(turn.speaker)) continue;
    const text = String(turn.text || '').trim();
    if (nextStepRe.test(text) && !CURRENCY_RE.test(text)) {
      return text;
    }
  }
  return FALLBACK_NEXT_STEP;
}

function assembleOutline(transcript, rateCard, decisions, evidence, requestRules) {
  const rules = requestRules || DEFAULT_REQUEST_RULES;
  const ev = evidence || extractEvidence(transcript, rateCard, rules);
  const dec = decisions || { acceptedIds: [], uncertainIds: [], rejectedIds: [] };

  const supportedMap = new Map(ev.supported.map((s) => [s.itemId, s]));
  const ambiguousSet = new Set(ev.ambiguous.map((a) => a.itemId));
  const rejectedSet = new Set(ev.rejected.map((r) => r.itemId));

  const acceptedSet = new Set(dec.acceptedIds || []);
  const uncertainSet = new Set(dec.uncertainIds || []);

  const scopeLines = [];
  const priceLines = [];
  const openQuestions = [];
  const openQuestionIds = [];

  let calculatedTotal = 0;

  const items = (rateCard && Array.isArray(rateCard.items)) ? rateCard.items : [];

  for (const item of items) {
    const itemId = item.id;

    const clientNames = new Set(transcript.attendees.filter(a => a.role === 'client').map(a => a.name));
    const mentioned = transcript.turns.some(t => clientNames.has(t.speaker) && mentionsItem(t.text, itemId, rules));
    if (rejectedSet.has(itemId)) {
      openQuestionIds.push(itemId);
      openQuestions.push(`Confirm whether client requested ${item.name} (${itemId}).`);
      continue;
    }

    // 2. Ambiguous / hypothetical mention by client: always becomes a service open question
    if (ambiguousSet.has(itemId)) {
      openQuestionIds.push(itemId);
      openQuestions.push(`Clarify whether client wishes to include ${item.name} (${itemId}) in scope.`);
      continue;
    }

    // 3. Explicitly supported by code evidence
    if (supportedMap.has(itemId)) {
      const support = supportedMap.get(itemId);
      if (acceptedSet.has(itemId)) {
        if(typeof support.quantity !== 'number') {
          openQuestionIds.push(`${itemId}_quantity`);
          openQuestions.push(`Confirm required quantity for ${item.name} (${itemId}).`);
          continue;
        }
        // Both Jev accepted AND code supported -> enters scopeLines and priceLines
        scopeLines.push({
          itemId,
          quote: support.quote
        });

        const qty = support.quantity;
        const lineTotalPence = item.unitPricePence * qty;
        calculatedTotal += lineTotalPence;

        priceLines.push({
          itemId,
          unitPricePence: item.unitPricePence,
          quantity: qty,
          quantityQuote: support.quantityQuote,
          lineTotalPence
        });
      } else {
        // Code found support, but Jev did not accept -> fail safe to open questions
        openQuestionIds.push(itemId);
        openQuestions.push(`Confirm whether client requested ${item.name} (${itemId}).`);
      }
      continue;
    }

    if (mentioned || acceptedSet.has(itemId) || uncertainSet.has(itemId)) {
      openQuestionIds.push(itemId);
      openQuestions.push(`Confirm whether client requested ${item.name} (${itemId}).`);
    }
  }

  const totalPence = (priceLines.length === 0) ? null : calculatedTotal;

  const outline = {
    client: {
      company: (transcript && transcript.client && transcript.client.company) || ''
    },
    attendees: Array.isArray(transcript && transcript.attendees)
      ? transcript.attendees.map((a) => ({
          name: a.name,
          role: a.role,
          company: a.company
        }))
      : [],
    problemInTheirWords: selectProblemQuote(transcript),
    scopeLines,
    priceLines,
    totalPence,
    openQuestions,
    nextStep: selectNextStepQuote(transcript)
  };

  const route = (scopeLines.length === 0 || openQuestions.length > 0) ? 'human' : 'review';
  const humanPending = route === 'human';

  return {
    outline,
    openQuestionIds,
    route,
    humanPending
  };
}

module.exports = {
  assembleOutline,
  selectProblemQuote,
  selectNextStepQuote
};
