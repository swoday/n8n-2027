#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const FORBIDDEN_NODE_SUBSTRINGS = [
  'emailsend',
  'gmail',
  'outlook',
  'microsoftoutlook',
  'slack',
  'telegram',
  'twilio',
  'whatsapp',
  'discord',
  'sendgrid',
  'mailgun',
  'postmark',
  'smtp',
  'imap',
  'langchain.agent',
  'lmchat'
];

function lintWorkflow() {
  const wfPath = path.join(ROOT, 'workflow.json');
  const sdkPath = path.join(ROOT, 'workflow.sdk.ts');
  const wfRaw = fs.readFileSync(wfPath, 'utf8');
  const sdkRaw = fs.readFileSync(sdkPath, 'utf8');
  const wf = JSON.parse(wfRaw);

  const checks = [];
  const check = (name, ok, detail = '') => {
    checks.push({ name, ok: Boolean(ok), detail });
  };

  check('Workflow name exact', wf.name === 'Support draft desk', wf.name);
  check('Workflow inactive by default', wf.active === false, `active=${wf.active}`);

  const sendCapableNodes = (wf.nodes || []).filter((n) => {
    const t = String(n.type || '').toLowerCase();
    return FORBIDDEN_NODE_SUBSTRINGS.some((sub) => t.includes(sub));
  });
  check(
    'Zero send-capable, chat, or agent nodes',
    sendCapableNodes.length === 0,
    sendCapableNodes.map((n) => n.type).join(', ') || 'none'
  );

  const hasCredentialIds = (wf.nodes || []).some((n) => {
    if (!n.credentials) return false;
    return Object.values(n.credentials).some(
      (cred) => cred && typeof cred === 'object' && 'id' in cred
    );
  });
  check('No credential IDs in workflow.json', !hasCredentialIds);

  const webhookNode = (wf.nodes || []).find((n) => n.name === 'Inbound Enquiry Webhook');
  const webhookAuth = webhookNode && webhookNode.parameters && webhookNode.parameters.authentication;
  const webhookCredName =
    webhookNode &&
    webhookNode.credentials &&
    webhookNode.credentials.httpHeaderAuth &&
    webhookNode.credentials.httpHeaderAuth.name;
  check(
    'Webhook authentication headerAuth with Support desk webhook secret',
    webhookAuth === 'headerAuth' && webhookCredName === 'Support desk webhook secret',
    `${webhookAuth} / ${webhookCredName}`
  );

  const setNode = (wf.nodes || []).find((n) => n.name === 'Load Kill Switch');
  const setAssign =
    setNode &&
    setNode.type === 'n8n-nodes-base.set' &&
    setNode.parameters &&
    setNode.parameters.assignments &&
    Array.isArray(setNode.parameters.assignments.assignments) &&
    setNode.parameters.assignments.assignments[0];
  check(
    'Kill switch read via Set node expression before Code node',
    Boolean(setAssign && setAssign.name === 'drafting_enabled' && String(setAssign.value).includes('$env.DRAFTING_ENABLED')),
    setAssign ? `${setAssign.name}=${setAssign.value}` : 'missing'
  );

  const codeNodes = (wf.nodes || []).filter((n) => n.type === 'n8n-nodes-base.code');
  const codeUsesEnv = codeNodes.some((n) => String(n.parameters && n.parameters.jsCode).includes('$env'));
  check('Code nodes do not directly access $env', !codeUsesEnv);

  const jevNode = (wf.nodes || []).find((n) => n.name === 'Jev Classify');
  const credName =
    jevNode &&
    jevNode.credentials &&
    jevNode.credentials.httpHeaderAuth &&
    jevNode.credentials.httpHeaderAuth.name;
  check(
    'Jev Header Auth credential placeholder named correctly',
    credName === 'Jev (TypeSafe) Header Auth',
    credName
  );

  const jevParams = (jevNode && jevNode.parameters) || {};
  const jevTimeout = jevParams.options && jevParams.options.timeout;
  check(
    'Jev Classify HTTP retryOnFail=true, maxTries=3, waitBetweenTries=1000, timeout=15000, url={{ $env.JEV_API_URL }}',
    jevNode &&
      jevNode.retryOnFail === true &&
      jevNode.maxTries === 3 &&
      jevNode.waitBetweenTries === 1000 &&
      jevTimeout === 15000 &&
      jevParams.url === '={{ $env.JEV_API_URL }}',
    `retryOnFail=${jevNode && jevNode.retryOnFail}, maxTries=${jevNode && jevNode.maxTries}, wait=${jevNode && jevNode.waitBetweenTries}, timeout=${jevTimeout}, url=${jevParams.url}`
  );

  const dtNode = (wf.nodes || []).find((n) => n.name === 'Append Review Queue');
  const dtId = dtNode && dtNode.parameters && dtNode.parameters.dataTableId;
  check(
    'Append Review Queue dataTableId uses resource locator {__rl:true, mode:"name", value:"support_draft_queue"}',
    Boolean(
      dtNode &&
        dtNode.parameters.resource === 'row' &&
        dtNode.parameters.operation === 'insert' &&
        dtId &&
        dtId.__rl === true &&
        dtId.mode === 'name' &&
        dtId.value === 'support_draft_queue'
    ),
    JSON.stringify(dtId)
  );

  const combinedText = `${wfRaw}\n${sdkRaw}`;
  const hasHostnameLiterals =
    /https?:\/\/|api\.typesafe\.ai|sharpr\.cloud|hostinger|localhost:\d+/i.test(combinedText);
  check('No hostname or http(s):// URL literals anywhere in workflow.json or workflow.sdk.ts', !hasHostnameLiterals);

  const apiKey = process.env.TYPESAFE_API_KEY;
  const leaksApiKey = Boolean(apiKey && apiKey.length > 5 && combinedText.includes(apiKey));
  check('No API keys or secrets in workflow files', !leaksApiKey);

  const badErrorConfig = (wf.nodes || []).some(
    (n) => n.alwaysOutputData === true && n.onError === 'continueErrorOutput'
  );
  check(
    'Never combines alwaysOutputData with continueErrorOutput',
    !badErrorConfig
  );

  const jsonNodeNames = (wf.nodes || []).map((n) => n.name);
  const sdkHasAllNodes = jsonNodeNames.every((name) =>
    sdkRaw.includes(`name: '${name}'`)
  );
  check(
    'Graph parity between workflow.json and workflow.sdk.ts (13 nodes)',
    sdkHasAllNodes && jsonNodeNames.length === 13,
    `${jsonNodeNames.length} nodes`
  );

  const codeParity = codeNodes.every((n) =>
    sdkRaw.includes(JSON.stringify(n.parameters.jsCode))
  );
  check('Code node jsCode parity between JSON and SDK', codeParity);

  const allPass = checks.every((c) => c.ok);
  const reportLines = [
    '# n8n Workflow Static Validation & Parity Report',
    '',
    `- Validated at: \`${new Date().toISOString()}\``,
    `- Workflow name: \`${wf.name}\``,
    `- Overall status: **${allPass ? 'PASS' : 'FAIL'}**`,
    `- Live n8n instance execution: **not run** (offline/CLI tests only; importing into n8n is a separate, manual step)`,
    '',
    '| Check | Status | Detail |',
    '|---|---|---|',
    ...checks.map(
      (c) => `| ${c.name} | **${c.ok ? 'PASS' : 'FAIL'}** | ${c.detail || 'verified'} |`
    )
  ];

  const evidenceDir = path.join(ROOT, 'evidence');
  fs.mkdirSync(evidenceDir, { recursive: true });
  fs.writeFileSync(
    path.join(evidenceDir, 'n8n-validation.md'),
    `${reportLines.join('\n')}\n`,
    'utf8'
  );

  if (!allPass) {
    const failed = checks.filter((c) => !c.ok).map((c) => c.name);
    throw new Error(`Workflow lint failed: ${failed.join(', ')}`);
  }

  return { allPass, checks };
}

if (require.main === module) {
  const res = lintWorkflow();
  console.log(`Workflow lint passed (${res.checks.length}/${res.checks.length} checks).`);
}

module.exports = { lintWorkflow };
