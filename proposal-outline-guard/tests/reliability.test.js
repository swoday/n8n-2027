'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const {
  runProposalPipeline,
  interpretJev,
  reserveAttempt,
  summariseRun
} = require('../lib');

const rootDir = path.resolve(__dirname, '..');
const rateCard = JSON.parse(fs.readFileSync(path.join(rootDir, 'config', 'rate-card.json'), 'utf8'));
const requestRules = JSON.parse(fs.readFileSync(path.join(rootDir, 'config', 'request-rules.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'config', 'synthetic-manifest.json'), 'utf8'));
const e01 = JSON.parse(fs.readFileSync(path.join(rootDir, 'fixtures', 'transcripts', 'E01.json'), 'utf8'));

test('kill switch: env off, config off, missing flag, and payload override attempts make zero Jev calls', async (t) => {
  const prevFlag = process.env.PROPOSAL_GENERATION_ENABLED;

  await t.test('PROPOSAL_GENERATION_ENABLED="false" pauses with zero fetch calls', async () => {
    process.env.PROPOSAL_GENERATION_ENABLED = 'false';
    let calls = 0;
    const spyFetch = async () => {
      calls += 1;
      throw new Error('Should not be called');
    };
    const res = await runProposalPipeline(e01, {
      config: { generationEnabled: true },
      rateCard,
      requestRules,
      manifest,
      apiKey: 'dummy-key',
      fetchImpl: spyFetch
    });
    assert.strictEqual(calls, 0);
    assert.strictEqual(res.status, 'paused');
    assert.strictEqual(res.message, 'paused, human writes this one');
    assert.strictEqual(res.outline, null);
    assert.strictEqual(res.humanPending, true);
  });

  await t.test('Missing PROPOSAL_GENERATION_ENABLED pauses with zero fetch calls', async () => {
    delete process.env.PROPOSAL_GENERATION_ENABLED;
    let calls = 0;
    const spyFetch = async () => {
      calls += 1;
      throw new Error('Should not be called');
    };
    const res = await runProposalPipeline(e01, {
      config: { generationEnabled: true },
      rateCard,
      requestRules,
      manifest,
      apiKey: 'dummy-key',
      fetchImpl: spyFetch
    });
    assert.strictEqual(calls, 0);
    assert.strictEqual(res.status, 'paused');
    assert.strictEqual(res.message, 'paused, human writes this one');
    assert.strictEqual(res.outline, null);
    assert.strictEqual(res.humanPending, true);
  });

  await t.test('Trusted config generationEnabled=false pauses even when env is "true"', async () => {
    process.env.PROPOSAL_GENERATION_ENABLED = 'true';
    let calls = 0;
    const spyFetch = async () => {
      calls += 1;
      throw new Error('Should not be called');
    };
    const res = await runProposalPipeline(e01, {
      config: { generationEnabled: false },
      rateCard,
      requestRules,
      manifest,
      apiKey: 'dummy-key',
      fetchImpl: spyFetch
    });
    assert.strictEqual(calls, 0);
    assert.strictEqual(res.status, 'paused');
    assert.strictEqual(res.message, 'paused, human writes this one');
    assert.strictEqual(res.outline, null);
    assert.strictEqual(res.humanPending, true);
  });

  await t.test('Webhook payload override attempt fails closed with zero fetch calls', async () => {
    process.env.PROPOSAL_GENERATION_ENABLED = 'false';
    let calls = 0;
    const spyFetch = async () => {
      calls += 1;
      throw new Error('Should not be called');
    };
    const maliciousPayload = {
      ...e01,
      PROPOSAL_GENERATION_ENABLED: 'true',
      generationEnabled: true
    };
    const res = await runProposalPipeline(maliciousPayload, {
      config: { generationEnabled: true },
      rateCard,
      requestRules,
      manifest,
      apiKey: 'dummy-key',
      fetchImpl: spyFetch
    });
    assert.strictEqual(calls, 0);
    assert.strictEqual(res.status, 'paused');
    assert.strictEqual(res.message, 'paused, human writes this one');

    // Even if env is enabled, extra override fields in payload are rejected before Jev
    process.env.PROPOSAL_GENERATION_ENABLED = 'true';
    const res2 = await runProposalPipeline(maliciousPayload, {
      config: { generationEnabled: true },
      rateCard,
      requestRules,
      manifest,
      apiKey: 'dummy-key',
      fetchImpl: spyFetch
    });
    assert.strictEqual(calls, 0);
    assert.strictEqual(res2.route, 'human');
    assert.strictEqual(res2.outline, null);
  });

  if (prevFlag === undefined) delete process.env.PROPOSAL_GENERATION_ENABLED;
  else process.env.PROPOSAL_GENERATION_ENABLED = prevFlag;
});

test('missing API key, budget exhaustion, and unapproved synthetic hash trigger zero model calls', async () => {
  const prevFlag = process.env.PROPOSAL_GENERATION_ENABLED;
  process.env.PROPOSAL_GENERATION_ENABLED = 'true';
  try {
    let calls = 0;
    const spyFetch = async () => {
      calls += 1;
      throw new Error('Should not be called');
    };

    // 1. Missing API key
    const resNoKey = await runProposalPipeline(e01, {
      config: { generationEnabled: true },
      rateCard,
      requestRules,
      manifest,
      apiKey: '',
      fetchImpl: spyFetch
    });
    assert.strictEqual(calls, 0);
    assert.strictEqual(resNoKey.route, 'human');
    assert.strictEqual(resNoKey.humanPending, true);

    // 2. Budget cap exhausted
    const resNoBudget = await runProposalPipeline(e01, {
      config: { generationEnabled: true },
      rateCard,
      requestRules,
      manifest,
      apiKey: 'dummy-key',
      budgetState: { attempts: 0, reservedUsd: 0, spentUsd: 0, cumulativeEvalUsd: 0.25 },
      fetchImpl: spyFetch
    });
    assert.strictEqual(calls, 0);
    assert.strictEqual(resNoBudget.route, 'human');

    // 3. Unapproved synthetic transcript hash
    const tampered = JSON.parse(JSON.stringify(e01));
    tampered.turns[1].text = 'Morning Rachel. Tampered unapproved text.';
    const resTampered = await runProposalPipeline(tampered, {
      config: { generationEnabled: true },
      rateCard,
      requestRules,
      manifest,
      apiKey: 'dummy-key',
      fetchImpl: spyFetch
    });
    assert.strictEqual(calls, 0);
    assert.strictEqual(resTampered.route, 'human');
  } finally {
    if (prevFlag === undefined) delete process.env.PROPOSAL_GENERATION_ENABLED;
    else process.env.PROPOSAL_GENERATION_ENABLED = prevFlag;
  }
});

test('transient HTTP 429/503 retries once (max 2 attempts), while 401/400 never retry', async () => {
  const prevFlag = process.env.PROPOSAL_GENERATION_ENABLED;
  process.env.PROPOSAL_GENERATION_ENABLED = 'true';
  try {
    // 1. Transient 429 then 200 succeeds on attempt 2
    let transientCalls = 0;
    const answers = {};
    for (const item of rateCard.items) {
      answers[item.id] = { type: 'noul', noul: item.id === 'landing_page' || item.id === 'contact_form' ? 0.95 : 0.02 };
    }
    const resRetrySuccess = await runProposalPipeline(e01, {
      config: { generationEnabled: true },
      rateCard,
      requestRules,
      manifest,
      apiKey: 'dummy-key',
      fetchImpl: async () => {
        transientCalls += 1;
        if (transientCalls === 1) {
          return { ok: false, status: 429, json: async () => ({ error: 'rate_limit', usage: { input_tokens: 0, output_tokens: 0 } }) };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ model: 'jev-1.14.0', answers, usage: { input_tokens: 1400, output_tokens: 0 } })
        };
      }
    });
    assert.strictEqual(transientCalls, 2);
    assert.strictEqual(resRetrySuccess.route, 'review');
    assert.strictEqual(resRetrySuccess.runSummary.attempts, 2);

    // 2. Persistent 503 stops at 2 attempts and routes to human
    let downCalls = 0;
    const resDown = await runProposalPipeline(e01, {
      config: { generationEnabled: true },
      rateCard,
      requestRules,
      manifest,
      apiKey: 'dummy-key',
      fetchImpl: async () => {
        downCalls += 1;
        return { ok: false, status: 503, json: async () => ({ error: 'unavailable' }) };
      }
    });
    assert.strictEqual(downCalls, 2);
    assert.strictEqual(resDown.route, 'human');
    assert.strictEqual(resDown.outline, null);
    assert.strictEqual(resDown.humanPending, true);

    // 3. Auth failure 401 never retries (only 1 attempt)
    let authCalls = 0;
    const resAuth = await runProposalPipeline(e01, {
      config: { generationEnabled: true },
      rateCard,
      requestRules,
      manifest,
      apiKey: 'dummy-key',
      fetchImpl: async () => {
        authCalls += 1;
        return { ok: false, status: 401, json: async () => ({ error: 'unauthorized' }) };
      }
    });
    assert.strictEqual(authCalls, 1);
    assert.strictEqual(resAuth.route, 'human');
    assert.strictEqual(resAuth.outline, null);
  } finally {
    if (prevFlag === undefined) delete process.env.PROPOSAL_GENERATION_ENABLED;
    else process.env.PROPOSAL_GENERATION_ENABLED = prevFlag;
  }
});

test('invalid Jev model version, missing probabilities, and audit failure route safely to human', async () => {
  const prevFlag = process.env.PROPOSAL_GENERATION_ENABLED;
  process.env.PROPOSAL_GENERATION_ENABLED = 'true';
  try {
    // Wrong model version
    const wrongModel = interpretJev({ model: 'jev-1.13.0', answers: {} }, null, rateCard);
    assert.strictEqual(wrongModel.valid, false);

    // Non-finite probability
    const badAnswers = {};
    for (const item of rateCard.items) {
      badAnswers[item.id] = { type: 'noul', noul: item.id === 'survey' ? 1.5 : 0.1 };
    }
    const outOfRange = interpretJev({ model: 'jev-1.14.0', answers: badAnswers }, null, rateCard);
    assert.strictEqual(outOfRange.valid, false);

    // Missing usage marks costComplete=false
    const summaryMissingUsage = summariseRun([{ latencyMs: 120, usage: null, networkCalled: true }]);
    assert.strictEqual(summaryMissingUsage.costComplete, false);
    assert.strictEqual(summaryMissingUsage.costUsd, null);

    // Audit failure routes to human and never returns clean review status
    const answers = {};
    for (const item of rateCard.items) {
      answers[item.id] = { type: 'noul', noul: item.id === 'landing_page' || item.id === 'contact_form' ? 0.95 : 0.02 };
    }
    const resAuditFail = await runProposalPipeline(e01, {
      config: { generationEnabled: true },
      rateCard,
      requestRules,
      manifest,
      apiKey: 'dummy-key',
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => ({ model: 'jev-1.14.0', answers, usage: { input_tokens: 1400, output_tokens: 0 } })
      }),
      auditWriter: async () => {
        throw new Error('Data table write failed');
      }
    });
    assert.strictEqual(resAuditFail.route, 'human');
    assert.strictEqual(resAuditFail.status, 'human');
    assert.strictEqual(resAuditFail.outline, null);
    assert.strictEqual(resAuditFail.humanPending, true);
  } finally {
    if (prevFlag === undefined) delete process.env.PROPOSAL_GENERATION_ENABLED;
    else process.env.PROPOSAL_GENERATION_ENABLED = prevFlag;
  }
});
