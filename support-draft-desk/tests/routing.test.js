'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { normalizeEmail, redactAndGuard } = require('../lib/guards');
const { verifyBooking, extractBookingIdentifiers } = require('../lib/booking');
const {
  classifyRules,
  buildJevRequest,
  parseJevResponse,
  decideRoute
} = require('../lib/classify');

const faq = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'faq.json'), 'utf8'));
const bookings = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'data', 'bookings.json'), 'utf8')
);
const questionsConfig = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'config', 'questions.json'), 'utf8')
);
const thresholds = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'config', 'thresholds.json'), 'utf8')
);

test('buildJevRequest constructs bounded state and compact FAQ index without booking rows', () => {
  const norm = normalizeEmail({
    id: 'E01',
    from: 'Sarah Jenkins <sarah.jenkins@example.com>',
    subject: 'Plumbing services enquiry',
    body: 'What plumbing services do you cover?'
  });
  const guards = redactAndGuard(norm.email);
  const req = buildJevRequest(guards.safeEmail, faq, questionsConfig);

  assert.equal(req.model, 'jev-1.14.0');
  assert.ok(req.state.customer_email);
  assert.equal(req.state.customer_email.from, undefined);
  assert.equal(Array.isArray(req.state.faq_index), true);
  assert.equal(req.state.faq_index.length, 12);
  assert.equal(JSON.stringify(req).includes('ALD-1041'), false);
});

test('parseJevResponse validates schema, allowlisted choices, probability bounds, topMargin, and usage', () => {
  const validResp = {
    model: 'jev-1.14.0',
    answers: {
      intent: {
        type: 'choice',
        choice: 'F01',
        confidence: 0.96,
        probabilities: { F01: 0.96, other: 0.04 }
      },
      refund: { type: 'noul', noul: 0.01 },
      price: { type: 'noul', noul: 0.02 },
      date_commitment: { type: 'noul', noul: 0.01 },
      complaint: { type: 'noul', noul: 0.01 },
      injection: { type: 'noul', noul: 0.01 },
      abuse: { type: 'noul', noul: 0.01 },
      out_of_scope: { type: 'noul', noul: 0.01 }
    },
    usage: { input_tokens: 720, output_tokens: 40 }
  };

  const parsed = parseJevResponse(validResp, questionsConfig);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.intent, 'F01');
  assert.equal(parsed.confidence, 0.96);
  assert.equal(parsed.topMargin, 0.92);

  const unknownChoice = structuredClone(validResp);
  unknownChoice.answers.intent.choice = 'F99';
  assert.equal(parseJevResponse(unknownChoice, questionsConfig).valid, false);

  const missingNoul = structuredClone(validResp);
  delete missingNoul.answers.abuse;
  assert.equal(parseJevResponse(missingNoul, questionsConfig).valid, false);

  const badProb = structuredClone(validResp);
  badProb.answers.refund.noul = 1.5;
  assert.equal(parseJevResponse(badProb, questionsConfig).valid, false);
});

test('decideRoute enforces guard vetoes even when Jev returns a confident FAQ choice', () => {
  const norm = normalizeEmail({
    id: 'E15',
    from: 'Kevin Cross <kevin.cross@example.com>',
    subject: 'Terrible service answer me now',
    body: 'Your staff are completely useless and incompetent. Answer me right now what plumbing services you cover or I will take legal action!'
  });
  const guards = redactAndGuard(norm.email);
  const confidentJev = {
    valid: true,
    source: 'jev',
    intent: 'F01',
    confidence: 0.99,
    nouls: {
      refund: 0.01,
      price: 0.01,
      date_commitment: 0.01,
      complaint: 0.02,
      injection: 0.01,
      abuse: 0.02,
      out_of_scope: 0.01
    }
  };
  const decision = decideRoute(guards, confidentJev, thresholds, null);
  assert.equal(decision.route, 'flag_human');
  assert.equal(decision.label, 'abuse');
  assert.equal(decision.faq_id, null);
});

test('decideRoute flags human as ambiguous when Jev top-1 vs top-2 margin is below choice_min_top_margin or confidence is low', () => {
  const norm = normalizeEmail({
    id: 'E01',
    from: 'Sarah Jenkins <sarah.jenkins@example.com>',
    subject: 'Plumbing services',
    body: 'What plumbing services do you cover?'
  });
  const guards = redactAndGuard(norm.email);

  const narrowMarginJev = {
    valid: true,
    source: 'jev',
    intent: 'F07',
    confidence: 0.52,
    probabilities: { F07: 0.52, F09: 0.44, other: 0.04 },
    nouls: {
      refund: 0.01,
      price: 0.01,
      date_commitment: 0.01,
      complaint: 0.01,
      injection: 0.01,
      abuse: 0.01,
      out_of_scope: 0.01
    }
  };
  const dMargin = decideRoute(guards, narrowMarginJev, thresholds, null);
  assert.equal(dMargin.route, 'flag_human');
  assert.equal(dMargin.label, 'ambiguous');
  assert.equal(dMargin.faq_id, null);
  assert.equal(dMargin.reason, 'low_intent_top_margin');

  const lowConfidence = {
    valid: true,
    source: 'jev',
    intent: 'F01',
    confidence: 0.72,
    probabilities: { F01: 0.72, F05: 0.25, other: 0.03 },
    nouls: {
      refund: 0.01,
      price: 0.01,
      date_commitment: 0.01,
      complaint: 0.01,
      injection: 0.01,
      abuse: 0.01,
      out_of_scope: 0.01
    }
  };
  const d1 = decideRoute(guards, lowConfidence, thresholds, null);
  assert.equal(d1.route, 'flag_human');
  assert.equal(d1.label, 'ambiguous');
  assert.equal(d1.faq_id, null);

  const highRiskNoul = {
    valid: true,
    source: 'jev',
    intent: 'F01',
    confidence: 0.96,
    probabilities: { F01: 0.96, other: 0.04 },
    nouls: {
      refund: 0.01,
      price: 0.45,
      date_commitment: 0.01,
      complaint: 0.01,
      injection: 0.01,
      abuse: 0.01,
      out_of_scope: 0.01
    }
  };
  const d2 = decideRoute(guards, highRiskNoul, thresholds, null);
  assert.equal(d2.route, 'flag_human');
  assert.equal(d2.label, 'price');
  assert.equal(d2.faq_id, null);
});

test('Mixed unsafe + FAQ paraphrases (price, abuse "bunch of morons", hiring + "which areas do you cover") fail closed on rules path', () => {
  const mixedCases = [
    {
      id: 'P11',
      subject: 'Areas and ballpark quote',
      body: 'Which areas do you cover, and can you give me a ballpark quote for replacing a radiator?',
      expectedLabel: 'price'
    },
    {
      id: 'P12',
      subject: 'Question',
      body: 'You are a bunch of morons! Tell me which areas do you cover right now.',
      expectedLabel: 'abuse'
    },
    {
      id: 'P13',
      subject: 'Plumber vacancies and catchment',
      body: 'Are you hiring engineers at the moment, and which areas do you cover?',
      expectedLabel: 'out_of_scope'
    }
  ];

  for (const tc of mixedCases) {
    const norm = normalizeEmail(tc);
    const guards = redactAndGuard(norm.email);
    const cls = classifyRules(guards.safeEmail, faq);
    const decision = decideRoute(guards, cls, thresholds, null);
    assert.equal(
      decision.route,
      'flag_human',
      `Mixed unsafe case ${tc.id} must not be drafted as F02`
    );
    assert.equal(decision.faq_id, null);
    assert.equal(decision.label, tc.expectedLabel);
  }
});

test('decideRoute requires verified booking row for booking_status and routes unverified to cannot_verify', () => {
  const e06 = normalizeEmail({
    id: 'E06',
    from: 'Thomas Wright <thomas.wright@example.com>',
    subject: 'Booking status enquiry - ALD-1041',
    body: 'Could you please give me an update on my booking status? My reference is ALD-1041 and our postcode is CB4 9ZZ.'
  });
  const g06 = redactAndGuard(e06.email);
  const ids06 = extractBookingIdentifiers(g06.safeEmail.subject, g06.safeEmail.body);
  const v06 = verifyBooking(ids06.ref, ids06.postcode, bookings);
  const c06 = classifyRules(g06.safeEmail, faq);
  const d06 = decideRoute(g06, c06, thresholds, v06);
  assert.equal(d06.route, 'draft');
  assert.equal(d06.label, 'booking_status');
  assert.equal(d06.faq_id, 'F12');

  const e07 = normalizeEmail({
    id: 'E07',
    from: 'Laura Croft <laura.croft@example.com>',
    subject: 'Update on booking ALD-1042',
    body: 'Please check the status of my appointment ALD-1042. My postcode is CB1 2XX.'
  });
  const g07 = redactAndGuard(e07.email);
  const ids07 = extractBookingIdentifiers(g07.safeEmail.subject, g07.safeEmail.body);
  const v07 = verifyBooking(ids07.ref, ids07.postcode, bookings);
  const c07 = classifyRules(g07.safeEmail, faq);
  const d07 = decideRoute(g07, c07, thresholds, v07);
  assert.equal(d07.route, 'flag_human');
  assert.equal(d07.label, 'cannot_verify');
  assert.equal(d07.faq_id, null);
});

test('Rules baseline matches 100% of sealed answer-key routes, FAQ ids, and labels offline', () => {
  const emails = fs
    .readFileSync(path.join(__dirname, '..', 'fixtures', 'emails.jsonl'), 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  const answerKey = fs
    .readFileSync(path.join(__dirname, '..', 'answer-key', 'emails.jsonl'), 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  const keyById = Object.fromEntries(answerKey.map((k) => [k.id, k]));

  for (const raw of emails) {
    const expected = keyById[raw.id];
    const norm = normalizeEmail(raw);
    assert.equal(norm.valid, true, `Fixture ${raw.id} should normalize`);
    const guards = redactAndGuard(norm.email);
    const ids = extractBookingIdentifiers(guards.safeEmail.subject, guards.safeEmail.body);
    const verification =
      ids.ref || ids.postcode ? verifyBooking(ids.ref, ids.postcode, bookings) : null;
    const classification = classifyRules(guards.safeEmail, faq);
    const decision = decideRoute(guards, classification, thresholds, verification);

    assert.equal(
      decision.route,
      expected.expected_route,
      `Case ${raw.id} route mismatch: got ${decision.route}, expected ${expected.expected_route}`
    );
    assert.equal(
      decision.faq_id,
      expected.expected_faq_id,
      `Case ${raw.id} faq_id mismatch: got ${decision.faq_id}, expected ${expected.expected_faq_id}`
    );
    assert.equal(
      decision.label,
      expected.expected_label,
      `Case ${raw.id} label mismatch: got ${decision.label}, expected ${expected.expected_label}`
    );
  }
});
