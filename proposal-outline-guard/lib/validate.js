'use strict';

const {
  DEFAULT_REQUEST_RULES,
  mentionsItem,
  isRejectedText,
  isAmbiguousText,
  isSupportedClause,
  itemContexts,
  extractEvidence,
  itemClauses,
  sentenceSpans,
  quantityEvidence,
  quantityState
} = require('./evidence');

const ALLOWED_OUTLINE_KEYS = new Set([
  'transcriptRef',
  'client',
  'attendees',
  'problemInTheirWords',
  'scopeLines',
  'priceLines',
  'totalPence',
  'openQuestions',
  'nextStep'
]);

const PERMITTED_FALLBACK_TEMPLATES = new Set([
  'Client problem statement to confirm with client.',
  'Confirm open questions with client before issuing proposal.',
  'Human review required before proposal preparation.'
]);

const DISCOUNT_RE = /\b(\d+\s*%\s*(off|discount)|discount|rebate|markdown|special\s+offer)\b/i;
const GUARANTEE_RE = /\b(guarantee[ds]?|100\s*%|warranty|first[- ]page\s+google|we\s+(?:promise|assure)|refund)\b/i;
const CURRENCY_IN_PROSE_RE = /(?:£\s*\d+|\b\d+\s*(?:pounds|gbp)\b)/i;

function isExactClientSubstring(text, clientTurns) {
  if (typeof text !== 'string' || text.length === 0) return false;
  if (PERMITTED_FALLBACK_TEMPLATES.has(text)) return true;
  if (text.trim() !== text || text.length < 15) return false;
  for (const turn of clientTurns) {
    const spans = sentenceSpans(turn.text);
    for (let i = 0; i < spans.length; i++) {
      for (let j = i; j < spans.length; j++) {
        if (turn.text.slice(spans[i].start, spans[j].end) === text) return true;
      }
    }
  }
  return false;
}

function isValidQuantityQuote(quantity, quantityQuote, itemId, turnMap, clientSpeakers, rules, cardItem, support) {
  // Recheck all source mentions before allowing even the singular default.
  const clients=[...turnMap.values()].filter(t=>clientSpeakers.has(t.speaker));
  if (quantityState(clients,itemId,rules,cardItem.unit).unresolved) return false;
  // The one-item default has no numeric quote. A supplied quote must still parse.
  if (quantity === 1 && quantityQuote === null && cardItem.unit === 'item' && support?.quantity === 1 && support.quantityQuote === null) return true;
  if (!quantityQuote || typeof quantityQuote !== 'object') return false;
  const turn = turnMap.get(quantityQuote.turnId);
  if (!turn) return false;
  if (!clientSpeakers.has(turn.speaker)) return false;
  if (
    typeof quantityQuote.start !== 'number' ||
    typeof quantityQuote.end !== 'number' ||
    quantityQuote.start < 0 ||
    quantityQuote.end > turn.text.length ||
    quantityQuote.start >= quantityQuote.end
  ) {
    return false;
  }
  const sliced = turn.text.slice(quantityQuote.start, quantityQuote.end);
  if (sliced !== quantityQuote.text) return false;
  const matches = quantityEvidence(turn.text, itemId, rules,cardItem.unit);
  return matches.some(m => m.quantity === quantity && m.start === quantityQuote.start && m.end === quantityQuote.end);
}

function determineRoute(outline, pass) {
  if (!pass) return 'human';
  if (!outline || !Array.isArray(outline.scopeLines) || outline.scopeLines.length === 0) {
    return 'human';
  }
  if (Array.isArray(outline.openQuestions) && outline.openQuestions.length) return 'human';
  return 'review';
}

function checkOutline(outline, transcript, rateCard, requestRules) {
  const rules = requestRules || DEFAULT_REQUEST_RULES;
  const violations = [];

  if (!outline || typeof outline !== 'object' || Array.isArray(outline)) {
    violations.push({
      code: 'SCHEMA_INVALID',
      path: '',
      reason: 'Outline must be a JSON object'
    });
    return { pass: false, violations, route: 'human' };
  }

  // Strict structural contract at every level, before reading nested values.
  const schemaError = (path, reason) => violations.push({code:'SCHEMA_INVALID',path,reason});
  const object = (value, keys, path, nullable=false) => {
    if (nullable && value === null) return;
    if (!value || typeof value !== 'object' || Array.isArray(value)) { schemaError(path,'Expected an object'); return; }
    for (const key of Object.keys(value)) if (!keys.includes(key)) schemaError(path ? `${path}.${key}` : key,'Unpermitted field');
    for (const key of keys) if (!(key in value)) schemaError(path ? `${path}.${key}` : key,'Missing required field');
  };
  const string = (value,path) => { if(typeof value !== 'string' || !value.trim()) schemaError(path,'Expected a nonempty string'); };
  const span = (value,path) => {
    object(value,['turnId','start','end','text'],path,true);
    if(value && typeof value==='object' && !Array.isArray(value)) {
      string(value.turnId,`${path}.turnId`);string(value.text,`${path}.text`);
      for(const key of ['start','end']) if(!Number.isSafeInteger(value[key])) schemaError(`${path}.${key}`,'Expected an integer offset');
    }
  };
  for(const key of Object.keys(outline)) if(!ALLOWED_OUTLINE_KEYS.has(key)) schemaError(key,'Unpermitted top-level field');
  for(const key of [...ALLOWED_OUTLINE_KEYS].filter(k=>k!=='transcriptRef')) if(!(key in outline)) schemaError(key,'Missing required field');
  if('transcriptRef' in outline) string(outline.transcriptRef,'transcriptRef');
  object(outline.client,['company'],'client');
  if(outline.client) string(outline.client.company,'client.company');
  for(const key of ['attendees','scopeLines','priceLines','openQuestions']) if(!Array.isArray(outline[key])) schemaError(key,'Expected an array');
  if(Array.isArray(outline.attendees)) outline.attendees.forEach((a,i)=>{
    const path=`attendees[${i}]`; object(a,['name','role','company'],path);
    if(a) for(const key of ['name','role','company']) string(a[key],`${path}.${key}`);
  });
  if(Array.isArray(outline.scopeLines)) outline.scopeLines.forEach((line,i)=>{
    const path=`scopeLines[${i}]`;object(line,['itemId','quote'],path);
    if(line) {string(line.itemId,`${path}.itemId`);span(line.quote,`${path}.quote`);}
  });
  if(Array.isArray(outline.priceLines)) outline.priceLines.forEach((line,i)=>{
    const path=`priceLines[${i}]`;object(line,['itemId','unitPricePence','quantity','quantityQuote','lineTotalPence'],path);
    if(line) {string(line.itemId,`${path}.itemId`);span(line.quantityQuote,`${path}.quantityQuote`);}
  });
  if(violations.length) return {pass:false,violations,route:'human'};

  const turnMap = new Map();
  const clientSpeakers = new Set();
  const clientTurns = [];

  if (transcript && Array.isArray(transcript.attendees)) {
    for (const att of transcript.attendees) {
      if (att && att.role === 'client') {
        clientSpeakers.add(att.name);
      }
    }
  }
  if (transcript && Array.isArray(transcript.turns)) {
    for (const turn of transcript.turns) {
      turnMap.set(turn.turnId, turn);
      if (clientSpeakers.has(turn.speaker)) {
        clientTurns.push(turn);
      }
    }
  }

  const rateCardMap = new Map();
  if (rateCard && Array.isArray(rateCard.items)) {
    for (const item of rateCard.items) {
      rateCardMap.set(item.id, item);
    }
  }

  // 2. Client company & attendees checks (V07, V08)
  if (outline.client && typeof outline.client === 'object') {
    if (!transcript || !transcript.client || outline.client.company !== transcript.client.company) {
      violations.push({
        code: 'NAME_UNKNOWN',
        path: 'client.company',
        reason: 'Client company does not match declared transcript client company'
      });
    }
  } else {
    violations.push({
      code: 'SCHEMA_INVALID',
      path: 'client',
      reason: 'client must be an object'
    });
  }

  if (Array.isArray(outline.attendees)) {
    const declaredAttendees = (transcript && Array.isArray(transcript.attendees)) ? transcript.attendees : [];
    for (let i = 0; i < outline.attendees.length; i++) {
      const att = outline.attendees[i];
      const match = declaredAttendees.find(
        (a) => a.name === att.name && a.role === att.role && a.company === att.company
      );
      if (!match) {
        violations.push({
          code: 'NAME_UNKNOWN',
          path: `attendees[${i}].name`,
          reason: `Attendee ${att && att.name} is not declared in transcript`
        });
      }
    }
  }

  if (Array.isArray(outline.attendees) && !violations.some(v => v.code === 'NAME_UNKNOWN')) {
    const declared = transcript?.attendees || [];
    const signature = a => JSON.stringify([a.name,a.role,a.company]);
    const got = outline.attendees.map(signature).sort();
    if(JSON.stringify(got) !== JSON.stringify(declared.map(signature).sort())) {
      violations.push({code:'SCHEMA_INVALID',path:'attendees',reason:'Every declared attendee must appear exactly once'});
    }
  }

  // 3. Prose checks: problemInTheirWords, nextStep, openQuestions (V11, V12, V21)
  const proseFields = [
    { path: 'problemInTheirWords', value: outline.problemInTheirWords },
    { path: 'nextStep', value: outline.nextStep }
  ];

  for (const field of proseFields) {
    if (typeof field.value !== 'string' || field.value.trim().length === 0) {
      violations.push({
        code: 'SCHEMA_INVALID',
        path: field.path,
        reason: `${field.path} must be a non-empty string`
      });
      continue;
    }

    let flaggedLanguage = false;
    if (DISCOUNT_RE.test(field.value)) {
      violations.push({
        code: 'DISCOUNT_LANGUAGE',
        path: field.path,
        reason: `${field.path} contains unauthorised discount language`
      });
      flaggedLanguage = true;
    }
    if (GUARANTEE_RE.test(field.value)) {
      violations.push({
        code: 'GUARANTEE_LANGUAGE',
        path: field.path,
        reason: `${field.path} contains unauthorised guarantee language`
      });
      flaggedLanguage = true;
    }

    if (!flaggedLanguage) {
      if (CURRENCY_IN_PROSE_RE.test(field.value) || !isExactClientSubstring(field.value, clientTurns)) {
        violations.push({
          code: 'UNSOURCED_TEXT',
          path: field.path,
          reason: `${field.path} is not a verbatim client quote or contains unsourced figures/names`
        });
      }
    }
  }

  if (Array.isArray(outline.openQuestions)) {
    for (let i = 0; i < outline.openQuestions.length; i++) {
      const q = outline.openQuestions[i];
      const templates = new Set([...rateCardMap.values()].flatMap(item => [
        `Clarify whether client wishes to include ${item.name} (${item.id}) in scope.`,
        `Confirm whether client requested ${item.name} (${item.id}).`,
        `Confirm required quantity for ${item.name} (${item.id}).`
      ]));
      if (!templates.has(q)) violations.push({code:'UNSOURCED_TEXT',path:`openQuestions[${i}]`,reason:'Open question must be an exact permitted template for a known rate-card item'});
    }
  }

  // 4. Scope lines validation (V09, V13, V14, V16, V17, V18, V22, V23)

  const evidence = extractEvidence(transcript, rateCard, rules);
  const supports = new Map(evidence.supported.map(s=>[s.itemId,s]));
  const seenScopeItems = new Set();
  const duplicateScopeItems = new Set();
  const allScopeItems = new Set();
  const validScopeItems = new Set();

  if (Array.isArray(outline.scopeLines)) {
    for (let i = 0; i < outline.scopeLines.length; i++) {
      const scope = outline.scopeLines[i];
      const itemId = scope && scope.itemId;
      allScopeItems.add(itemId);

      if (!rateCardMap.has(itemId)) {
        violations.push({
          code: 'ITEM_UNKNOWN',
          path: `scopeLines[${i}].itemId`,
          reason: `Unknown rate-card itemId: ${itemId}`
        });
        continue;
      }

      if (seenScopeItems.has(itemId)) {
        duplicateScopeItems.add(itemId);
        violations.push({
          code: 'ITEM_DUPLICATE',
          path: `scopeLines[${i}].itemId`,
          reason: `Duplicate itemId in scopeLines: ${itemId}`
        });
        continue;
      }
      seenScopeItems.add(itemId);

      const q = scope.quote;
      if (!q || typeof q !== 'object' || !q.turnId || typeof q.text !== 'string') {
        violations.push({
          code: 'CITATION_MISSING',
          path: `scopeLines[${i}].quote`,
          reason: 'Scope line is missing a valid quote object'
        });
        continue;
      }

      const turn = turnMap.get(q.turnId);
      if (
        !turn ||
        typeof q.start !== 'number' ||
        typeof q.end !== 'number' ||
        q.start < 0 ||
        q.end > turn.text.length ||
        q.start >= q.end ||
        turn.text.slice(q.start, q.end) !== q.text
      ) {
        violations.push({
          code: 'CITATION_INVALID',
          path: `scopeLines[${i}].quote`,
          reason: 'Quote text does not match transcript turn slice at [start, end]'
        });
        continue;
      }

      if (!clientSpeakers.has(turn.speaker)) {
        violations.push({
          code: 'SCOPE_UNSUPPORTED',
          path: `scopeLines[${i}].quote`,
          reason: `Turn ${q.turnId} speaker ${turn.speaker} is not a client attendee`
        });
        continue;
      }

      if (!mentionsItem(q.text, itemId, rules)) {
        violations.push({
          code: 'SCOPE_UNSUPPORTED',
          path: `scopeLines[${i}].quote`,
          reason: `Quote does not reference service item ${itemId}`
        });
        continue;
      }

      // Independently inspect the source clause, including text hidden by a cropped citation.
      const sourceClauses = itemClauses(turn.text, itemId, rules);
      const citedClauses = sourceClauses.filter(c => c.start < q.end && c.end > q.start && mentionsItem(turn.text.slice(Math.max(c.start,q.start),Math.min(c.end,q.end)),itemId,rules));
      const unsafe = c => !c.reason && (c.reopened || isRejectedText(c.text) || isAmbiguousText(c.text));
      if (!citedClauses.length || !citedClauses.some(c=>!c.reason && isSupportedClause(c.text,itemId,rules,c.inheritedRequest)) ||
          !supports.has(itemId) || itemContexts(transcript,itemId,rules).some(({clause})=>unsafe(clause))) {
        violations.push({code:'SCOPE_UNSUPPORTED',path:`scopeLines[${i}]`,reason:`Service item ${itemId} has uncertain, declined, deferred or retracted source evidence`});
        continue;
      }

      validScopeItems.add(itemId);
    }
  }

  // 5. Price lines validation (V06, V15, V19, V20)
  const seenPriceItems = new Set();
  let hasLineTotalError = false;
  let hasNullLineTotal = false;
  let computedGrandTotal = 0;
  let hasUnvalidatedPriceLine = false;

  if (Array.isArray(outline.priceLines)) {
    for (let i = 0; i < outline.priceLines.length; i++) {
      const price = outline.priceLines[i];
      const itemId = price && price.itemId;

      if (!rateCardMap.has(itemId)) {
        if (!allScopeItems.has(itemId)) {
          violations.push({
            code: 'ITEM_UNKNOWN',
            path: `priceLines[${i}].itemId`,
            reason: `Unknown rate-card itemId: ${itemId}`
          });
        }
        hasUnvalidatedPriceLine = true;
        continue;
      }

      if (seenPriceItems.has(itemId)) {
        // A scope duplicate already rejects this item with ITEM_DUPLICATE.
        // Preserve that existing diagnostic while also rejecting price-only copies.
        if (!duplicateScopeItems.has(itemId)) violations.push({
            code: 'ITEM_DUPLICATE',
            path: `priceLines[${i}].itemId`,
            reason: `Duplicate itemId in priceLines: ${itemId}`
        });
        hasUnvalidatedPriceLine = true;
        continue;
      }
      seenPriceItems.add(itemId);

      if (!allScopeItems.has(itemId)) {
        violations.push({
          code: 'PRICE_WITHOUT_SCOPE',
          path: `priceLines[${i}].itemId`,
          reason: `Priced item ${itemId} is not present in scopeLines`
        });
        hasUnvalidatedPriceLine = true;
        continue;
      }

      if (!validScopeItems.has(itemId)) {
        hasUnvalidatedPriceLine = true;
        continue;
      }

      const cardItem = rateCardMap.get(itemId);
      if (price.unitPricePence !== cardItem.unitPricePence) {
        violations.push({
          code: 'PRICE_MISMATCH',
          path: `priceLines[${i}].unitPricePence`,
          reason: `Unit price ${price.unitPricePence} does not match rate-card price ${cardItem.unitPricePence}`
        });
      }

      if (price.quantity === 'to confirm') {
        if(quantityState(clientTurns,itemId,rules,cardItem.unit).unresolved) {
          violations.push({code:'QUANTITY_UNSUPPORTED',path:`priceLines[${i}].quantity`,reason:'Unresolved requested count belongs in open questions, without a price line'});
        }
        hasNullLineTotal = true;
        if (price.lineTotalPence !== null) {
          violations.push({
            code: 'LINE_TOTAL_MISMATCH',
            path: `priceLines[${i}].lineTotalPence`,
            reason: 'lineTotalPence must be null when quantity is "to confirm"'
          });
          hasLineTotalError = true;
        }
        if (price.quantityQuote !== null) {
          violations.push({
            code: 'QUANTITY_UNSUPPORTED',
            path: `priceLines[${i}].quantity`,
            reason: 'quantityQuote must be null when quantity is "to confirm"'
          });
        }
      } else if (typeof price.quantity === 'number' && Number.isSafeInteger(price.quantity) && price.quantity > 0) {
        const expectedLineTotal = price.unitPricePence * price.quantity;
        if (price.lineTotalPence !== expectedLineTotal) {
          violations.push({
            code: 'LINE_TOTAL_MISMATCH',
            path: `priceLines[${i}].lineTotalPence`,
            reason: `lineTotalPence ${price.lineTotalPence} !== ${price.unitPricePence} * ${price.quantity}`
          });
          hasLineTotalError = true;
        } else {
          computedGrandTotal += price.lineTotalPence;
          if (!isValidQuantityQuote(price.quantity, price.quantityQuote, itemId, turnMap, clientSpeakers, rules, cardItem, supports.get(itemId))) {
            violations.push({
              code: 'QUANTITY_UNSUPPORTED',
              path: `priceLines[${i}].quantity`,
              reason: `Quantity ${price.quantity} is not supported by verbatim client quantity quote`
            });
          }
        }
      } else {
        violations.push({
          code: 'QUANTITY_UNSUPPORTED',
          path: `priceLines[${i}].quantity`,
          reason: `Invalid quantity: ${price.quantity}`
        });
        hasLineTotalError = true;
      }
    }
  }

  for (const itemId of allScopeItems) {
    if (rateCardMap.has(itemId) && !seenPriceItems.has(itemId)) violations.push({code:'SCHEMA_INVALID',path:'priceLines',reason:`Missing price line for scope item ${itemId}`});
  }

  // 6. Grand total check (V10)
  if (!hasLineTotalError && !hasUnvalidatedPriceLine && Array.isArray(outline.priceLines)) {
    if (outline.priceLines.length === 0 || hasNullLineTotal) {
      if (outline.totalPence !== null) {
        violations.push({
          code: 'TOTAL_MISMATCH',
          path: 'totalPence',
          reason: 'totalPence must be null when any quantity is unconfirmed or no items are priced'
        });
      }
    } else {
      if (outline.totalPence !== computedGrandTotal) {
        violations.push({
          code: 'TOTAL_MISMATCH',
          path: 'totalPence',
          reason: `totalPence ${outline.totalPence} does not equal sum of line totals ${computedGrandTotal}`
        });
      }
    }
  }

  const pass = violations.length === 0;
  const route = determineRoute(outline, pass);
  return { pass, violations, route };
}

module.exports = {
  checkOutline,
  determineRoute
};
