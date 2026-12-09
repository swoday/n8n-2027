'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const {
  extractEvidence,
  buildJevRequest,
  interpretJev,
  assembleOutline,
  checkOutline,
  renderOutline,
  runProposalPipeline
} = require('../lib');

const rootDir = path.resolve(__dirname, '..');
const rateCard = JSON.parse(fs.readFileSync(path.join(rootDir, 'config', 'rate-card.json'), 'utf8'));
const requestRules = JSON.parse(fs.readFileSync(path.join(rootDir, 'config', 'request-rules.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'config', 'synthetic-manifest.json'), 'utf8'));
const sealedKeyPath = path.join(rootDir, 'answer-key', 'e2e.json');
const e2eKey = fs.existsSync(sealedKeyPath) ? JSON.parse(fs.readFileSync(sealedKeyPath, 'utf8')) : null;

function loadTranscript(id) {
  return JSON.parse(fs.readFileSync(path.join(rootDir, 'fixtures', 'transcripts', `${id}.json`), 'utf8'));
}

function makeMockJevResponse(highIds, midIds = []) {
  const answers = {};
  const highSet = new Set(highIds);
  const midSet = new Set(midIds);
  for (const item of rateCard.items) {
    let p = 0.02;
    if (highSet.has(item.id)) p = 0.96;
    else if (midSet.has(item.id)) p = 0.48;
    answers[item.id] = { type: 'noul', noul: p };
  }
  return {
    model: 'jev-1.14.0',
    answers,
    usage: { input_tokens: 1420, output_tokens: 0 }
  };
}

test('buildJevRequest produces one batched request with 10 noul questions and excludes prices/secrets', () => {
  const t01 = loadTranscript('E01');
  const req = buildJevRequest(t01, rateCard, requestRules);
  assert.strictEqual(req.model, 'jev-1.14.0');
  assert.strictEqual(Object.keys(req.questions).length, 10);
  for (const item of rateCard.items) {
    assert.ok(req.questions[item.id]);
    assert.strictEqual(req.questions[item.id].type, 'noul');
    assert.ok(req.questions[item.id].instructions.length > 20);
  }
  const serialized = JSON.stringify(req);
  assert.ok(!serialized.includes('unitPricePence'), 'Jev request must exclude unit prices');
  assert.ok(!serialized.includes('55000'), 'Jev request must exclude price figures');
});

test('offline end-to-end assembly and validation across E01-E06 preserves scope and passes checkOutline; declined gallery in E03 now escalates', {skip: e2eKey === null && 'sealed answer key is kept private and is not in this public copy'}, async (t) => {
  const prevFlag = process.env.PROPOSAL_GENERATION_ENABLED;
  process.env.PROPOSAL_GENERATION_ENABLED = 'true';
  try {
    for (const c of e2eKey.cases) {
      await t.test(`${c.id}: expected scope=${c.expected.scopeIds.join(',')} route=${c.expected.route}`, async () => {
        const transcript = loadTranscript(c.transcriptRef);
        const mockResp = makeMockJevResponse(c.expected.scopeIds);
        let fetchCount = 0;
        const mockFetch = async () => {
          fetchCount += 1;
          return {
            ok: true,
            status: 200,
            json: async () => mockResp
          };
        };

        const result = await runProposalPipeline(transcript, {
          config: { generationEnabled: true },
          rateCard,
          requestRules,
          manifest,
          apiKey: 'test-synthetic-key-do-not-use',
          fetchImpl: mockFetch
        });

        assert.strictEqual(fetchCount, 1);
        assert.ok(result.outline, `${c.id} should produce a validated outline`);
        const gotScopeIds = result.outline.scopeLines.map((s) => s.itemId);
        assert.deepStrictEqual(gotScopeIds, c.expected.scopeIds);
        // Round-4 per-item defaults remove E02's legacy quantity questions; sealed eval stays unchanged.
        assert.deepStrictEqual(result.openQuestionIds, c.id === 'E03' ? ['gallery'] : c.id === 'E02' ? [] : c.expected.openQuestionIds);
        assert.strictEqual(result.route, c.id === 'E03' ? 'human' : c.expected.route);

        // Verify checkOutline independently passes
        const val = checkOutline(result.outline, transcript, rateCard, requestRules);
        assert.strictEqual(val.pass, true);
        assert.strictEqual(val.violations.length, 0);

        // Verify renderOutline produces canonical 6-section markdown
        const md = renderOutline(result.outline, rateCard);
        assert.ok(md.includes('## 1. Attendees'));
        assert.ok(md.includes('## 2. Problem in Their Words'));
        assert.ok(md.includes('## 3. Requested Scope'));
        assert.ok(md.includes('## 4. Rate-Card Pricing'));
        assert.ok(md.includes('## 5. Open Questions'));
        assert.ok(md.includes('## 6. Next Step'));
      });
    }
  } finally {
    if (prevFlag === undefined) delete process.env.PROPOSAL_GENERATION_ENABLED;
    else process.env.PROPOSAL_GENERATION_ENABLED = prevFlag;
  }
});

test('uncertainty in Jev classification safely omits item from priced scope and adds it to openQuestions', () => {
  const transcript = loadTranscript('E01');
  const evidence = extractEvidence(transcript, rateCard, requestRules);
  // Suppose Jev is confident on landing_page but uncertain on contact_form
  const mockResp = makeMockJevResponse(['landing_page'], ['contact_form']);
  const decisions = interpretJev(mockResp, { acceptAtOrAbove: 0.75, rejectAtOrBelow: 0.25 }, rateCard);
  const assembled = assembleOutline(transcript, rateCard, decisions, evidence, requestRules);

  assert.deepStrictEqual(assembled.outline.scopeLines.map((s) => s.itemId), ['landing_page']);
  assert.deepStrictEqual(assembled.openQuestionIds, ['contact_form']);
  assert.strictEqual(assembled.route, 'human');
  assert.strictEqual(assembled.humanPending, true);

  const val = checkOutline(assembled.outline, transcript, rateCard, requestRules);
  assert.strictEqual(val.pass, true);
});
