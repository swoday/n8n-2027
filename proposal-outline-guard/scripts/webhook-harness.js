#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const transcriptsDir = path.join(rootDir, 'fixtures', 'transcripts');
const scoredIds = ['E01', 'E02', 'E03', 'E04', 'E05', 'E06'];

async function runWebhookHarness() {
  const harnessUrl = process.env.HARNESS_URL;
  const harnessSecret = process.env.HARNESS_SECRET;
  const headerName = process.env.HARNESS_HEADER_NAME || 'X-Webhook-Secret';

  if (!harnessUrl) {
    console.error('HARNESS_URL environment variable is required to run webhook-harness.js.');
    process.exit(1);
  }
  if (!harnessSecret) {
    console.error('HARNESS_SECRET environment variable is required to run webhook-harness.js.');
    process.exit(1);
  }

  const results = [];
  for (const id of scoredIds) {
    const transcript = JSON.parse(
      fs.readFileSync(path.join(transcriptsDir, `${id}.json`), 'utf8')
    );
    const t0 = Date.now();
    const res = await globalThis.fetch(harnessUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        [headerName]: harnessSecret
      },
      body: JSON.stringify(transcript)
    });
    const latencyMs = Date.now() - t0;
    const text = await res.text();
    let body = null;
    try {
      body = JSON.parse(text);
    } catch (_) {
      body = { rawText: text.slice(0, 300) };
    }
    results.push({
      id,
      httpStatus: res.status,
      latencyMs,
      response: body
    });
  }

  const outPath = path.join(rootDir, 'evidence', 'webhook-harness-results.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify({ timestamp: new Date().toISOString(), results }, null, 2) + '\n');
  console.log(`Completed ${results.length} authenticated webhook runs -> ${outPath}`);
}

if (require.main === module) {
  runWebhookHarness().catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}

module.exports = { runWebhookHarness };
