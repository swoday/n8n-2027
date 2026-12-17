# Setup notes

This is a constrained showcase. The export is inactive. No deployment or sending is part of setup.

## Local evaluation

Use Node.js with CommonJS support; there are no package dependencies.

~~~sh
node --test tests/
node tests/workflow.test.js
node scripts/build-workflow.js --check
node scripts/run-holdout.js --cases fixtures/dev-events.json --out /tmp/effort-alarm-dev.json
~~~

The sealed answer key is not part of the public folder, so the sealed evaluation cannot be rerun from it.

## Pause and judge controls

Only the exact string false opens EFFORT_ALARM_PAUSED. Missing or invalid values pause. EFFORT_ALARM_JUDGE_PAUSED separately stops judge dispatch. Never log or place key values in files.

## Inactive workflow import

Import workflow.json into an isolated evaluation instance only. Keep it inactive. The n8n copy is reference-only and untested: it was imported inactive and never executed. Do not bind Slack, email or judge credentials. The optional Jev request and the Slack and email stubs are disabled.

On the instance copy used for this demo, the data-table nodes are disabled stand-ins because the tables do not exist there, and two node groups that the n8n validator rejected were dropped. The SDK source workflow.sdk.ts is not directly importable as shipped.

## Operating boundaries

Only synthetic data belongs in this harness. The support lead reviews alerts. The score describes the customer's journey and must never be used to rate reps.

This is not a certification, pen test or legal opinion; flag for counsel, not legal advice.
