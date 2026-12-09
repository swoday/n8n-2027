'use strict';

const ALLOWED_TRACE_COLUMNS = [
  'runId',
  'timestamp',
  'transcriptId',
  'inputHash',
  'rateCardVersion',
  'rulesVersion',
  'thresholdsVersion',
  'model',
  'attempts',
  'latencyMs',
  'inputTokens',
  'outputTokens',
  'costUsd',
  'costComplete',
  'probabilitiesJson',
  'scopeIdsJson',
  'openQuestionIdsJson',
  'validatorPass',
  'violationCodesJson',
  'route',
  'humanPending',
  'statusReason'
];

function makeTrace(run) {
  const r = run || {};
  const usage = r.usage || {};
  const probs = r.probabilities && typeof r.probabilities === 'object' ? r.probabilities : {};
  const cleanProbs = {};
  for (const [k, v] of Object.entries(probs)) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      cleanProbs[k] = Number(v.toFixed(4));
    }
  }

  return {
    runId: String(r.runId || 'run-unknown'),
    timestamp: String(r.timestamp || new Date().toISOString()),
    transcriptId: String(r.transcriptId || 'unknown'),
    inputHash: String(r.inputHash || ''),
    rateCardVersion: String(r.rateCardVersion || '2026-11-30'),
    rulesVersion: String(r.rulesVersion || '2026-11-30'),
    thresholdsVersion: String(r.thresholdsVersion || '2026-11-30'),
    model: r.model ? String(r.model) : null,
    attempts: typeof r.attempts === 'number' ? r.attempts : 0,
    latencyMs: typeof r.latencyMs === 'number' ? Math.round(r.latencyMs) : 0,
    inputTokens: typeof usage.input_tokens === 'number' ? usage.input_tokens : 0,
    outputTokens: typeof usage.output_tokens === 'number' ? usage.output_tokens : 0,
    costUsd: typeof r.costUsd === 'number' && Number.isFinite(r.costUsd) ? r.costUsd : null,
    costComplete: Boolean(r.costComplete),
    probabilitiesJson: JSON.stringify(cleanProbs),
    scopeIdsJson: JSON.stringify(Array.isArray(r.scopeIds) ? r.scopeIds : []),
    openQuestionIdsJson: JSON.stringify(Array.isArray(r.openQuestionIds) ? r.openQuestionIds : []),
    validatorPass: Boolean(r.validatorPass),
    violationCodesJson: JSON.stringify(Array.isArray(r.violationCodes) ? r.violationCodes : []),
    route: String(r.route || 'human'),
    humanPending: Boolean(r.humanPending),
    statusReason: String(r.statusReason || '')
  };
}

module.exports = {
  ALLOWED_TRACE_COLUMNS,
  makeTrace
};
