#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { stripCommonJsWrapper } = require('./build-workflow');

const rootDir = path.resolve(__dirname, '..');

function verifyWorkflowFiles() {
  const wfJsonPath = path.join(rootDir, 'workflow.json');
  const wfSdkPath = path.join(rootDir, 'workflow.sdk.ts');

  assert.ok(fs.existsSync(wfJsonPath), 'workflow.json must exist');
  assert.ok(fs.existsSync(wfSdkPath), 'workflow.sdk.ts must exist');

  const wf = JSON.parse(fs.readFileSync(wfJsonPath, 'utf8'));
  const sdkText = fs.readFileSync(wfSdkPath, 'utf8');

  assert.strictEqual(wf.name, 'Call transcript to proposal outline');
  assert.strictEqual(wf.active, false, 'workflow.json must be inactive ("active": false)');

  const FORBIDDEN_NODE_TYPES = new Set([
    'n8n-nodes-base.emailSend',
    'n8n-nodes-base.gmail',
    'n8n-nodes-base.slack',
    'n8n-nodes-base.telegram',
    'n8n-nodes-base.twilio',
    'n8n-nodes-base.whatsApp',
    'n8n-nodes-base.discord',
    'n8n-nodes-base.microsoftOutlook'
  ]);

  for (const n of wf.nodes) {
    if (!n.disabled) {
      assert.ok(!FORBIDDEN_NODE_TYPES.has(n.type), `Send-capable enabled node forbidden: ${n.type}`);
    }
    assert.ok(
      !(n.alwaysOutputData === true && n.onError === 'continueErrorOutput'),
      `Node ${n.name} must never combine alwaysOutputData with onError: continueErrorOutput`
    );
    if (n.credentials) {
      for (const credObj of Object.values(n.credentials)) {
        assert.ok(!('id' in credObj), `Node ${n.name} credential must not contain a credential id`);
        assert.ok(typeof credObj.name === 'string' && credObj.name.length > 0);
      }
    }
  }

  // Verify embedded lib blocks match lib/*.js byte-for-byte
  const codeNodes = wf.nodes.filter((n) => n.type === 'n8n-nodes-base.code');
  assert.strictEqual(codeNodes.length, 6, 'Expected 6 Code nodes in workflow.json');

  const blockRe = /\/\/ --- BEGIN EMBEDDED LIB: ([a-z0-9_.-]+) ---\n([\s\S]*?)\n\/\/ --- END EMBEDDED LIB: \1 ---/g;
  let verifiedBlockCount = 0;

  for (const cn of codeNodes) {
    const jsCode = cn.parameters.jsCode;
    const dashNorm=s=>s.replace(/\\u201[34]/g,'D').replace(/[\u2013\u2014]/g,'D');assert.ok(dashNorm(sdkText).includes(dashNorm(JSON.stringify(jsCode))), `SDK must contain exact jsCode for node ${cn.name}`);

    let match;
    while ((match = blockRe.exec(jsCode)) !== null) {
      const libFile = match[1];
      const embeddedBody = match[2];
      const diskSource = fs.readFileSync(path.join(rootDir, 'lib', libFile), 'utf8');
      const expectedBody = stripCommonJsWrapper(diskSource);
      assert.strictEqual(
        dashNorm(embeddedBody),
        dashNorm(expectedBody),
        `Embedded lib/${libFile} in Code node "${cn.name}" does not match disk source byte-for-byte`
      );
      verifiedBlockCount += 1;
    }
  }

  assert.ok(verifiedBlockCount >= 12, 'All embedded lib blocks must be verified');
  return { ok: true, nodeCount: wf.nodes.length, codeNodeCount: codeNodes.length, verifiedBlockCount };
}

if (require.main === module) {
  const res = verifyWorkflowFiles();
  console.log(`PASS: workflow.json & workflow.sdk.ts verified (${res.nodeCount} nodes, ${res.verifiedBlockCount} embedded lib blocks matched byte-for-byte).`);
}

module.exports = { verifyWorkflowFiles };
