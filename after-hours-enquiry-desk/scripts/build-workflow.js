'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const libSource = fs.readFileSync(path.join(root, 'lib/desk.js'), 'utf8');
const deskConfig = JSON.parse(fs.readFileSync(path.join(root, 'config/desk.json'), 'utf8'));
deskConfig.thresholds = JSON.parse(fs.readFileSync(path.join(root, 'config/thresholds.json'), 'utf8'));

const markerStart = '// --- BEGIN EMBEDDED LIB/DESK.JS ---';
const markerEnd = '// --- END EMBEDDED LIB/DESK.JS ---';

const startIdx = libSource.indexOf(markerStart);
const endIdx = libSource.indexOf(markerEnd);
if (startIdx === -1 || endIdx === -1) {
  throw new Error('Could not find embed markers in lib/desk.js');
}

const embeddedLib = libSource.slice(startIdx, endIdx + markerEnd.length);
const configForEmbed = JSON.parse(JSON.stringify(deskConfig));
if (configForEmbed.templates) {
  for (const k of Object.keys(configForEmbed.templates)) {
    if (configForEmbed.templates[k].body) {
      configForEmbed.templates[k].body = configForEmbed.templates[k].body.replace(/\{\{firstName\}\}/g, '__FIRST_NAME__');
    }
  }
}
const embeddedConfigJson = JSON.stringify(configForEmbed, null, 2).replace(/__FIRST_NAME__/g, '" + "{" + "{firstName}" + "}" + "');

const intakeCodeJs = `${embeddedLib}

const DESK_CONFIG = ${embeddedConfigJson};
const rawEnvPaused = (typeof $env !== 'undefined' && $env) ? $env.DESK_PAUSED : undefined;
const item = $input.first().json || {};
const body = item.body || item;
const receivedAt = new Date().toISOString();
const execId = typeof $execution !== 'undefined' && $execution.id ? String($execution.id) : ('exec-' + Date.now());
const paused = isPauseActive({}, rawEnvPaused);
const validation = validateSubmission(body, DESK_CONFIG.limits);
const spamCheck = validation.ok ? checkSpam(validation.value, DESK_CONFIG.spamRules) : { spam: false, reasons: [] };

let initialGate = 'eligible';
if (!validation.ok) {
  initialGate = 'invalid';
} else if (spamCheck.spam) {
  initialGate = 'spam';
}

return [{
  json: {
    ref: execId,
    kind: 'submission',
    receivedAt,
    paused,
    initialGate,
    body,
    validation,
    email: (validation.value && validation.value.email) || '',
    phone: (validation.value && validation.value.phone) || '',
    firstName: (validation.value && validation.value.sanitisedFirstName) || 'Customer',
    message: redactSecrets((validation.value && validation.value.message) || '').slice(0, 500),
    route: 'pending_intake',
    label: 'pending',
    ackPrepared: false,
    alertPrepared: false,
    safetyTemplateId: null,
    templateVersion: DESK_CONFIG.templateVersion,
    reasons: '',
    fault: null
  }
}];
`;

const preJudgeCodeJs = `${embeddedLib}
const DESK_CONFIG = ${embeddedConfigJson};
const intake = $('Config and Validation').first().json;
let emailCandidates = [];
try { emailCandidates = $('Candidate Lookup (24h)').all(); } catch (_) { /* bypassed for invalid/spam */ }
const priorRows = emailCandidates.concat($input.all()).map(i => i.json)
  .filter(r => r && r.id && r.ref !== intake.ref);
const context = { ref: intake.ref, receivedAt: intake.receivedAt, priorRows,
  paused: intake.paused, config: DESK_CONFIG, validation: intake.validation };
const settled = classify(intake.body, context);
return [{ json: { context, settled, needJev: !settled,
  jevRequest: !settled ? makeJevRequest(intake.validation.value, intake.receivedAt, DESK_CONFIG) : null } }];
`;

const classifyAndPrepareCodeJs = `${embeddedLib}
const DESK_CONFIG = ${embeddedConfigJson};
const intake = $('Config and Validation').first().json;
let prepared;
try { const candidate = $('Code Safety and Judge Request').first().json; if (candidate.context) prepared = candidate; } catch (_) { /* VM direct code-floor probes */ }
const context = prepared ? prepared.context : {
  ref: intake.ref, receivedAt: intake.receivedAt, priorRows: $input.all().map(i => i.json).filter(r => r && r.id && r.ref !== intake.ref),
  paused: intake.paused, config: DESK_CONFIG, validation: intake.validation
};
let decision = prepared?.settled || classify(intake.body, context);
let jev = null;
if (!decision) {
  try {
    const response = $input.first().json;
    if (!Number.isInteger(response.statusCode) || response.statusCode < 200 || response.statusCode >= 300) throw new Error('jev_http');
    jev = parseJevResponse(response.body);
    decision = classify(intake.body, Object.assign({}, context, { probabilities: jev.probabilities }));
  } catch (_) {
    decision = classify(intake.body, Object.assign({}, context, { jevError: 'jev_unavailable' }));
  }
}
const actions = prepareActions(decision, intake.validation ? intake.validation.value : {}, DESK_CONFIG, context);
const logRecord = makeLogRecord(context, decision, actions);
return [{ json: Object.assign({}, logRecord, {
  paused: Boolean(intake.paused), templateApproved: Boolean(actions.templateApproved),
  eligibleAction: Boolean(actions.ackPrepared || actions.alertPrepared), liveSendEnabled: false,
  ack: actions.ack, alert: actions.alert, status: actions.status, jev
}) }];
`;

const showcaseOutcomeCodeJs = `const item = $input.first().json || {};
const source = (typeof $ === 'function')
  ? (function() { try { return $('Dedupe, Classify and Prepare').first().json || item; } catch (_) { return item; } })()
  : item;
return [{
  json: {
    ref: source.ref,
    label: source.label,
    route: source.route,
    outboundGatePassed: true,
    ack_prepared: Boolean(source.ackPrepared),
    urgent_alert_prepared: Boolean(source.alertPrepared),
    safetyTemplateId: source.safetyTemplateId || null,
    liveSendEnabled: false,
    receipt: {
      status: 'received',
      reference: source.ref,
      message: 'Thank you for contacting Fenmere Property Services. Your enquiry has been logged.'
    }
  }
}];
`;

const suppressionRecordCodeJs = `const item = $input.first().json || {};
const source = (typeof $ === 'function')
  ? (function() { try { return $('Dedupe, Classify and Prepare').first().json || item; } catch (_) { return item; } })()
  : item;
return [{
  json: {
    ref: source.ref,
    label: source.label,
    route: source.route,
    outboundGatePassed: false,
    suppressed: true,
    ack_prepared: Boolean(source.ackPrepared),
    urgent_alert_prepared: Boolean(source.alertPrepared),
    safetyTemplateId: source.safetyTemplateId || null,
    liveSendEnabled: false,
    receipt: {
      status: 'received',
      reference: source.ref,
      message: 'Thank you for contacting Fenmere Property Services. Your enquiry has been logged.'
    }
  }
}];
`;

const errorHandlerCodeJs = `${embeddedLib}

const errItem = $input.first().json || {};
const rawEnvPaused = (typeof $env !== 'undefined' && $env) ? $env.DESK_PAUSED : undefined;
const paused = isPauseActive({}, rawEnvPaused);
const nowIso = new Date().toISOString();
return [{
  json: {
    ref: 'err-' + Date.now(),
    kind: 'failure',
    receivedAt: nowIso,
    paused,
    email: '',
    phone: '',
    firstName: 'System',
    message: 'Workflow execution or storage error captured',
    label: 'unknown',
    route: 'human',
    ackPrepared: false,
    alertPrepared: false,
    safetyTemplateId: null,
    templateVersion: '${deskConfig.templateVersion}',
    reasons: 'workflow_error',
    fault: 'recoverable_failure',
    failure_alert_prepared: !paused,
    receipt: {
      status: 'received',
      reference: 'err-' + Date.now(),
      message: 'Thank you for contacting Fenmere Property Services. Your enquiry has been received.'
    }
  }
}];
`;

const dataTableSchema = [
  { id: 'ref', displayName: 'ref', required: false, defaultMatch: true, display: true, type: 'string', canBeUsedToMatch: true },
  { id: 'kind', displayName: 'kind', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
  { id: 'receivedAt', displayName: 'receivedAt', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
  { id: 'email', displayName: 'email', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
  { id: 'phone', displayName: 'phone', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
  { id: 'firstName', displayName: 'firstName', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
  { id: 'message', displayName: 'message', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: false },
  { id: 'label', displayName: 'label', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
  { id: 'route', displayName: 'route', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
  { id: 'ackPrepared', displayName: 'ackPrepared', required: false, defaultMatch: false, display: true, type: 'boolean', canBeUsedToMatch: false },
  { id: 'alertPrepared', displayName: 'alertPrepared', required: false, defaultMatch: false, display: true, type: 'boolean', canBeUsedToMatch: false },
  { id: 'safetyTemplateId', displayName: 'safetyTemplateId', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: false },
  { id: 'templateVersion', displayName: 'templateVersion', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: false },
  { id: 'reasons', displayName: 'reasons', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: false },
  { id: 'fault', displayName: 'fault', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: false }
];

const dataTableColumnsValueJson = {
  ref: '={{ $json.ref }}',
  kind: '={{ $json.kind }}',
  receivedAt: '={{ $json.receivedAt }}',
  email: '={{ $json.email }}',
  phone: '={{ $json.phone }}',
  firstName: '={{ $json.firstName }}',
  message: '={{ $json.message }}',
  label: '={{ $json.label }}',
  route: '={{ $json.route }}',
  ackPrepared: '={{ $json.ackPrepared }}',
  alertPrepared: '={{ $json.alertPrepared }}',
  safetyTemplateId: '={{ $json.safetyTemplateId }}',
  templateVersion: '={{ $json.templateVersion }}',
  reasons: '={{ $json.reasons }}',
  fault: '={{ $json.fault }}'
};

const companionWorkflow = {
  name: 'After-hours enquiry desk — errors',
  active: false,
  nodes: [
    {
      parameters: {},
      id: 'err-trigger-1',
      name: 'Error Trigger',
      type: 'n8n-nodes-base.errorTrigger',
      typeVersion: 1,
      position: [200, 300]
    },
    {
      parameters: {
        mode: 'runOnceForAllItems',
        language: 'javaScript',
        jsCode: errorHandlerCodeJs
      },
      id: 'err-code-1',
      name: 'Format Failure Record',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [420, 300]
    },
    {
      parameters: {
        resource: 'row',
        operation: 'insert',
        dataTableId: {
          __rl: true,
          mode: 'name',
          value: 'after_hours_log'
        },
        columns: {
          mappingMode: 'defineBelow',
          value: dataTableColumnsValueJson,
          schema: dataTableSchema
        },
        options: {}
      },
      id: 'err-dt-1',
      name: 'Record Error in Log Table',
      type: 'n8n-nodes-base.dataTable',
      typeVersion: 1.1,
      position: [640, 300]
    },
    {
      parameters: {
        fromEmail: 'no-reply@example.co.uk',
        toEmail: 'oncall.owner@example.co.uk',
        subject: 'Fenmere Desk Failure Alert (Placeholder)',
        text: 'Workflow failure recorded. Placeholder disabled in showcase.'
      },
      id: 'err-email-placeholder-1',
      name: 'Failure Alert Email (Disabled Placeholder)',
      type: 'n8n-nodes-base.emailSend',
      typeVersion: 1,
      disabled: true,
      position: [860, 460]
    }
  ],
  connections: {
    'Error Trigger': {
      main: [[{ node: 'Format Failure Record', type: 'main', index: 0 }]]
    },
    'Format Failure Record': {
      main: [[{ node: 'Record Error in Log Table', type: 'main', index: 0 }]]
    }
  },
  settings: {
    executionOrder: 'v1'
  }
};

const mainWorkflow = {
  name: 'After-hours enquiry desk',
  active: false,
  nodes: [
    {
      parameters: {
        httpMethod: 'POST',
        path: 'fenmere-after-hours-enquiry',
        authentication: 'headerAuth',
        responseMode: 'responseNode',
        options: {}
      },
      id: 'node-webhook-1',
      name: 'POST Intake Webhook',
      type: 'n8n-nodes-base.webhook',
      typeVersion: 2.2,
      position: [180, 300],
      credentials: {
        httpHeaderAuth: {
          name: 'Fenmere Webhook Header Auth'
        }
      }
    },
    {
      parameters: {
        mode: 'runOnceForAllItems',
        language: 'javaScript',
        jsCode: intakeCodeJs
      },
      id: 'node-code-intake-2',
      name: 'Config and Validation',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [400, 300]
    },
    {
      parameters: {
        resource: 'row',
        operation: 'insert',
        dataTableId: {
          __rl: true,
          mode: 'name',
          value: 'after_hours_log'
        },
        columns: {
          mappingMode: 'defineBelow',
          value: dataTableColumnsValueJson,
          schema: dataTableSchema
        },
        options: {}
      },
      id: 'node-dt-insert-3',
      name: 'Initial Audit Insert',
      type: 'n8n-nodes-base.dataTable',
      typeVersion: 1.1,
      retryOnFail: true,
      maxTries: 3,
      waitBetweenTries: 500,
      onError: 'continueErrorOutput',
      position: [620, 300]
    },
    {
      parameters: {
        rules: {
          values: [
            {
              outputKey: 'invalid',
              conditions: {
                options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
                conditions: [
                  {
                    leftValue: '={{ $(\'Config and Validation\').first().json.initialGate }}',
                    operator: { type: 'string', operation: 'equals' },
                    rightValue: 'invalid'
                  }
                ],
                combinator: 'and'
              }
            },
            {
              outputKey: 'spam',
              conditions: {
                options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
                conditions: [
                  {
                    leftValue: '={{ $(\'Config and Validation\').first().json.initialGate }}',
                    operator: { type: 'string', operation: 'equals' },
                    rightValue: 'spam'
                  }
                ],
                combinator: 'and'
              }
            },
            {
              outputKey: 'eligible',
              conditions: {
                options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
                conditions: [
                  {
                    leftValue: '={{ $(\'Config and Validation\').first().json.initialGate }}',
                    operator: { type: 'string', operation: 'equals' },
                    rightValue: 'eligible'
                  }
                ],
                combinator: 'and'
              }
            }
          ]
        },
        options: {
          fallbackOutput: 'extra',
          renameFallbackOutput: 'Default Human'
        }
      },
      id: 'node-switch-4',
      name: 'Validation Routing',
      type: 'n8n-nodes-base.switch',
      typeVersion: 3.2,
      position: [840, 300]
    },
    {
      parameters: {
        resource: 'row',
        operation: 'get',
        dataTableId: {
          __rl: true,
          mode: 'name',
          value: 'after_hours_log'
        },
        matchType: 'allConditions',
        filters: { conditions: [
          { keyName: 'receivedAt', condition: 'gte', keyValue: "={{ new Date(new Date($('Config and Validation').first().json.receivedAt).getTime() - 86400000).toISOString() }}" },
          { keyName: "={{ $('Config and Validation').first().json.email ? 'email' : 'phone' }}", condition: 'eq', keyValue: "={{ $('Config and Validation').first().json.email || $('Config and Validation').first().json.phone }}" }
        ] },
        returnAll: true,
        orderBy: true,
        orderByColumn: 'receivedAt',
        orderByDirection: 'DESC'
      },
      id: 'node-dt-lookup-5',
      name: 'Candidate Lookup (24h)',
      type: 'n8n-nodes-base.dataTable',
      typeVersion: 1.1,
      retryOnFail: true,
      maxTries: 3,
      waitBetweenTries: 500,
      onError: 'continueErrorOutput',
      position: [1060, 300]
    },
    {
      parameters: {
        mode: 'runOnceForAllItems',
        language: 'javaScript',
        jsCode: classifyAndPrepareCodeJs
      },
      id: 'node-code-classify-6',
      name: 'Dedupe, Classify and Prepare',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [1280, 300]
    },
    {
      parameters: {
        resource: 'row',
        operation: 'update',
        dataTableId: {
          __rl: true,
          mode: 'name',
          value: 'after_hours_log'
        },
        matchType: 'allConditions',
        filters: {
          conditions: [
            {
              keyName: 'ref',
              condition: 'eq',
              keyValue: '={{ $json.ref }}'
            }
          ]
        },
        columns: {
          mappingMode: 'defineBelow',
          value: {
            label: '={{ $json.label }}',
            route: '={{ $json.route }}',
            ackPrepared: '={{ $json.ackPrepared }}',
            alertPrepared: '={{ $json.alertPrepared }}',
            safetyTemplateId: '={{ $json.safetyTemplateId }}',
            templateVersion: '={{ $json.templateVersion }}',
            reasons: '={{ $json.reasons }}'
          },
          schema: [
            { id: 'label', displayName: 'label', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
            { id: 'route', displayName: 'route', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
            { id: 'ackPrepared', displayName: 'ackPrepared', required: false, defaultMatch: false, display: true, type: 'boolean', canBeUsedToMatch: false },
            { id: 'alertPrepared', displayName: 'alertPrepared', required: false, defaultMatch: false, display: true, type: 'boolean', canBeUsedToMatch: false },
            { id: 'safetyTemplateId', displayName: 'safetyTemplateId', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: false },
            { id: 'templateVersion', displayName: 'templateVersion', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: false },
            { id: 'reasons', displayName: 'reasons', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: false }
          ]
        },
        options: {}
      },
      id: 'node-dt-final-7',
      name: 'Audit Finalisation',
      type: 'n8n-nodes-base.dataTable',
      typeVersion: 1.1,
      retryOnFail: true,
      maxTries: 3,
      waitBetweenTries: 500,
      onError: 'continueErrorOutput',
      position: [1500, 300]
    },
    {
      parameters: {
        conditions: {
          options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
          conditions: [
            {
              leftValue: '={{ $(\'Dedupe, Classify and Prepare\').first().json.paused }}',
              operator: { type: 'boolean', operation: 'false' }
            },
            {
              leftValue: '={{ $(\'Dedupe, Classify and Prepare\').first().json.templateApproved }}',
              operator: { type: 'boolean', operation: 'true' }
            },
            {
              leftValue: '={{ $(\'Dedupe, Classify and Prepare\').first().json.eligibleAction }}',
              operator: { type: 'boolean', operation: 'true' }
            },
            {
              leftValue: '={{ $(\'Dedupe, Classify and Prepare\').first().json.liveSendEnabled }}',
              operator: { type: 'boolean', operation: 'true' }
            }
          ],
          combinator: 'and'
        }
      },
      id: 'node-if-gate-8',
      name: 'Outbound Gate',
      type: 'n8n-nodes-base.if',
      typeVersion: 2.2,
      position: [1720, 300]
    },
    {
      parameters: {
        mode: 'runOnceForAllItems',
        language: 'javaScript',
        jsCode: showcaseOutcomeCodeJs
      },
      id: 'node-code-showcase-9',
      name: 'Record Showcase Outcome',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [1940, 220]
    },
    {
      parameters: {
        mode: 'runOnceForAllItems',
        language: 'javaScript',
        jsCode: suppressionRecordCodeJs
      },
      id: 'node-code-suppress-10',
      name: 'Record Suppression Outcome',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [1940, 380]
    },
    {
      parameters: {
        respondWith: 'json',
        responseBody: '={{ JSON.stringify($json.receipt) }}',
        options: {
          responseCode: 200
        }
      },
      id: 'node-respond-11',
      name: 'Respond to Webhook',
      type: 'n8n-nodes-base.respondToWebhook',
      typeVersion: 1.1,
      position: [2160, 300]
    },
    {
      parameters: {
        mode: 'runOnceForAllItems',
        language: 'javaScript',
        jsCode: errorHandlerCodeJs
      },
      id: 'node-code-err-12',
      name: 'Recoverable Failure Handler',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [1500, 560]
    },
    {
      parameters: {
        resource: 'row',
        operation: 'insert',
        dataTableId: {
          __rl: true,
          mode: 'name',
          value: 'after_hours_log'
        },
        columns: {
          mappingMode: 'defineBelow',
          value: dataTableColumnsValueJson,
          schema: dataTableSchema
        },
        options: {}
      },
      id: 'node-dt-err-13',
      name: 'Record Failure Row',
      type: 'n8n-nodes-base.dataTable',
      typeVersion: 1.1,
      onError: 'continueErrorOutput',
      position: [1720, 560]
    },
    {
      parameters: {
        respondWith: 'json',
        responseBody: '={{ JSON.stringify({ status: "received", message: "Thank you for contacting Fenmere Property Services. Your enquiry has been received." }) }}',
        options: {
          responseCode: 202
        }
      },
      id: 'node-respond-failure-14',
      name: 'Respond Non-Committal Receipt (202)',
      type: 'n8n-nodes-base.respondToWebhook',
      typeVersion: 1.1,
      position: [1940, 560]
    },
    {
      parameters: {
        fromEmail: 'enquiries@example.co.uk',
        toEmail: '={{ $json.email }}',
        subject: 'Fenmere Property Services Acknowledgement (Placeholder)',
        text: 'Disabled customer acknowledgement placeholder.'
      },
      id: 'node-email-ack-placeholder-15',
      name: 'Customer Ack Email (Disabled Placeholder)',
      type: 'n8n-nodes-base.emailSend',
      typeVersion: 1,
      disabled: true,
      position: [2160, 560]
    },
    {
      parameters: {
        fromEmail: 'alerts@example.co.uk',
        toEmail: 'oncall.owner@example.co.uk',
        subject: 'Fenmere Urgent Job Alert (Placeholder)',
        text: 'Disabled urgent on-call alert placeholder.'
      },
      id: 'node-email-urgent-placeholder-16',
      name: 'Urgent Alert Email (Disabled Placeholder)',
      type: 'n8n-nodes-base.emailSend',
      typeVersion: 1,
      disabled: true,
      position: [2160, 720]
    },
    {
      parameters: {
        fromEmail: 'alerts@example.co.uk',
        toEmail: 'oncall.owner@example.co.uk',
        subject: 'Fenmere Workflow Failure Alert (Placeholder)',
        text: 'Disabled failure alert placeholder.'
      },
      id: 'node-email-failure-placeholder-17',
      name: 'Failure Alert Email (Disabled Placeholder)',
      type: 'n8n-nodes-base.emailSend',
      typeVersion: 1,
      disabled: true,
      position: [2160, 880]
    }
  ],
  connections: {
    'POST Intake Webhook': {
      main: [[{ node: 'Config and Validation', type: 'main', index: 0 }]]
    },
    'Config and Validation': {
      main: [[{ node: 'Initial Audit Insert', type: 'main', index: 0 }]]
    },
    'Initial Audit Insert': {
      main: [
        [{ node: 'Validation Routing', type: 'main', index: 0 }],
        [{ node: 'Recoverable Failure Handler', type: 'main', index: 0 }]
      ]
    },
    'Validation Routing': {
      main: [
        [{ node: 'Dedupe, Classify and Prepare', type: 'main', index: 0 }],
        [{ node: 'Dedupe, Classify and Prepare', type: 'main', index: 0 }],
        [{ node: 'Candidate Lookup (24h)', type: 'main', index: 0 }],
        [{ node: 'Dedupe, Classify and Prepare', type: 'main', index: 0 }]
      ]
    },
    'Candidate Lookup (24h)': {
      main: [
        [{ node: 'Dedupe, Classify and Prepare', type: 'main', index: 0 }],
        [{ node: 'Recoverable Failure Handler', type: 'main', index: 0 }]
      ]
    },
    'Dedupe, Classify and Prepare': {
      main: [[{ node: 'Audit Finalisation', type: 'main', index: 0 }]]
    },
    'Audit Finalisation': {
      main: [
        [{ node: 'Outbound Gate', type: 'main', index: 0 }],
        [{ node: 'Recoverable Failure Handler', type: 'main', index: 0 }]
      ]
    },
    'Outbound Gate': {
      main: [
        [{ node: 'Record Showcase Outcome', type: 'main', index: 0 }],
        [{ node: 'Record Suppression Outcome', type: 'main', index: 0 }]
      ]
    },
    'Record Showcase Outcome': {
      main: [[{ node: 'Respond to Webhook', type: 'main', index: 0 }]]
    },
    'Record Suppression Outcome': {
      main: [[{ node: 'Respond to Webhook', type: 'main', index: 0 }]]
    },
    'Recoverable Failure Handler': {
      main: [[{ node: 'Record Failure Row', type: 'main', index: 0 }]]
    },
    'Record Failure Row': {
      main: [
        [{ node: 'Respond Non-Committal Receipt (202)', type: 'main', index: 0 }],
        [{ node: 'Respond Non-Committal Receipt (202)', type: 'main', index: 0 }]
      ]
    }
  },
  settings: {
    executionOrder: 'v1'
  }
};

const phoneLookup = JSON.parse(JSON.stringify(mainWorkflow.nodes.find(n => n.name === 'Candidate Lookup (24h)')));
phoneLookup.name = 'Phone Candidate Lookup (24h)';
phoneLookup.id = 'node-dt-phone-lookup';
phoneLookup.position = [1170, 420];
phoneLookup.parameters.filters.conditions[1] = {
  keyName: "={{ $('Config and Validation').first().json.phone ? 'phone' : 'email' }}",
  condition: 'eq',
  keyValue: "={{ $('Config and Validation').first().json.phone || $('Config and Validation').first().json.email }}"
};
mainWorkflow.nodes.push(phoneLookup);
mainWorkflow.connections['Candidate Lookup (24h)'].main[0] = [{ node: phoneLookup.name, type: 'main', index: 0 }];
mainWorkflow.connections[phoneLookup.name] = { main: [
  [{ node: 'Dedupe, Classify and Prepare', type: 'main', index: 0 }],
  [{ node: 'Recoverable Failure Handler', type: 'main', index: 0 }]
] };

// Jev is HTTP-only. Explicit status branches give at most two retries, solely on 429/5xx.
const edge = name => ({ node: name, type: 'main', index: 0 });
const codeNode = (name, jsCode, position) => ({ name, id: name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
  type: 'n8n-nodes-base.code', typeVersion: 2, position,
  parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode }, onError: 'continueErrorOutput' });
const boolNode = (name, leftValue, position) => ({ name, id: name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
  type: 'n8n-nodes-base.if', typeVersion: 2.2, position,
  parameters: { conditions: { options: { typeValidation: 'strict' }, conditions: [
    { leftValue, operator: { type: 'boolean', operation: 'true' } }
  ], combinator: 'and' } } });
mainWorkflow.nodes.push(codeNode('Code Safety and Judge Request', preJudgeCodeJs, [1200, 100]));
mainWorkflow.nodes.push(boolNode('Need Jev Judge', '={{ $json.needJev }}', [1400, 100]));
for (let attempt = 0; attempt < 3; attempt++) {
  const name = attempt ? 'Jev Retry ' + attempt : 'Jev Urgency Judge';
  mainWorkflow.nodes.push({ name, id: 'jev-http-' + attempt, type: 'n8n-nodes-base.httpRequest', typeVersion: 4.5,
    position: [1600 + attempt * 360, 100], onError: 'continueErrorOutput', retryOnFail: false,
    credentials: { httpHeaderAuth: { name: 'Jev (TypeSafe) Header Auth' } },
    parameters: { method: 'POST', url: '={{ $env.JEV_API_URL }}', authentication: 'genericCredentialType',
      genericAuthType: 'httpHeaderAuth', sendBody: true, specifyBody: 'json',
      jsonBody: "={{ JSON.stringify($('Code Safety and Judge Request').first().json.jevRequest) }}",
      options: { timeout: 5000, redirect: { redirect: { followRedirects: false } },
        response: { response: { fullResponse: true, neverError: true, responseFormat: 'json' } } } } });
  const next = attempt < 2 ? 'Retry Jev Status ' + attempt : 'Dedupe, Classify and Prepare';
  mainWorkflow.connections[name] = { main: [[edge(next)], [edge('Dedupe, Classify and Prepare')]] };
  if (attempt < 2) {
    mainWorkflow.nodes.push(boolNode(next, '={{ $json.statusCode === 429 || ($json.statusCode >= 500 && $json.statusCode <= 599) }}', [1780 + attempt * 360, 100]));
    mainWorkflow.connections[next] = { main: [[edge('Jev Retry ' + (attempt + 1))], [edge('Dedupe, Classify and Prepare')]] };
  }
}
mainWorkflow.connections['Code Safety and Judge Request'] = { main: [[edge('Need Jev Judge')], [edge('Recoverable Failure Handler')]] };
mainWorkflow.connections['Need Jev Judge'] = { main: [[edge('Jev Urgency Judge')], [edge('Dedupe, Classify and Prepare')]] };
for (const branch of mainWorkflow.connections['Validation Routing'].main) {
  if (branch[0].node === 'Dedupe, Classify and Prepare') branch[0] = edge('Code Safety and Judge Request');
}
mainWorkflow.connections[phoneLookup.name].main[0] = [edge('Code Safety and Judge Request')];
// Explicit human/alert preparation queues, after durable finalisation; they do not send.
mainWorkflow.nodes.push(boolNode('Human Review Route', "={{ ['human', 'human_contact', 'human_with_internal_flag', 'paused_human'].includes($('Dedupe, Classify and Prepare').first().json.route) }}", [1650, 400]));
mainWorkflow.nodes.push(boolNode('Alert Review Route', "={{ $('Dedupe, Classify and Prepare').first().json.alertPrepared === true }}", [1850, 400]));
mainWorkflow.nodes.push(codeNode('Human Queue Record', suppressionRecordCodeJs, [2050, 300]));
mainWorkflow.nodes.push(codeNode('Alert Queue Record', suppressionRecordCodeJs, [2050, 450]));
mainWorkflow.connections['Audit Finalisation'].main[0] = [edge('Human Review Route')];
mainWorkflow.connections['Human Review Route'] = { main: [[edge('Human Queue Record')], [edge('Alert Review Route')]] };
mainWorkflow.connections['Alert Review Route'] = { main: [[edge('Alert Queue Record')], [edge('Outbound Gate')]] };
mainWorkflow.connections['Human Queue Record'] = { main: [[edge('Respond to Webhook')], [edge('Recoverable Failure Handler')]] };
mainWorkflow.connections['Alert Queue Record'] = { main: [[edge('Outbound Gate')], [edge('Recoverable Failure Handler')]] };
for (const n of mainWorkflow.nodes.filter(n => n.type === 'n8n-nodes-base.code')) {
  n.onError = 'continueErrorOutput';
  if (n.name === 'Recoverable Failure Handler') {
    mainWorkflow.connections[n.name].main[1] = [edge('Respond Non-Committal Receipt (202)')];
  } else {
    const link = mainWorkflow.connections[n.name];
    if (link && !link.main[1]) link.main[1] = [edge('Recoverable Failure Handler')];
  }
}
// Insert retries can duplicate writes on ambiguous failures; never retry an insert automatically.
for (const n of [...mainWorkflow.nodes, ...companionWorkflow.nodes]) {
  if (n.type === 'n8n-nodes-base.dataTable' && n.parameters.operation === 'insert') n.retryOnFail = false;
}

fs.writeFileSync(path.join(root, 'workflow.json'), JSON.stringify(mainWorkflow, null, 2) + '\n');
fs.writeFileSync(path.join(root, 'workflow.errors.json'), JSON.stringify(companionWorkflow, null, 2) + '\n');

// Serialize the same final nodes and edges as workflow.json, including error outputs.
function sdkValue(value) {
  if (typeof value === 'string' && value.startsWith('={{')) return 'expr(' + JSON.stringify(value.slice(1)) + ')';
  if (Array.isArray(value)) return '[' + value.map(sdkValue).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.entries(value).map(([k,v]) => JSON.stringify(k) + ':' + sdkValue(v)).join(',') + '}';
  return JSON.stringify(value);
}
const names = Object.fromEntries(mainWorkflow.nodes.map((n,i) => [n.name, 'n' + i]));
let sdkContent = "import { workflow, node, trigger, newCredential, ifElse, switchCase, expr } from '@n8n/workflow-sdk';\n\n// Inactive repository export; the maintainer must validate on its own inactive instance.\n";
for (const n of mainWorkflow.nodes) {
  const config = { name: n.name, parameters: n.parameters };
  for (const key of ['disabled','retryOnFail','maxTries','waitBetweenTries','onError']) if (n[key] !== undefined) config[key] = n[key];
  let serialized = sdkValue(config);
  if (n.credentials) serialized = serialized.slice(0,-1) + ',credentials:{' + Object.entries(n.credentials).map(([k,v]) => JSON.stringify(k) + ':newCredential(' + JSON.stringify(v.name) + ')').join(',') + '}}';
  const factory = n.type === 'n8n-nodes-base.webhook' ? 'trigger' : n.type === 'n8n-nodes-base.if' ? 'ifElse' : n.type === 'n8n-nodes-base.switch' ? 'switchCase' : 'node';
  const type = ['ifElse','switchCase'].includes(factory) ? '' : 'type:' + JSON.stringify(n.type) + ',';
  sdkContent += `const ${names[n.name]} = ${factory}({${type}version:${n.typeVersion},config:${serialized}});\n`;
}
const withError = name => {
  const n = mainWorkflow.nodes.find(n => n.name === name);
  const err = mainWorkflow.connections[name]?.main?.[1]?.[0]?.node;
  return names[name] + (n.onError === 'continueErrorOutput' && err ? `.onError(${names[err]})` : '');
};
sdkContent += "\nexport default workflow('after-hours-enquiry-desk', 'After-hours enquiry desk')\n";
for (const n of mainWorkflow.nodes) {
  const branches = mainWorkflow.connections[n.name]?.main || [];
  const source = withError(n.name);
  if (n.type === 'n8n-nodes-base.if') sdkContent += `  .add(${source}.onTrue(${names[branches[0][0].node]}).onFalse(${names[branches[1][0].node]}))\n`;
  else if (n.type === 'n8n-nodes-base.switch') sdkContent += '  .add(' + source + branches.map((b,i) => `.onCase(${i}, ${names[b[0].node]})`).join('') + ')\n';
  else sdkContent += `  .add(${source})` + (branches[0]?.[0] ? `.to(${names[branches[0][0].node]})` : '') + '\n';
}
sdkContent += ';\n';
fs.writeFileSync(path.join(root, 'workflow.sdk.ts'), sdkContent);
console.log('Generated workflow.json, workflow.errors.json, and workflow.sdk.ts');
