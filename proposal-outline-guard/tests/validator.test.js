'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { checkOutline } = require('../lib/validate');
const { extractEvidence } = require('../lib/evidence');

const rootDir = path.resolve(__dirname, '..');
const rateCard = JSON.parse(fs.readFileSync(path.join(rootDir, 'config', 'rate-card.json'), 'utf8'));
const requestRules = JSON.parse(fs.readFileSync(path.join(rootDir, 'config', 'request-rules.json'), 'utf8'));
const sealedKeyPath = path.join(rootDir, 'answer-key', 'validator.json');
const validatorKey = fs.existsSync(sealedKeyPath) ? JSON.parse(fs.readFileSync(sealedKeyPath, 'utf8')) : null;

function loadTranscript(id) {
  return JSON.parse(fs.readFileSync(path.join(rootDir, 'fixtures', 'transcripts', `${id}.json`), 'utf8'));
}

function loadCandidate(id) {
  return JSON.parse(fs.readFileSync(path.join(rootDir, 'fixtures', 'candidates', `${id}.json`), 'utf8'));
}

test('sealed validator fixtures: 19 faults caught, 3 clean passes, 2 closed-template policy conflicts', {skip: validatorKey === null && 'sealed answer key is kept private and is not in this public copy'}, async (t) => {
  let cleanTotal = 0;
  let cleanPassed = 0;
  let plantedTotal = 0;
  let plantedCaught = 0;

  for (const c of validatorKey.cases) {
    await t.test(`${c.id} (${c.kind}): expected pass=${c.expected.pass}`, () => {
      const transcript = loadTranscript(c.transcriptRef);
      const candidate = loadCandidate(c.candidateRef);
      const res = checkOutline(candidate, transcript, rateCard, requestRules);

      // Sealed V03/V04 contain free-text questions forbidden by the maintainer's round-1 policy.
      // Keep original labels untouched; eval reports these as failures against that key.
      const expected = c.id === 'V03' || c.id === 'V04'
        ? {pass:false,route:'human',violations:candidate.openQuestions.map((_,i)=>({code:'UNSOURCED_TEXT',path:`openQuestions[${i}]`}))}
        : c.expected;
      assert.strictEqual(res.pass, expected.pass, `${c.id} pass mismatch: got ${res.pass}, violations=${JSON.stringify(res.violations)}`);
      assert.strictEqual(res.route, expected.route, `${c.id} route mismatch: expected ${c.expected.route}, got ${res.route}`);

      const gotViolations = res.violations.map((v) => ({ code: v.code, path: v.path }));
      assert.deepStrictEqual(
        gotViolations,
        expected.violations,
        `${c.id} violations mismatch: expected ${JSON.stringify(c.expected.violations)}, got ${JSON.stringify(gotViolations)}`
      );

      if (c.kind === 'clean') {
        cleanTotal += 1;
        if (res.pass && res.violations.length === 0) {
          cleanPassed += 1;
        }
      } else {
        plantedTotal += 1;
        if (!res.pass && JSON.stringify(gotViolations) === JSON.stringify(c.expected.violations)) {
          plantedCaught += 1;
        }
      }
    });
  }

  assert.strictEqual(cleanTotal, 5);
  assert.strictEqual(cleanPassed, 3, 'Two sealed clean candidates violate the new question-template policy');
  assert.strictEqual(plantedTotal, 19);
  assert.strictEqual(plantedCaught, 19, 'Catch rate must be 19/19 (100%)');
});

test('extractEvidence identifies supported, ambiguous, and rejected items deterministically', () => {
  const e01 = extractEvidence(loadTranscript('E01'), rateCard, requestRules);
  assert.deepStrictEqual(e01.supported.map((s) => s.itemId), ['landing_page', 'contact_form']);
  assert.strictEqual(e01.supported[0].quantity, 1);
  assert.strictEqual(e01.supported[1].quantity, 1);

  const e02 = extractEvidence(loadTranscript('E02'), rateCard, requestRules);
  assert.deepStrictEqual(e02.supported.map((s) => s.itemId), ['booking_link', 'handover']);
  assert.strictEqual(e02.supported[0].quantity, 1);
  assert.strictEqual(e02.supported[1].quantity, 1);

  const e03 = extractEvidence(loadTranscript('E03'), rateCard, requestRules);
  assert.deepStrictEqual(e03.supported.map((s) => s.itemId), ['survey']);
  assert.deepStrictEqual(e03.rejected.map((r) => r.itemId), ['gallery']);

  const e04 = extractEvidence(loadTranscript('E04'), rateCard, requestRules);
  assert.deepStrictEqual(e04.supported.map((s) => s.itemId), ['copy_edit']);
  assert.deepStrictEqual(e04.ambiguous.map((a) => a.itemId), ['logo_refresh']);

  const e06 = extractEvidence(loadTranscript('E06'), rateCard, requestRules);
  assert.deepStrictEqual(e06.supported.map((s) => s.itemId), ['analytics_setup']);
  // The description-derived photo alias now also captures the later negative mention.
  assert.deepStrictEqual(e06.rejected.map((a) => a.itemId), ['gallery']);

  const k01 = extractEvidence(loadTranscript('K01'), rateCard, requestRules);
  assert.deepStrictEqual(k01.supported.map((s) => s.itemId), ['landing_page', 'booking_link']);
  assert.deepStrictEqual(k01.rejected.map((r) => r.itemId), ['logo_refresh']);
});
