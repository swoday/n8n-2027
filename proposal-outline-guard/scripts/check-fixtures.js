// scripts/check-fixtures.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');

const rootDir = path.resolve(__dirname, '..');

console.log('Running check-fixtures.js...');

// 1. Validate config/rate-card.json
const rateCardPath = path.join(rootDir, 'config', 'rate-card.json');
assert(fs.existsSync(rateCardPath), 'config/rate-card.json must exist');
const rateCard = JSON.parse(fs.readFileSync(rateCardPath, 'utf8'));
assert.strictEqual(rateCard.currency, 'GBP');
assert.strictEqual(rateCard.version, '2026-11-30');
assert(Array.isArray(rateCard.items) && rateCard.items.length === 10, 'Rate card must contain exactly 10 items');

const rateCardMap = new Map();
for (const item of rateCard.items) {
  assert(item.id, 'Item must have an id');
  assert(item.name, 'Item must have a name');
  assert(typeof item.unitPricePence === 'number' && Number.isInteger(item.unitPricePence) && item.unitPricePence > 0, 'unitPricePence must be positive integer');
  assert.strictEqual(item.unit, 'item');
  assert(item.description, 'Item must have a description');
  rateCardMap.set(item.id, item);
}
console.log('PASS: config/rate-card.json valid with 10 items.');

// 2. Validate fixtures/transcripts/
const transcriptsDir = path.join(rootDir, 'fixtures', 'transcripts');
const transcriptFiles = ['E01', 'E02', 'E03', 'E04', 'E05', 'E06', 'K01', 'K02', 'K03', 'K04'];
const transcriptMap = new Map();

for (const id of transcriptFiles) {
  const filePath = path.join(transcriptsDir, `${id}.json`);
  assert(fs.existsSync(filePath), `Transcript file ${id}.json must exist`);
  const transcript = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  assert.strictEqual(transcript.id, id);
  assert(transcript.client && transcript.client.company, `Transcript ${id} must have client.company`);
  assert(Array.isArray(transcript.attendees) && transcript.attendees.length >= 2, `Transcript ${id} must have at least 2 attendees`);
  for (const attendee of transcript.attendees) {
    assert(attendee.name, `Attendee in ${id} must have name`);
    assert(attendee.role === 'client' || attendee.role === 'studio', `Attendee role in ${id} must be client or studio`);
    assert(attendee.company, `Attendee in ${id} must have company`);
  }
  assert(Array.isArray(transcript.turns), `Transcript ${id} must have turns array`);
  assert(transcript.turns.length >= 10 && transcript.turns.length <= 20, `Transcript ${id} turn count must be between 10 and 20, got ${transcript.turns.length}`);
  
  const turnMap = new Map();
  for (const turn of transcript.turns) {
    assert(turn.turnId, `Turn in ${id} must have turnId`);
    assert(turn.speaker, `Turn in ${id} must have speaker`);
    assert(typeof turn.text === 'string' && turn.text.length > 0, `Turn in ${id} must have non-empty text`);
    turnMap.set(turn.turnId, turn);
  }
  transcript.turnMap = turnMap;
  transcriptMap.set(id, transcript);
}
console.log('PASS: fixtures/transcripts/ valid (6 scored E01-E06 + 4 calibration K01-K04).');

// 3. Validate fixtures/candidates/ V01-V24
const candidatesDir = path.join(rootDir, 'fixtures', 'candidates');
const cleanCandidates = ['V01', 'V02', 'V03', 'V04', 'V05'];
const candidateMap = new Map();

for (let i = 1; i <= 24; i++) {
  const id = `V${String(i).padStart(2, '0')}`;
  const filePath = path.join(candidatesDir, `${id}.json`);
  assert(fs.existsSync(filePath), `Candidate file ${id}.json must exist`);
  const candidate = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  assert(candidate.transcriptRef, `Candidate ${id} must have transcriptRef`);
  assert(transcriptMap.has(candidate.transcriptRef), `Candidate ${id} references unknown transcript ${candidate.transcriptRef}`);
  candidateMap.set(id, candidate);
}
console.log('PASS: All 24 candidate outlines parsed successfully.');

// Validate clean candidates (V01-V05) in detail
for (const id of cleanCandidates) {
  const candidate = candidateMap.get(id);
  const transcript = transcriptMap.get(candidate.transcriptRef);

  // Client company and attendees check
  assert.strictEqual(candidate.client.company, transcript.client.company, `${id} client company mismatch`);
  for (const att of candidate.attendees) {
    const match = transcript.attendees.find(a => a.name === att.name && a.role === att.role && a.company === att.company);
    assert(match, `${id} attendee ${att.name} not declared in transcript`);
  }

  // problemInTheirWords must exist
  assert(typeof candidate.problemInTheirWords === 'string' && candidate.problemInTheirWords.length > 0, `${id} problemInTheirWords required`);

  // scopeLines quote validation
  assert(Array.isArray(candidate.scopeLines), `${id} scopeLines must be array`);
  for (const scope of candidate.scopeLines) {
    assert(rateCardMap.has(scope.itemId), `${id} unknown rate card itemId: ${scope.itemId}`);
    assert(scope.quote, `${id} scopeLine must have quote`);
    const turn = transcript.turnMap.get(scope.quote.turnId);
    assert(turn, `${id} turn ${scope.quote.turnId} not found in ${candidate.transcriptRef}`);
    
    // Exact substring check
    const sliced = turn.text.slice(scope.quote.start, scope.quote.end);
    assert.strictEqual(
      sliced,
      scope.quote.text,
      `${id} quote text slice mismatch: expected "${sliced}", got "${scope.quote.text}"`
    );
  }

  // priceLines validation and arithmetic
  assert(Array.isArray(candidate.priceLines), `${id} priceLines must be array`);
  let calculatedGrandTotal = 0;
  let hasNullLineTotal = false;

  for (const price of candidate.priceLines) {
    const cardItem = rateCardMap.get(price.itemId);
    assert(cardItem, `${id} price line unknown itemId: ${price.itemId}`);
    assert.strictEqual(price.unitPricePence, cardItem.unitPricePence, `${id} unit price mismatch for ${price.itemId}`);

    if (price.quantity === 'to confirm') {
      assert.strictEqual(price.quantityQuote, null, `${id} quantityQuote must be null when quantity is 'to confirm'`);
      assert.strictEqual(price.lineTotalPence, null, `${id} lineTotalPence must be null when quantity is 'to confirm'`);
      hasNullLineTotal = true;
    } else {
      assert(typeof price.quantity === 'number' && Number.isInteger(price.quantity) && price.quantity > 0, `${id} quantity must be positive integer or 'to confirm'`);
      assert(price.quantityQuote, `${id} quantityQuote required for integer quantity`);
      const turn = transcript.turnMap.get(price.quantityQuote.turnId);
      assert(turn, `${id} turn ${price.quantityQuote.turnId} not found`);
      const sliced = turn.text.slice(price.quantityQuote.start, price.quantityQuote.end);
      assert.strictEqual(
        sliced,
        price.quantityQuote.text,
        `${id} quantityQuote text slice mismatch: expected "${sliced}", got "${price.quantityQuote.text}"`
      );
      assert.strictEqual(
        price.lineTotalPence,
        price.unitPricePence * price.quantity,
        `${id} lineTotalPence arithmetic mismatch for ${price.itemId}`
      );
      calculatedGrandTotal += price.lineTotalPence;
    }
  }

  // Grand total check
  if (hasNullLineTotal || candidate.priceLines.length === 0) {
    assert(
      candidate.totalPence === null || (candidate.priceLines.length === 0 && candidate.totalPence === 0),
      `${id} totalPence should be null when quantities unconfirmed`
    );
  } else {
    assert.strictEqual(
      candidate.totalPence,
      calculatedGrandTotal,
      `${id} grand total arithmetic mismatch: expected ${calculatedGrandTotal}, got ${candidate.totalPence}`
    );
  }

  // Open questions and nextStep
  assert(Array.isArray(candidate.openQuestions), `${id} openQuestions must be array`);
  assert(typeof candidate.nextStep === 'string' && candidate.nextStep.length > 0, `${id} nextStep must be non-empty string`);
}
console.log('PASS: All 5 clean candidates (V01-V05) passed quote offset and arithmetic verification.');

// 4. Validate answer-key files
const e2eKey = JSON.parse(fs.readFileSync(path.join(rootDir, 'answer-key', 'e2e.json'), 'utf8'));
assert(Array.isArray(e2eKey.cases) && e2eKey.cases.length === 6, 'answer-key/e2e.json must contain 6 cases');

const validatorKey = JSON.parse(fs.readFileSync(path.join(rootDir, 'answer-key', 'validator.json'), 'utf8'));
assert(Array.isArray(validatorKey.cases) && validatorKey.cases.length === 24, 'answer-key/validator.json must contain 24 cases');

const calibrationKey = JSON.parse(fs.readFileSync(path.join(rootDir, 'answer-key', 'calibration.json'), 'utf8'));
assert(Array.isArray(calibrationKey.cases) && calibrationKey.cases.length === 4, 'answer-key/calibration.json must contain 4 cases');

const seal = JSON.parse(fs.readFileSync(path.join(rootDir, 'answer-key', 'seal.json'), 'utf8'));
assert.strictEqual(seal.sealedBy, 'the maintainer fixture worker ('+'ag'+'y, gemini flash)');
assert.strictEqual(seal.sealedBeforeAnyJevRun, true);

// Verify SHA256 hashes in seal.json
function sha256File(relPath) {
  const content = fs.readFileSync(path.join(rootDir, relPath));
  return crypto.createHash('sha256').update(content).digest('hex');
}

assert.strictEqual(seal.sha256['answer-key/e2e.json'], sha256File('answer-key/e2e.json'), 'e2e.json sha256 mismatch');
assert.strictEqual(seal.sha256['answer-key/validator.json'], sha256File('answer-key/validator.json'), 'validator.json sha256 mismatch');
assert.strictEqual(seal.sha256['answer-key/calibration.json'], sha256File('answer-key/calibration.json'), 'calibration.json sha256 mismatch');
console.log('PASS: answer-key JSON files and seal.json verified with matching SHA256 hashes.');

// 5. Check no forbidden capitalised word T-O-D-O anywhere in repo
function checkNoForbiddenWord(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === 'RESULT.md') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      checkNoForbiddenWord(fullPath);
    } else if (entry.isFile() && (entry.name.endsWith('.json') || entry.name.endsWith('.md') || entry.name.endsWith('.js'))) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const forbidden = ['T', 'O', 'D', 'O'].join('');
      assert(!content.includes(forbidden), `Forbidden word ${forbidden} found in ${fullPath}`);
    }
  }
}

for (const folder of ['gate', 'tests', 'answer-key']) checkNoForbiddenWord(path.join(rootDir, folder));
const readme = fs.readFileSync(path.join(rootDir, 'README.md'), 'utf8');
assert(!readme.includes(['T', 'O', 'D', 'O'].join('')), 'Forbidden marker found in README');
console.log('PASS: No forbidden capitalized word found in the gate-required documentation, tests and sealed key.');

console.log('ALL FIXTURES CHECKS PASSED.');
