#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const libDir = path.join(rootDir, 'lib');
const configDir = path.join(rootDir, 'config');

const rateCard = JSON.parse(fs.readFileSync(path.join(configDir, 'rate-card.json'), 'utf8'));
const thresholds = JSON.parse(fs.readFileSync(path.join(configDir, 'thresholds.json'), 'utf8'));

function stripCommonJsWrapper(source) {
  return source
    .replace(/^'use strict';\r?\n+/m, '')
    .replace(/^const\s+\{[\s\S]*?\}\s*=\s*require\(['"][^'"]+['"]\);\r?\n+/gm, '')
    .replace(/^const\s+[A-Za-z0-9_]+\s*=\s*require\(['"][^'"]+['"]\);\r?\n+/gm, '')
    .replace(/\r?\n*module\.exports\s*=\s*\{[\s\S]*?\};\s*$/m, '')
    .trim();
}

function embedLibFiles(fileNames) {
  const blocks = [];
  for (const name of fileNames) {
    const raw = fs.readFileSync(path.join(libDir, name), 'utf8');
    const body = stripCommonJsWrapper(raw);
    blocks.push(`// --- BEGIN EMBEDDED LIB: ${name} ---\n${body}\n// --- END EMBEDDED LIB: ${name} ---`);
  }
  return blocks.join('\n\n');
}

const RATE_CARD_CONST = `const RATE_CARD = ${JSON.stringify(rateCard)};`;
const THRESHOLDS_CONST = `const FROZEN_THRESHOLDS = ${JSON.stringify({
  version: thresholds.version,
  model: thresholds.model,
  acceptAtOrAbove: thresholds.acceptAtOrAbove,
  rejectAtOrBelow: thresholds.rejectAtOrBelow
})};`;

// 1. Normalise and check pause Code node
const normaliseCode = [
  "'use strict';",
  "const crypto = require('crypto');",
  RATE_CARD_CONST,
  THRESHOLDS_CONST,
  embedLibFiles(['input.js', 'trace.js']),
  `const rawItem = $input.item.json || {};
const deploymentConfig = {
  generationEnabled: String($env.PROPOSAL_GENERATION_ENABLED || '') === 'true',
  maxTranscriptBytes: 32768,
  maxTurns: 40
};
process.env.PROPOSAL_GENERATION_ENABLED = String($env.PROPOSAL_GENERATION_ENABLED || '');
const norm = normaliseInput(rawItem, deploymentConfig, DEFAULT_MANIFEST);
const runId = 'run-' + ($execution && $execution.id ? $execution.id : 'local');
return [{
  json: {
    runId,
    route: norm.route,
    reason: norm.reason || '',
    transcript: norm.transcript || null,
    inputHash: norm.inputHash || '',
    humanPending: norm.route !== 'ready',
    outline: null,
    violations: []
  }
}];`
].join('\n\n');

// 2. Prepare request and reserve attempt Code node
const prepareRequestCode = [
  "'use strict';",
  RATE_CARD_CONST,
  embedLibFiles(['evidence.js', 'jev.js', 'budget.js']),
  `const item = $input.item.json;
const transcript = item.transcript;
const jevPayload = buildJevRequest(transcript, RATE_CARD, DEFAULT_REQUEST_RULES);
const payloadBytes = Buffer.byteLength(JSON.stringify(jevPayload), 'utf8');
const budgetState = { attempts: 0, reservedUsd: 0, spentUsd: 0, cumulativeEvalUsd: 0 };
const reservation = reserveAttempt(
  budgetState,
  DEFAULT_BUDGET_CONFIG.limits,
  DEFAULT_BUDGET_CONFIG.tariff,
  payloadBytes
);
if (!reservation.allowed) throw new Error(reservation.reason || 'Budget reservation refused');
return [{
  json: {
    ...item,
    jevPayload,
    budgetState,
    reservationAllowed: reservation.allowed,
    reservationReason: reservation.reason || '',
    requestStartTimeMs: Date.now()
  }
}];`
].join('\n\n');

// 3. Inspect response Code node
const inspectResponseCode = [
  "'use strict';",
  RATE_CARD_CONST,
  THRESHOLDS_CONST,
  embedLibFiles(['evidence.js', 'jev.js', 'budget.js']),
  `const upstream = $('Prepare request and reserve attempt').item.json;
const rawResp = $input.item.json || {};
const latencyMs = Math.max(1, Date.now() - (upstream.requestStartTimeMs || Date.now()));
const interpreted = interpretJev(rawResp, FROZEN_THRESHOLDS, RATE_CARD);
const attempts = [{
  latencyMs,
  usage: interpreted.usage,
  networkCalled: true,
  status: interpreted.valid ? 200 : 502
}];
const runSummary = summariseRun(attempts, DEFAULT_BUDGET_CONFIG.tariff);
return [{
  json: {
    runId: upstream.runId,
    transcript: upstream.transcript,
    inputHash: upstream.inputHash,
    providerValid: interpreted.valid,
    providerReason: interpreted.reason || '',
    decisions: {
      acceptedIds: interpreted.acceptedIds,
      uncertainIds: interpreted.uncertainIds,
      rejectedIds: interpreted.rejectedIds
    },
    probabilities: interpreted.probabilities,
    model: interpreted.model,
    runSummary
  }
}];`
].join('\n\n');

// 4. Assemble outline Code node
const assembleOutlineCode = [
  "'use strict';",
  RATE_CARD_CONST,
  embedLibFiles(['evidence.js', 'assemble.js', 'render.js']),
  `const item = $input.item.json;
const evidence = extractEvidence(item.transcript, RATE_CARD, DEFAULT_REQUEST_RULES);
const assembled = assembleOutline(item.transcript, RATE_CARD, item.decisions, evidence, DEFAULT_REQUEST_RULES);
const markdown = renderOutline(assembled.outline, RATE_CARD);
return [{
  json: {
    ...item,
    evidence,
    outline: assembled.outline,
    markdown,
    openQuestionIds: assembled.openQuestionIds,
    assembledRoute: assembled.route,
    humanPending: assembled.humanPending
  }
}];`
].join('\n\n');

// 5. Validate outline Code node
const validateOutlineCode = [
  "'use strict';",
  RATE_CARD_CONST,
  THRESHOLDS_CONST,
  embedLibFiles(['evidence.js', 'validate.js', 'trace.js']),
  `const item = $input.item.json;
const validation = checkOutline(item.outline, item.transcript, RATE_CARD, DEFAULT_REQUEST_RULES);
const finalRoute = (!validation.pass || item.assembledRoute === 'human' || validation.route === 'human') ? 'human' : 'review';
const humanPending = finalRoute === 'human';
const statusReason = !validation.pass
  ? 'Candidate outline failed validation; quarantined for human review'
  : (humanPending ? 'human review required for open questions' : 'ready for internal proposal review');
const trace = makeTrace({
  runId: item.runId,
  timestamp: new Date().toISOString(),
  transcriptId: item.transcript && item.transcript.id,
  inputHash: item.inputHash,
  rateCardVersion: RATE_CARD.version,
  rulesVersion: DEFAULT_REQUEST_RULES.version,
  thresholdsVersion: FROZEN_THRESHOLDS.version,
  model: item.model,
  attempts: item.runSummary && item.runSummary.attempts,
  latencyMs: item.runSummary && item.runSummary.latencyMs,
  usage: item.runSummary && item.runSummary.usage,
  costUsd: item.runSummary && item.runSummary.costUsd,
  costComplete: item.runSummary && item.runSummary.costComplete,
  probabilities: item.probabilities,
  scopeIds: validation.pass && item.outline ? item.outline.scopeLines.map((s) => s.itemId) : [],
  openQuestionIds: item.openQuestionIds || [],
  validatorPass: validation.pass,
  violationCodes: validation.violations.map((v) => v.code),
  route: finalRoute,
  humanPending,
  statusReason
});
return [{
  json: {
    ...item,
    validatorPass: validation.pass,
    violations: validation.violations,
    route: finalRoute,
    status: finalRoute,
    humanPending,
    message: statusReason,
    trace
  }
}];`
].join('\n\n');

// 6. Mark human review Code node
const markHumanReviewCode = [
  "'use strict';",
  RATE_CARD_CONST,
  THRESHOLDS_CONST,
  embedLibFiles(['trace.js']),
  `const item = $input.item.json || {};
const isPaused = item.route === 'paused';
const finalRoute = isPaused ? 'paused' : 'human';
const message = isPaused
  ? 'paused, human writes this one'
  : (item.message || item.providerReason || item.reason || 'human writes this one');
const quarantinedOutline = item.validatorPass === false ? (item.outline || null) : null;
const usableOutline = item.validatorPass === true ? (item.outline || null) : null;
const trace = item.trace || makeTrace({
  runId: item.runId || 'run-human',
  timestamp: new Date().toISOString(),
  transcriptId: (item.transcript && item.transcript.id) || 'unknown',
  inputHash: item.inputHash || '',
  rateCardVersion: RATE_CARD.version,
  rulesVersion: '2026-11-30',
  thresholdsVersion: FROZEN_THRESHOLDS.version,
  model: item.model || null,
  attempts: (item.runSummary && item.runSummary.attempts) || 0,
  latencyMs: (item.runSummary && item.runSummary.latencyMs) || 0,
  usage: (item.runSummary && item.runSummary.usage) || { input_tokens: 0, output_tokens: 0 },
  costUsd: item.runSummary ? item.runSummary.costUsd : 0,
  costComplete: item.runSummary ? item.runSummary.costComplete : true,
  probabilities: item.probabilities || {},
  scopeIds: usableOutline ? usableOutline.scopeLines.map((s) => s.itemId) : [],
  openQuestionIds: item.openQuestionIds || [],
  validatorPass: Boolean(item.validatorPass),
  violationCodes: Array.isArray(item.violations) ? item.violations.map((v) => v.code) : [],
  route: finalRoute,
  humanPending: true,
  statusReason: message
});
return [{
  json: {
    status: finalRoute,
    route: finalRoute,
    message,
    outline: usableOutline,
    quarantinedOutline,
    markdown: usableOutline ? item.markdown : null,
    violations: item.violations || [],
    openQuestionIds: item.openQuestionIds || [],
    humanPending: true,
    trace
  }
}];`
].join('\n\n');

function buildWorkflowJson() {
  return {
    name: 'Call transcript to proposal outline',
    active: false,
    nodes: [
      {
        id: 'node-webhook',
        name: 'Receive transcript',
        type: 'n8n-nodes-base.webhook',
        typeVersion: 2.1,
        position: [200, 300],
        webhookId: 'proposal-outline-webhook',
        parameters: {
          httpMethod: 'POST',
          path: 'proposal-outline',
          authentication: 'headerAuth',
          responseMode: 'responseNode',
          options: {}
        },
        credentials: {
          httpHeaderAuth: {
            name: 'Support desk webhook secret'
          }
        }
      },
      {
        id: 'node-normalise',
        name: 'Normalise and check pause',
        type: 'n8n-nodes-base.code',
        typeVersion: 2,
        position: [440, 300],
        parameters: {
          mode: 'runOnceForAllItems',
          language: 'javaScript',
          jsCode: normaliseCode
        }
      },
      {
        id: 'node-route-start',
        name: 'Route start',
        type: 'n8n-nodes-base.switch',
        typeVersion: 3.2,
        position: [680, 300],
        parameters: {
          rules: {
            values: [
              {
                outputKey: 'ready',
                conditions: {
                  options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
                  conditions: [
                    {
                      leftValue: '={{ $json.route }}',
                      operator: { type: 'string', operation: 'equals' },
                      rightValue: 'ready'
                    }
                  ],
                  combinator: 'and'
                }
              },
              {
                outputKey: 'paused',
                conditions: {
                  options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
                  conditions: [
                    {
                      leftValue: '={{ $json.route }}',
                      operator: { type: 'string', operation: 'equals' },
                      rightValue: 'paused'
                    }
                  ],
                  combinator: 'and'
                }
              },
              {
                outputKey: 'human',
                conditions: {
                  options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
                  conditions: [
                    {
                      leftValue: '={{ $json.route }}',
                      operator: { type: 'string', operation: 'equals' },
                      rightValue: 'human'
                    }
                  ],
                  combinator: 'and'
                }
              }
            ]
          },
          options: {
            fallbackOutput: 'extra',
            renameFallbackOutput: 'Fallback'
          }
        }
      },
      {
        id: 'node-prepare-request',
        name: 'Prepare request and reserve attempt',
        type: 'n8n-nodes-base.code',
        typeVersion: 2,
        position: [920, 180],
        onError: 'continueErrorOutput',
        parameters: {
          mode: 'runOnceForAllItems',
          language: 'javaScript',
          jsCode: prepareRequestCode
        }
      },
      {
        id: 'node-classify-jev',
        name: 'Classify requested items',
        type: 'n8n-nodes-base.httpRequest',
        typeVersion: 4.3,
        position: [1160, 180],
        retryOnFail: false,
        onError: 'continueRegularOutput',
        parameters: {
          method: 'POST',
          url: '={{ $env.JEV_API_URL }}',
          authentication: 'genericCredentialType',
          genericAuthType: 'httpHeaderAuth',
          sendBody: true,
          specifyBody: 'json',
          jsonBody: '={{ JSON.stringify($json.jevPayload) }}',
          options: {
            timeout: 15000
          }
        },
        credentials: {
          httpHeaderAuth: {
            name: 'Jev (TypeSafe) Header Auth'
          }
        }
      },
      {
        id: 'node-inspect-response',
        name: 'Inspect response',
        type: 'n8n-nodes-base.code',
        typeVersion: 2,
        position: [1400, 180],
        parameters: {
          mode: 'runOnceForAllItems',
          language: 'javaScript',
          jsCode: inspectResponseCode
        }
      },
      {
        id: 'node-route-provider',
        name: 'Route provider result',
        type: 'n8n-nodes-base.switch',
        typeVersion: 3.2,
        position: [1640, 180],
        parameters: {
          rules: {
            values: [
              {
                outputKey: 'valid',
                conditions: {
                  options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
                  conditions: [
                    {
                      leftValue: '={{ $json.providerValid }}',
                      operator: { type: 'boolean', operation: 'true', singleValue: true },
                      rightValue: true
                    }
                  ],
                  combinator: 'and'
                }
              }
            ]
          },
          options: {
            fallbackOutput: 'extra',
            renameFallbackOutput: 'Fallback'
          }
        }
      },
      {
        id: 'node-assemble-outline',
        name: 'Assemble outline',
        type: 'n8n-nodes-base.code',
        typeVersion: 2,
        position: [1880, 120],
        parameters: {
          mode: 'runOnceForAllItems',
          language: 'javaScript',
          jsCode: assembleOutlineCode
        }
      },
      {
        id: 'node-validate-outline',
        name: 'Validate outline',
        type: 'n8n-nodes-base.code',
        typeVersion: 2,
        position: [2120, 120],
        parameters: {
          mode: 'runOnceForAllItems',
          language: 'javaScript',
          jsCode: validateOutlineCode
        }
      },
      {
        id: 'node-route-validation',
        name: 'Route validation',
        type: 'n8n-nodes-base.if',
        typeVersion: 2.2,
        position: [2360, 120],
        parameters: {
          conditions: {
            options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
            conditions: [
              {
                leftValue: '={{ $json.validatorPass }}',
                operator: { type: 'boolean', operation: 'true', singleValue: true },
                rightValue: true
              },
              {
                leftValue: '={{ $json.route }}',
                operator: { type: 'string', operation: 'equals' },
                rightValue: 'review'
              }
            ],
            combinator: 'and'
          }
        }
      },
      {
        id: 'node-mark-human',
        name: 'Mark human review',
        type: 'n8n-nodes-base.code',
        typeVersion: 2,
        position: [2360, 380],
        parameters: {
          mode: 'runOnceForAllItems',
          language: 'javaScript',
          jsCode: markHumanReviewCode
        }
      },
      {
        id: 'node-record-trace',
        name: 'Record trace',
        type: 'n8n-nodes-base.dataTable',
        typeVersion: 1.1,
        position: [2640, 260],
        onError: 'continueErrorOutput',
        parameters: {
          resource: 'row',
          operation: 'insert',
          dataTableId: { __rl: true, mode: 'name', value: 'proposal_outline_trace' },
          columns: {
            mappingMode: 'defineBelow',
            value: {
              runId: '={{ $json.trace.runId }}',
              timestamp: '={{ $json.trace.timestamp }}',
              transcriptId: '={{ $json.trace.transcriptId }}',
              inputHash: '={{ $json.trace.inputHash }}',
              rateCardVersion: '={{ $json.trace.rateCardVersion }}',
              rulesVersion: '={{ $json.trace.rulesVersion }}',
              thresholdsVersion: '={{ $json.trace.thresholdsVersion }}',
              model: '={{ $json.trace.model }}',
              attempts: '={{ $json.trace.attempts }}',
              latencyMs: '={{ $json.trace.latencyMs }}',
              inputTokens: '={{ $json.trace.inputTokens }}',
              outputTokens: '={{ $json.trace.outputTokens }}',
              costUsd: '={{ $json.trace.costUsd }}',
              costComplete: '={{ $json.trace.costComplete }}',
              probabilitiesJson: '={{ $json.trace.probabilitiesJson }}',
              scopeIdsJson: '={{ $json.trace.scopeIdsJson }}',
              openQuestionIdsJson: '={{ $json.trace.openQuestionIdsJson }}',
              validatorPass: '={{ $json.trace.validatorPass }}',
              violationCodesJson: '={{ $json.trace.violationCodesJson }}',
              route: '={{ $json.trace.route }}',
              humanPending: '={{ $json.trace.humanPending }}',
              statusReason: '={{ $json.trace.statusReason }}'
            }
          }
        }
      },
      {
        id: 'node-return-result',
        name: 'Return result',
        type: 'n8n-nodes-base.respondToWebhook',
        typeVersion: 1.1,
        position: [2880, 260],
        parameters: {
          respondWith: 'json',
          responseBody:
            '={{ JSON.stringify((() => { const item = $("Mark human review").isExecuted ? $("Mark human review").item.json : $("Validate outline").item.json; return { status: $json.error ? "human" : (item.status || item.route || "human"), route: $json.error ? "human" : (item.route || "human"), message: $json.error ? "Audit trace write failed; human writes this one" : (item.message || ""), outline: $json.error ? null : (item.outline || null), violations: item.violations || [], humanPending: $json.error ? true : Boolean(item.humanPending) }; })()) }}',
          options: {
            responseCode: 200
          }
        }
      }
    ],
    connections: {
      'Receive transcript': {
        main: [[{ node: 'Normalise and check pause', type: 'main', index: 0 }]]
      },
      'Normalise and check pause': {
        main: [[{ node: 'Route start', type: 'main', index: 0 }]]
      },
      'Route start': {
        main: [
          [{ node: 'Prepare request and reserve attempt', type: 'main', index: 0 }],
          [{ node: 'Mark human review', type: 'main', index: 0 }],
          [{ node: 'Mark human review', type: 'main', index: 0 }],
          [{ node: 'Mark human review', type: 'main', index: 0 }]
        ]
      },
      'Prepare request and reserve attempt': {
        main: [[{ node: 'Classify requested items', type: 'main', index: 0 }], [{ node: 'Mark human review', type: 'main', index: 0 }]]
      },
      'Classify requested items': {
        main: [[{ node: 'Inspect response', type: 'main', index: 0 }]]
      },
      'Inspect response': {
        main: [[{ node: 'Route provider result', type: 'main', index: 0 }]]
      },
      'Route provider result': {
        main: [
          [{ node: 'Assemble outline', type: 'main', index: 0 }],
          [{ node: 'Mark human review', type: 'main', index: 0 }]
        ]
      },
      'Assemble outline': {
        main: [[{ node: 'Validate outline', type: 'main', index: 0 }]]
      },
      'Validate outline': {
        main: [[{ node: 'Route validation', type: 'main', index: 0 }]]
      },
      'Route validation': {
        main: [
          [{ node: 'Record trace', type: 'main', index: 0 }],
          [{ node: 'Mark human review', type: 'main', index: 0 }]
        ]
      },
      'Mark human review': {
        main: [[{ node: 'Record trace', type: 'main', index: 0 }]]
      },
      'Record trace': {
        main: [[{ node: 'Return result', type: 'main', index: 0 }], [{ node: 'Return result', type: 'main', index: 0 }]]
      }
    },
    settings: {
      executionOrder: 'v1',
      saveDataErrorExecution: 'none',
      saveDataSuccessExecution: 'none',
      saveManualExecutions: false
    }
  };
}

function buildWorkflowSdkTs() {
  return `import { workflow, node, trigger, newCredential, ifElse, switchCase, expr } from '@n8n/workflow-sdk';

const receiveTranscript = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2.1,
  config: {
    name: 'Receive transcript',
    position: [200, 300],
    parameters: {
      httpMethod: 'POST',
      path: 'proposal-outline',
      authentication: 'headerAuth',
      responseMode: 'responseNode',
      options: {}
    },
    credentials: {
      httpHeaderAuth: newCredential('Support desk webhook secret')
    }
  },
  output: [{ body: { id: 'E01' } }]
});

const normaliseAndCheckPause = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Normalise and check pause',
    position: [440, 300],
    parameters: {
      mode: 'runOnceForAllItems',
      language: 'javaScript',
      jsCode: ${JSON.stringify(normaliseCode)}
    }
  },
  output: [{ runId: 'run-1', route: 'ready', inputHash: 'hash', humanPending: false }]
});

const prepareRequestAndReserveAttempt = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Prepare request and reserve attempt',
    position: [920, 180],
    onError: 'continueErrorOutput',
    parameters: {
      mode: 'runOnceForAllItems',
      language: 'javaScript',
      jsCode: ${JSON.stringify(prepareRequestCode)}
    }
  },
  output: [{ runId: 'run-1', jevPayload: { model: 'jev-1.14.0' }, reservationAllowed: true }]
});

const classifyRequestedItems = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.3,
  config: {
    name: 'Classify requested items',
    position: [1160, 180],
    retryOnFail: false,
    onError: 'continueRegularOutput',
    parameters: {
      method: 'POST',
      url: expr('{{ $env.JEV_API_URL }}'),
      authentication: 'genericCredentialType',
      genericAuthType: 'httpHeaderAuth',
      sendBody: true,
      specifyBody: 'json',
      jsonBody: expr('{{ JSON.stringify($json.jevPayload) }}'),
      options: {
        timeout: 15000
      }
    },
    credentials: {
      httpHeaderAuth: newCredential('Jev (TypeSafe) Header Auth')
    }
  },
  output: [{ model: 'jev-1.14.0', answers: {}, usage: { input_tokens: 2140, output_tokens: 171 } }]
});

const inspectResponse = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Inspect response',
    position: [1400, 180],
    parameters: {
      mode: 'runOnceForAllItems',
      language: 'javaScript',
      jsCode: ${JSON.stringify(inspectResponseCode)}
    }
  },
  output: [{ runId: 'run-1', providerValid: true, model: 'jev-1.14.0' }]
});

const assembleOutlineNode = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Assemble outline',
    position: [1880, 120],
    parameters: {
      mode: 'runOnceForAllItems',
      language: 'javaScript',
      jsCode: ${JSON.stringify(assembleOutlineCode)}
    }
  },
  output: [{ runId: 'run-1', assembledRoute: 'review', humanPending: false }]
});

const validateOutlineNode = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Validate outline',
    position: [2120, 120],
    parameters: {
      mode: 'runOnceForAllItems',
      language: 'javaScript',
      jsCode: ${JSON.stringify(validateOutlineCode)}
    }
  },
  output: [{ runId: 'run-1', validatorPass: true, route: 'review', humanPending: false }]
});

const returnResult = node({
  type: 'n8n-nodes-base.respondToWebhook',
  version: 1.1,
  config: {
    name: 'Return result',
    position: [2880, 260],
    parameters: {
      respondWith: 'json',
      responseBody: expr('{{ JSON.stringify((() => { const item = $("Mark human review").isExecuted ? $("Mark human review").item.json : $("Validate outline").item.json; return { status: $json.error ? "human" : (item.status || item.route || "human"), route: $json.error ? "human" : (item.route || "human"), message: $json.error ? "Audit trace write failed; human writes this one" : (item.message || ""), outline: $json.error ? null : (item.outline || null), violations: item.violations || [], humanPending: $json.error ? true : Boolean(item.humanPending) }; })()) }}'),
      options: {
        responseCode: 200
      }
    }
  },
  output: [{ status: 'review', humanPending: false }]
});

const recordTrace = node({
  type: 'n8n-nodes-base.dataTable',
  version: 1.1,
  config: {
    name: 'Record trace',
    position: [2640, 260],
    onError: 'continueErrorOutput',
    parameters: {
      resource: 'row',
      operation: 'insert',
      dataTableId: { __rl: true, mode: 'name', value: 'proposal_outline_trace' },
      columns: {
        mappingMode: 'defineBelow',
        value: {
          runId: expr('{{ $json.trace.runId }}'),
          timestamp: expr('{{ $json.trace.timestamp }}'),
          transcriptId: expr('{{ $json.trace.transcriptId }}'),
          inputHash: expr('{{ $json.trace.inputHash }}'),
          rateCardVersion: expr('{{ $json.trace.rateCardVersion }}'),
          rulesVersion: expr('{{ $json.trace.rulesVersion }}'),
          thresholdsVersion: expr('{{ $json.trace.thresholdsVersion }}'),
          model: expr('{{ $json.trace.model }}'),
          attempts: expr('{{ $json.trace.attempts }}'),
          latencyMs: expr('{{ $json.trace.latencyMs }}'),
          inputTokens: expr('{{ $json.trace.inputTokens }}'),
          outputTokens: expr('{{ $json.trace.outputTokens }}'),
          costUsd: expr('{{ $json.trace.costUsd }}'),
          costComplete: expr('{{ $json.trace.costComplete }}'),
          probabilitiesJson: expr('{{ $json.trace.probabilitiesJson }}'),
          scopeIdsJson: expr('{{ $json.trace.scopeIdsJson }}'),
          openQuestionIdsJson: expr('{{ $json.trace.openQuestionIdsJson }}'),
          validatorPass: expr('{{ $json.trace.validatorPass }}'),
          violationCodesJson: expr('{{ $json.trace.violationCodesJson }}'),
          route: expr('{{ $json.trace.route }}'),
          humanPending: expr('{{ $json.trace.humanPending }}'),
          statusReason: expr('{{ $json.trace.statusReason }}')
        }
      }
    }
  },
  output: [{ id: 1 }]
});

const markHumanReview = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Mark human review',
    position: [2360, 380],
    parameters: {
      mode: 'runOnceForAllItems',
      language: 'javaScript',
      jsCode: ${JSON.stringify(markHumanReviewCode)}
    }
  },
  output: [{ status: 'human', route: 'human', humanPending: true }]
});

const routeValidation = ifElse({
  version: 2.2,
  config: {
    name: 'Route validation',
    position: [2360, 120],
    parameters: {
      conditions: {
        options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
        conditions: [
          {
            leftValue: expr('{{ $json.validatorPass }}'),
            operator: { type: 'boolean', operation: 'true', singleValue: true },
            rightValue: true
          },
          {
            leftValue: expr('{{ $json.route }}'),
            operator: { type: 'string', operation: 'equals' },
            rightValue: 'review'
          }
        ],
        combinator: 'and'
      }
    }
  }
});

const routeProviderResult = switchCase({
  version: 3.2,
  config: {
    name: 'Route provider result',
    position: [1640, 180],
    parameters: {
      rules: {
        values: [
          {
            outputKey: 'valid',
            conditions: {
              options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
              conditions: [
                {
                  leftValue: expr('{{ $json.providerValid }}'),
                  operator: { type: 'boolean', operation: 'true', singleValue: true },
                  rightValue: true
                }
              ],
              combinator: 'and'
            }
          }
        ]
      },
      options: {
        fallbackOutput: 'extra',
        renameFallbackOutput: 'Fallback'
      }
    }
  }
});

const routeStart = switchCase({
  version: 3.2,
  config: {
    name: 'Route start',
    position: [680, 300],
    parameters: {
      rules: {
        values: [
          {
            outputKey: 'ready',
            conditions: {
              options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
              conditions: [
                {
                  leftValue: expr('{{ $json.route }}'),
                  operator: { type: 'string', operation: 'equals' },
                  rightValue: 'ready'
                }
              ],
              combinator: 'and'
            }
          },
          {
            outputKey: 'paused',
            conditions: {
              options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
              conditions: [
                {
                  leftValue: expr('{{ $json.route }}'),
                  operator: { type: 'string', operation: 'equals' },
                  rightValue: 'paused'
                }
              ],
              combinator: 'and'
            }
          },
          {
            outputKey: 'human',
            conditions: {
              options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
              conditions: [
                {
                  leftValue: expr('{{ $json.route }}'),
                  operator: { type: 'string', operation: 'equals' },
                  rightValue: 'human'
                }
              ],
              combinator: 'and'
            }
          }
        ]
      },
      options: {
        fallbackOutput: 'extra',
        renameFallbackOutput: 'Fallback'
      }
    }
  }
});

export default workflow('call-transcript-to-proposal-outline', 'Call transcript to proposal outline')
  .add(receiveTranscript)
  .to(normaliseAndCheckPause)
  .to(
    routeStart
      .onCase(
        0,
        prepareRequestAndReserveAttempt
          .onError(markHumanReview)
          .to(classifyRequestedItems)
          .to(inspectResponse)
          .to(
            routeProviderResult
              .onCase(
                0,
                assembleOutlineNode
                  .to(validateOutlineNode)
                  .to(
                    routeValidation
                      .onTrue(recordTrace.onError(returnResult).to(returnResult))
                      .onFalse(markHumanReview.to(recordTrace))
                  )
              )
              .onCase(1, markHumanReview)
          )
      )
      .onCase(1, markHumanReview)
      .onCase(2, markHumanReview)
      .onCase(3, markHumanReview)
  );
`;
}

if (require.main === module) {
  const wfJson = buildWorkflowJson();
  const wfSdk = buildWorkflowSdkTs();
  fs.writeFileSync(path.join(rootDir, 'workflow.json'), JSON.stringify(wfJson, null, 2) + '\n');
  fs.writeFileSync(path.join(rootDir, 'workflow.sdk.ts'), wfSdk);
  console.log('Generated workflow.json and workflow.sdk.ts with embedded lib/ source.');
}

module.exports = {
  stripCommonJsWrapper,
  embedLibFiles,
  buildWorkflowJson,
  buildWorkflowSdkTs
};
