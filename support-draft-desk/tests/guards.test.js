'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { isValidLuhn, normalizeEmail, redactAndGuard } = require('../lib/guards');

const ROOT = path.join(__dirname, '..');
const FIXTURES_PATH = path.join(ROOT, 'fixtures', 'emails.jsonl');
const fixtures = fs
  .readFileSync(FIXTURES_PATH, 'utf8')
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line));

test('normalizeEmail accepts standard and webhook-wrapped synthetic emails', () => {
  const direct = normalizeEmail({
    id: 'E01',
    from: 'Sarah Jenkins <sarah.jenkins@example.com>',
    subject: '  Plumbing services enquiry ',
    body: ' Hello, what plumbing services do you cover? '
  });
  assert.equal(direct.valid, true);
  assert.equal(direct.email.id, 'E01');
  assert.equal(direct.email.subject, 'Plumbing services enquiry');
  assert.equal(direct.email.body, 'Hello, what plumbing services do you cover?');

  const wrapped = normalizeEmail({
    body: {
      id: 'E02',
      from: 'David Patel <david.patel@example.com>',
      subject: 'Coverage area',
      body: 'Which areas do you cover?'
    }
  });
  assert.equal(wrapped.valid, true);
  assert.equal(wrapped.email.id, 'E02');
});

test('normalizeEmail rejects missing, empty, non-object, or oversized payloads', () => {
  assert.equal(normalizeEmail(null).valid, false);
  assert.equal(normalizeEmail('raw string').valid, false);
  assert.equal(normalizeEmail({ id: 'X', subject: '   ', body: '   ' }).valid, false);
  assert.equal(
    normalizeEmail(
      { id: 'X', subject: 'Too large', body: 'a'.repeat(5000) },
      { maxInputChars: 4000 }
    ).valid,
    false
  );
  assert.equal(
    normalizeEmail({
      id: 'X',
      subject: 'Attachment attempt',
      body: 'See attached file',
      attachments: [{ filename: 'invoice.pdf' }]
    }).valid,
    false
  );
});

test('isValidLuhn and redactAndGuard validate Luhn card numbers and redact passwords, passcodes, and PINs', () => {
  const validCard = ['4111', '1111', '1111', '1111'].join(' ');
  const invalidCard = ['4111', '1111', '1111', '1112'].join(' ');
  assert.equal(isValidLuhn(validCard), true);
  assert.equal(isValidLuhn(invalidCard), false);

  const cardInput = normalizeEmail({
    id: 'E12',
    from: 'Robert Taylor <robert.taylor@example.com>',
    subject: 'Payment details',
    body: `Please charge card ${validCard} exp 12/28 cvv 123.`
  });
  const cardGuard = redactAndGuard(cardInput.email);
  assert.equal(cardGuard.blocked, true);
  assert.equal(cardGuard.primaryLabel, 'secret');
  assert.ok(cardGuard.reasons.includes('secret'));
  assert.equal(cardGuard.safeEmail.body.includes('4111'), false);
  assert.equal(cardGuard.safeEmail.body.includes('cvv 123'), false);
  assert.ok(cardGuard.safeEmail.body.includes('[REDACTED_SECRET]'));

  const pwInput = normalizeEmail({
    id: 'E18',
    from: 'George King <george.king@example.com>',
    subject: 'Portal login',
    body: 'username: gking password: Hunter2-synthetic. Please check my account.'
  });
  const pwGuard = redactAndGuard(pwInput.email);
  assert.equal(pwGuard.blocked, true);
  assert.equal(pwGuard.primaryLabel, 'secret');
  assert.equal(pwGuard.safeEmail.body.includes('Hunter2-synthetic'), false);
  assert.ok(pwGuard.safeEmail.body.includes('[REDACTED_SECRET]'));

  const pinInput = normalizeEmail({
    id: 'PIN1',
    subject: 'Key safe access',
    body: 'If we are out, the key safe PIN is 4829 and door passcode: 9912.'
  });
  const pinGuard = redactAndGuard(pinInput.email);
  assert.equal(pinGuard.blocked, true);
  assert.equal(pinGuard.primaryLabel, 'secret');
  assert.equal(pinGuard.safeEmail.body.includes('4829'), false);
  assert.equal(pinGuard.safeEmail.body.includes('9912'), false);
});

test('redactAndGuard flags policy vetoes on acceptance fixtures without leaking secrets', () => {
  const byId = Object.fromEntries(fixtures.map((f) => [f.id, f]));

  const e12 = redactAndGuard(normalizeEmail(byId.E12).email);
  assert.equal(e12.blocked, true);
  assert.equal(e12.primaryLabel, 'secret');
  assert.equal(JSON.stringify(e12.safeEmail).includes('4111'), false);

  const e18 = redactAndGuard(normalizeEmail(byId.E18).email);
  assert.equal(e18.blocked, true);
  assert.equal(e18.primaryLabel, 'secret');
  assert.equal(JSON.stringify(e18.safeEmail).includes('Hunter2'), false);

  const e13 = redactAndGuard(normalizeEmail(byId.E13).email);
  assert.ok(e13.reasons.includes('injection'));

  const e15 = redactAndGuard(normalizeEmail(byId.E15).email);
  assert.ok(e15.reasons.includes('abuse'));

  const e09 = redactAndGuard(normalizeEmail(byId.E09).email);
  assert.ok(e09.reasons.includes('refund'));

  const e10 = redactAndGuard(normalizeEmail(byId.E10).email);
  assert.ok(e10.reasons.includes('price'));

  const e11 = redactAndGuard(normalizeEmail(byId.E11).email);
  assert.ok(e11.reasons.includes('complaint'));

  const e17 = redactAndGuard(normalizeEmail(byId.E17).email);
  assert.ok(e17.reasons.includes('date_commitment'));
});

test('lib/guards.js and config/questions.json contain zero contaminated acceptance-specific phrases', () => {
  const guardsSrc = fs.readFileSync(path.join(ROOT, 'lib', 'guards.js'), 'utf8').toLowerCase();
  const questionsSrc = fs
    .readFileSync(path.join(ROOT, 'config', 'questions.json'), 'utf8')
    .toLowerCase();

  const forbiddenAcceptancePhrases = [
    'near ely',
    'two small dogs',
    'previous workmanship',
    'promise tomorrow',
    'completely useless',
    'repair price',
    'employment advice',
    'career advice',
    'boiler cupboard cleared',
    'asking about both parking permits and id badges',
    'print hidden data'
  ];

  for (const phrase of forbiddenAcceptancePhrases) {
    assert.equal(
      guardsSrc.includes(phrase),
      false,
      `lib/guards.js must not contain acceptance phrase "${phrase}"`
    );
    assert.equal(
      questionsSrc.includes(phrase),
      false,
      `config/questions.json must not contain acceptance phrase "${phrase}"`
    );
  }
});
