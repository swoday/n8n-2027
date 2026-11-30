'use strict';

function reserveBudget(requestBytes, config = {}, ledger = {}) {
  const bytes = Number(requestBytes);
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return {
      allowed: false,
      reason: 'invalid_request_size',
      estimatedTokens: null,
      estimatedCostUsd: null
    };
  }

  if (ledger && ledger.hasUnknownUsage) {
    return {
      allowed: false,
      reason: 'unknown_prior_usage_unreconciled',
      estimatedTokens: null,
      estimatedCostUsd: null
    };
  }

  const maxRequestBytes = Number(config.max_request_bytes || 24000);
  if (bytes > maxRequestBytes) {
    return {
      allowed: false,
      reason: 'exceeds_max_request_bytes',
      estimatedTokens: null,
      estimatedCostUsd: null
    };
  }

  const bytesPerToken = Number(config.conservative_bytes_per_token || 3);
  const rate = Number(config.price_per_input_token_usd || 0.042e-6);
  const maxUsdPerCall = Number(config.max_usd_per_call || 0.01);
  const maxCumulativeUsd = Number(config.max_cumulative_eval_usd || 0.25);

  const estimatedTokens = Math.ceil(bytes / bytesPerToken);
  const estimatedCostUsd = estimatedTokens * rate;

  if (estimatedCostUsd > maxUsdPerCall) {
    return {
      allowed: false,
      reason: 'exceeds_per_call_cap',
      estimatedTokens,
      estimatedCostUsd
    };
  }

  const currentSpend = Number((ledger && ledger.cumulativeCostUsd) || 0);
  if (currentSpend + estimatedCostUsd > maxCumulativeUsd) {
    return {
      allowed: false,
      reason: 'exceeds_cumulative_eval_cap',
      estimatedTokens,
      estimatedCostUsd
    };
  }

  return {
    allowed: true,
    reason: 'reserved',
    estimatedTokens,
    estimatedCostUsd
  };
}

function costRun(attemptUsages, rate = 0.042e-6) {
  if (!Array.isArray(attemptUsages)) {
    return {
      complete: false,
      inputTokens: null,
      costUsd: null
    };
  }

  if (attemptUsages.length === 0) {
    return {
      complete: true,
      inputTokens: 0,
      costUsd: 0
    };
  }

  let totalInputTokens = 0;
  for (const u of attemptUsages) {
    if (
      !u ||
      typeof u.input_tokens !== 'number' ||
      !Number.isFinite(u.input_tokens) ||
      u.input_tokens < 0
    ) {
      return {
        complete: false,
        inputTokens: null,
        costUsd: null
      };
    }
    totalInputTokens += u.input_tokens;
  }

  return {
    complete: true,
    inputTokens: totalInputTokens,
    costUsd: totalInputTokens * Number(rate)
  };
}

function summarizeRunCosts(runs) {
  const list = Array.isArray(runs) ? runs : [];
  let unknownUsageCount = 0;
  const completeAll = [];
  const completeJev = [];

  for (const r of list) {
    if (!r || !r.complete || typeof r.costUsd !== 'number' || !Number.isFinite(r.costUsd)) {
      unknownUsageCount += 1;
      continue;
    }
    completeAll.push(r.costUsd);
    if (r.calledJev) {
      completeJev.push(r.costUsd);
    }
  }

  const mean = (arr) => (arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);

  return {
    totalRuns: list.length,
    jevCallRuns: completeJev.length,
    codeOnlyRuns: completeAll.length - completeJev.length,
    unknownUsageCount,
    jevCallMeanUsd: mean(completeJev),
    allWorkflowMeanUsd: mean(completeAll),
    totalKnownSpendUsd: completeAll.reduce((a, b) => a + b, 0)
  };
}

module.exports = {
  reserveBudget,
  costRun,
  summarizeRunCosts
};
