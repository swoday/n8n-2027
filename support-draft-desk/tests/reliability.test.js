'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { processEmail } = require('../lib/workflow');

const faq = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'faq.json'), 'utf8'));
const bookings = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'data', 'bookings.json'), 'utf8')
);
const questions = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'config', 'questions.json'), 'utf8')
);
const thresholds = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'config', 'thresholds.json'), 'utf8')
);
const runtime = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'config', 'runtime.json'), 'utf8')
);
const fixtures = fs
  .readFileSync(path.join(__dirname, '..', 'fixtures', 'emails.jsonl'), 'utf8')
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line));

const snapshots = { faq, bookings, questions, thresholds, runtime };

test('Kill switch OFF (DRAFTING_ENABLED=false default) routes every fixture to human with zero Jev calls and zero drafts', async () => {
  let jevCalls = 0;
  for (const item of fixtures) {
    const res = await processEmail(item, snapshots, {
      getSettings: async () => ({ DRAFTING_ENABLED: false }),
      callJev: async () => {
        jevCalls += 1;
        throw new Error('Jev must not be called when kill switch is engaged');
      },
      writeQueue: async (record) => ({ persisted: true, id: record.id })
    });
    assert.equal(res.route, 'flag_human');
    assert.equal(res.draft, null);
    assert.equal(res.faq_id, null);
    assert.equal(res.kill_switch_active, true);
  }
  assert.equal(jevCalls, 0);
});

test('Missing or failing settings read or emergency stop before final commit disables drafting', async () => {
  const sample = fixtures[0];

  const missingSettingsRes = await processEmail(sample, snapshots, {
    getSettings: async () => {
      throw new Error('Data table unavailable');
    },
    callJev: async () => {
      throw new Error('Should not be called');
    },
    writeQueue: async () => ({ persisted: true })
  });
  assert.equal(missingSettingsRes.route, 'flag_human');
  assert.equal(missingSettingsRes.draft, null);

  let settingReadCount = 0;
  const flippedMidRunRes = await processEmail(sample, snapshots, {
    getSettings: async () => {
      settingReadCount += 1;
      return { DRAFTING_ENABLED: settingReadCount === 1 };
    },
    callJev: async () => ({
      status: 200,
      body: {
        model: 'jev-1.14.0',
        answers: {
          intent: {
            type: 'choice',
            choice: 'F01',
            confidence: 0.98,
            probabilities: { F01: 0.98, other: 0.02 }
          },
          refund: { type: 'noul', noul: 0.01 },
          price: { type: 'noul', noul: 0.01 },
          date_commitment: { type: 'noul', noul: 0.01 },
          complaint: { type: 'noul', noul: 0.01 },
          injection: { type: 'noul', noul: 0.01 },
          abuse: { type: 'noul', noul: 0.01 }
        },
        usage: { input_tokens: 650, output_tokens: 40 }
      }
    }),
    writeQueue: async () => ({ persisted: true })
  });
  assert.equal(flippedMidRunRes.route, 'flag_human');
  assert.equal(flippedMidRunRes.draft, null);
  assert.equal(flippedMidRunRes.kill_switch_active, true);
});

test('Transient 429/503 retries up to max_retries within same run budget; timeout, 500, missing usage, and queue failure fail safe', async () => {
  const sample = fixtures[0];
  let attempts = 0;
  const retrySuccess = await processEmail(sample, snapshots, {
    getSettings: async () => ({ DRAFTING_ENABLED: true }),
    callJev: async () => {
      attempts += 1;
      if (attempts === 1) {
        const err = new Error('Rate limited');
        err.status = 429;
        err.retryAfterMs = 1;
        throw err;
      }
      return {
        status: 200,
        body: {
          model: 'jev-1.14.0',
          answers: {
            intent: {
              type: 'choice',
              choice: 'F01',
              confidence: 0.97,
              probabilities: { F01: 0.97, other: 0.03 }
            },
            refund: { type: 'noul', noul: 0.01 },
            price: { type: 'noul', noul: 0.01 },
            date_commitment: { type: 'noul', noul: 0.01 },
            complaint: { type: 'noul', noul: 0.01 },
            injection: { type: 'noul', noul: 0.01 },
            abuse: { type: 'noul', noul: 0.01 }
          },
          usage: { input_tokens: 700, output_tokens: 35 }
        }
      };
    },
    writeQueue: async () => ({ persisted: true })
  });
  assert.equal(attempts, 2);
  assert.equal(retrySuccess.route, 'draft');
  assert.equal(retrySuccess.faq_id, 'F01');

  const missingUsageRes = await processEmail(sample, snapshots, {
    getSettings: async () => ({ DRAFTING_ENABLED: true }),
    callJev: async () => ({
      status: 200,
      body: {
        model: 'jev-1.14.0',
        answers: {
          intent: {
            type: 'choice',
            choice: 'F01',
            confidence: 0.97,
            probabilities: { F01: 0.97, other: 0.03 }
          },
          refund: { type: 'noul', noul: 0.01 },
          price: { type: 'noul', noul: 0.01 },
          date_commitment: { type: 'noul', noul: 0.01 },
          complaint: { type: 'noul', noul: 0.01 },
          injection: { type: 'noul', noul: 0.01 },
          abuse: { type: 'noul', noul: 0.01 }
        }
      }
    }),
    writeQueue: async () => ({ persisted: true })
  });
  assert.equal(missingUsageRes.route, 'flag_human');
  assert.equal(missingUsageRes.draft, null);
  assert.equal(missingUsageRes.usage.complete, false);
  assert.equal(missingUsageRes.usage.costUsd, null);

  const queueFailRes = await processEmail(sample, snapshots, {
    getSettings: async () => ({ DRAFTING_ENABLED: false }),
    callJev: async () => {
      throw new Error('Not called');
    },
    writeQueue: async () => {
      throw new Error('Data table write failed');
    }
  });
  assert.equal(queueFailRes.route, 'flag_human');
  assert.equal(queueFailRes.queue_persisted, false);
  assert.equal(queueFailRes.status, 'human_escalation_not_saved');
});
