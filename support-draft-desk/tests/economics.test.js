'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { reserveBudget, costRun, summarizeRunCosts } = require('../lib/budget');

const runtime = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'config', 'runtime.json'), 'utf8')
);

test('reserveBudget enforces per-call USD cap and cumulative eval spend cap', () => {
  const ok = reserveBudget(3600, runtime, { cumulativeCostUsd: 0.001, hasUnknownUsage: false });
  assert.equal(ok.allowed, true);
  assert.ok(ok.estimatedCostUsd > 0 && ok.estimatedCostUsd <= runtime.max_usd_per_call);

  const oversizedCost = reserveBudget(
    900000,
    { ...runtime, max_request_bytes: 2000000 },
    { cumulativeCostUsd: 0, hasUnknownUsage: false }
  );
  assert.equal(oversizedCost.allowed, false);
  assert.equal(oversizedCost.reason, 'exceeds_per_call_cap');

  const cumulativeCap = reserveBudget(3000, runtime, {
    cumulativeCostUsd: 0.25,
    hasUnknownUsage: false
  });
  assert.equal(cumulativeCap.allowed, false);
  assert.equal(cumulativeCap.reason, 'exceeds_cumulative_eval_cap');

  const unknownStop = reserveBudget(3000, runtime, {
    cumulativeCostUsd: 0.01,
    hasUnknownUsage: true
  });
  assert.equal(unknownStop.allowed, false);
  assert.equal(unknownStop.reason, 'unknown_prior_usage_unreconciled');
});

test('costRun sums input_tokens across attempts at 0.042 per 1M and treats missing usage as incomplete/null', () => {
  const single = costRun([{ input_tokens: 1000, output_tokens: 50 }], runtime.price_per_input_token_usd);
  assert.equal(single.complete, true);
  assert.equal(single.inputTokens, 1000);
  assert.ok(Math.abs(single.costUsd - 0.000042) < 1e-12);

  const retried = costRun(
    [
      { input_tokens: 700, output_tokens: 0 },
      { input_tokens: 700, output_tokens: 45 }
    ],
    runtime.price_per_input_token_usd
  );
  assert.equal(retried.complete, true);
  assert.equal(retried.inputTokens, 1400);
  assert.ok(Math.abs(retried.costUsd - 1400 * 0.042e-6) < 1e-12);

  const codeOnly = costRun([], runtime.price_per_input_token_usd);
  assert.equal(codeOnly.complete, true);
  assert.equal(codeOnly.inputTokens, 0);
  assert.equal(codeOnly.costUsd, 0);

  const missing = costRun([{}], runtime.price_per_input_token_usd);
  assert.equal(missing.complete, false);
  assert.equal(missing.costUsd, null);
});

test('summarizeRunCosts computes Jev-call-run mean and all-workflow-run mean separately', () => {
  const runs = [
    { calledJev: true, costUsd: 0.00003, complete: true },
    { calledJev: true, costUsd: 0.00005, complete: true },
    { calledJev: false, costUsd: 0, complete: true }
  ];
  const summary = summarizeRunCosts(runs);
  assert.equal(summary.totalRuns, 3);
  assert.equal(summary.jevCallRuns, 2);
  assert.equal(summary.unknownUsageCount, 0);
  assert.ok(Math.abs(summary.jevCallMeanUsd - 0.00004) < 1e-12);
  assert.ok(Math.abs(summary.allWorkflowMeanUsd - 0.00008 / 3) < 1e-12);
});
