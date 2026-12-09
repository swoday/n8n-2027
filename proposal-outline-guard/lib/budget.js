'use strict';

const DEFAULT_BUDGET_CONFIG = {
  version: '2026-11-30',
  model: 'jev-1.14.0',
  tariff: {
    inputTokenUsd: 0.042 / 1e6,
    outputTokenUsd: 0,
    conservativeBytesPerToken: 2
  },
  limits: {
    maxUsdPerCall: 0.01,
    maxUsdPerRun: 0.02,
    maxCumulativeEvalUsd: 0.25,
    maxAttemptsPerRun: 2,
    maxTranscriptBytes: 32768,
    maxTurns: 40
  }
};

function reserveAttempt(budgetState, limits, tariff, payloadBytes) {
  const activeLimits = limits || DEFAULT_BUDGET_CONFIG.limits;
  const activeTariff = tariff || DEFAULT_BUDGET_CONFIG.tariff;

  if (
    !activeLimits ||
    typeof activeLimits.maxUsdPerCall !== 'number' ||
    !Number.isFinite(activeLimits.maxUsdPerCall) ||
    activeLimits.maxUsdPerCall <= 0 ||
    !activeTariff ||
    typeof activeTariff.inputTokenUsd !== 'number' ||
    !Number.isFinite(activeTariff.inputTokenUsd) ||
    activeTariff.inputTokenUsd <= 0
  ) {
    return {
      allowed: false,
      reservation: null,
      reason: 'Missing or invalid budget cap or tariff configuration'
    };
  }

  const state = budgetState || { attempts: 0, reservedUsd: 0, spentUsd: 0, cumulativeEvalUsd: 0 };
  const maxAttempts = activeLimits.maxAttemptsPerRun || 2;
  if (state.attempts >= maxAttempts) {
    return {
      allowed: false,
      reservation: null,
      reason: `Maximum attempts per run (${maxAttempts}) reached`
    };
  }

  const bytes = typeof payloadBytes === 'number' && payloadBytes > 0 ? payloadBytes : 8192;
  const bytesPerToken = activeTariff.conservativeBytesPerToken || 2;
  const estimatedInputTokens = Math.ceil(bytes / bytesPerToken) + 512;
  const worstCaseUsd = Number((estimatedInputTokens * activeTariff.inputTokenUsd).toFixed(9));

  if (worstCaseUsd > activeLimits.maxUsdPerCall) {
    return {
      allowed: false,
      reservation: null,
      reason: `Worst-case call cost $${worstCaseUsd.toFixed(6)} exceeds per-call cap $${activeLimits.maxUsdPerCall}`
    };
  }

  const maxRunUsd = activeLimits.maxUsdPerRun || activeLimits.maxUsdPerCall * maxAttempts;
  const currentRunCommitted = (state.spentUsd || 0) + (state.reservedUsd || 0);
  if (currentRunCommitted + worstCaseUsd > maxRunUsd) {
    return {
      allowed: false,
      reservation: null,
      reason: `Projected run spend $${(currentRunCommitted + worstCaseUsd).toFixed(6)} exceeds per-run cap $${maxRunUsd}`
    };
  }

  if (
    typeof activeLimits.maxCumulativeEvalUsd === 'number' &&
    typeof state.cumulativeEvalUsd === 'number' &&
    state.cumulativeEvalUsd + worstCaseUsd > activeLimits.maxCumulativeEvalUsd
  ) {
    return {
      allowed: false,
      reservation: null,
      reason: `Projected cumulative eval spend $${(state.cumulativeEvalUsd + worstCaseUsd).toFixed(6)} exceeds cap $${activeLimits.maxCumulativeEvalUsd}`
    };
  }

  const reservation = {
    attemptNumber: state.attempts + 1,
    estimatedInputTokens,
    reservedUsd: worstCaseUsd
  };

  state.attempts += 1;
  state.reservedUsd = Number(((state.reservedUsd || 0) + worstCaseUsd).toFixed(9));

  return {
    allowed: true,
    reservation
  };
}

function summariseRun(attempts, tariff) {
  const activeTariff = tariff || DEFAULT_BUDGET_CONFIG.tariff;
  if (!Array.isArray(attempts) || attempts.length === 0) {
    return {
      costUsd: 0,
      costComplete: true,
      usage: { input_tokens: 0, output_tokens: 0 },
      latencyMs: 0,
      attempts: 0
    };
  }

  let totalCostUsd = 0;
  let costComplete = true;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let totalLatencyMs = 0;

  for (const att of attempts) {
    const lat = typeof att.latencyMs === 'number' && Number.isFinite(att.latencyMs) ? att.latencyMs : 0;
    totalLatencyMs += lat;

    if (
      att.usage &&
      typeof att.usage.input_tokens === 'number' &&
      Number.isFinite(att.usage.input_tokens) &&
      att.usage.input_tokens >= 0
    ) {
      const inTok = att.usage.input_tokens;
      const outTok = typeof att.usage.output_tokens === 'number' ? att.usage.output_tokens : 0;
      totalInputTokens += inTok;
      totalOutputTokens += outTok;
      const callCost =
        inTok * activeTariff.inputTokenUsd + outTok * (activeTariff.outputTokenUsd || 0);
      totalCostUsd += callCost;
    } else if (att.networkCalled === false) {
      // Aborted before network call: cost is known to be 0
      totalCostUsd += 0;
    } else {
      // Network call was made or attempted, but provider usage is missing/uncertain
      costComplete = false;
    }
  }

  return {
    costUsd: costComplete ? Number(totalCostUsd.toFixed(9)) : null,
    costComplete,
    usage: {
      input_tokens: totalInputTokens,
      output_tokens: totalOutputTokens
    },
    latencyMs: Math.round(totalLatencyMs),
    attempts: attempts.length
  };
}

module.exports = {
  DEFAULT_BUDGET_CONFIG,
  reserveAttempt,
  summariseRun
};
