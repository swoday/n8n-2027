# Setup and Verification Guide

Setup instructions for `Call transcript to proposal outline`.

## 1. Prerequisites

- **Node.js**: `>= 20` (tested on Node.js `v24.22.1`, zero external npm dependencies).
- **n8n**: `2.48.8` (self-hosted instance with JavaScript Code nodes and Data Tables enabled).
- **Environment variables**:
  - `PROPOSAL_GENERATION_ENABLED`: Must be set to `"true"` to allow Jev calls. Any other value (or unset) immediately pauses generation and returns `"paused, human writes this one"` with zero model calls.
  - `JEV_API_URL`: Set the approved Jev `/v1/systemone` endpoint in the deployment environment. The workflow HTTP URL is `{{ $env.JEV_API_URL }}`; there are no hostname literals in either workflow file. Also required for live CLI eval.
  - `TYPESAFE_API_KEY`: Required only for live CLI evaluation (`scripts/eval.js --live`). Never commit, log, or print this key.

## 2. Local CLI Verification

Run all verification commands from this folder:

```bash
# 1. Verify rate card, synthetic transcripts and V01-V24 candidates (the sealed answer-key check needs the private key and is not possible in this copy)
node scripts/check-fixtures.js

# 2. Rebuild workflow.json and workflow.sdk.ts from lib/ source and verify byte-for-byte parity
node scripts/build-workflow.js
node scripts/check-workflow.js

# 3. Run automated tests (validator, offline E2E, kill switch, retries, security, workflow parity)
node --test tests/ 2>&1 | tee evidence/test-output.txt
# If process isolation only reports the directory wrapper, expose the full suite:
node --test --test-isolation=none tests/index.js 2>&1 | tee evidence/test-output.txt

# 4. Run offline full evaluation (deterministic classifier stub; no network)
node scripts/eval.js --offline

# 5. Optional: live E2E evaluation (requires TYPESAFE_API_KEY and JEV_API_URL)
node scripts/eval.js --live

# 6. Run the seven-pillar governance & reliability gate screen
# governance review script is internal and not included in this copy
```

## 3. n8n 2.48.8 Import and Configuration

1. **Import inactive workflow**:
   - Import `workflow.json` into n8n `2.48.8`.
   - Confirm the workflow name is `Call transcript to proposal outline` and its status remains **Inactive** (`"active": false`).
2. **Bind Header Auth credentials (by name)**:
   - `Support desk webhook secret`: HTTP Header Auth credential bound to the `Receive transcript` Webhook node.
   - `Jev (TypeSafe) Header Auth`: HTTP Header Auth credential (`Authorization: Bearer <TYPESAFE_API_KEY>`) bound to the `Classify requested items` HTTP Request node.
3. **Create audit Data Table**:
   - Create a Data Table named `proposal_outline_trace` with the 22 metadata columns defined in `lib/trace.js` (`runId`, `timestamp`, `transcriptId`, `inputHash`, `rateCardVersion`, `rulesVersion`, `thresholdsVersion`, `model`, `attempts`, `latencyMs`, `inputTokens`, `outputTokens`, `costUsd`, `costComplete`, `probabilitiesJson`, `scopeIdsJson`, `openQuestionIdsJson`, `validatorPass`, `violationCodesJson`, `route`, `humanPending`, `statusReason`).
   - Note: Recording a flag row in `proposal_outline_trace` creates an internal audit record; it does not send an external notification or page anyone.
4. **Disable payload retention**:
   - Confirm workflow settings retain `saveDataErrorExecution: "none"`, `saveDataSuccessExecution: "none"`, and `saveManualExecutions: false` so raw transcripts and headers are not persisted in execution history.

## 4. Webhook Test Harness (optional)

When testing against an imported n8n test webhook endpoint, you run:

```bash
HARNESS_URL="https://<private-test-webhook-url>" \
HARNESS_SECRET="<webhook-header-secret>" \
node scripts/webhook-harness.js
```

## 5. Emergency Kill Switch

To pause generation immediately:
- Set `PROPOSAL_GENERATION_ENABLED=false` (or unset it) in the runtime environment.
- Every incoming request immediately routes to `paused` and returns:
  ```json
  {
    "status": "paused",
    "route": "paused",
    "message": "paused, human writes this one",
    "outline": null,
    "violations": [],
    "humanPending": true
  }
  ```
- Offline validator tests (`node --test tests/validator.test.js`) remain runnable while generation is paused.

## 6. Offline evaluation and independent sets

`--offline` is the default. It stubs Jev with decisions from the deterministic extractor, without reading expected labels into the stub. Reports mark this explicitly, make zero network calls and leave provider tokens and cost null. This checks wiring and deterministic behavior, not Jev quality. `--live` uses real provider responses and appends metadata-only attempts to the existing spend ledger. Unknown ledger charges block further live calls. `--calibrate --live` evaluates the calibration split without changing frozen thresholds; the default thresholds were confirmed on K01-K04 rather than derived from statistics.

```bash
node scripts/eval.js --offline \
  --transcripts tests/my-synthetic-transcripts \
  --candidates tests/my-candidates \
  --key tests/my-labels.json \
  --synthetic-dir tests/my-synthetic-transcripts \
  --out evidence/custom-eval
node scripts/probe-round1.js
```

Use `--live` instead of `--offline` when a live network run is intended. `--transcripts` and `--candidates` default to `fixtures/transcripts` and `fixtures/candidates`; `--key` defaults to the current sealed keys. Custom key files may contain `{cases:[...]}` with validator cases (`candidateRef`, `transcriptRef`, expected `pass`, `violations`, `route`) and/or pipeline cases (`transcriptRef`, expected `scopeIds`, `openQuestionIds`, `route`). A bundle `{validator:{cases:[...]},e2e:{cases:[...]},calibration:{cases:[...]}}` also works. Files are named `<ref>.json`. `--out <prefix>` writes `<prefix>.json` and `<prefix>.md`. Default output also writes the validator/e2e report pairs.

`--synthetic-dir <dir>` is an explicit trusted evaluator override: every JSON transcript in that directory is admitted by its computed ID/hash for that process only. Other inputs still need an approved hash. The manifest file and runtime/n8n defaults are never changed. Do not expose this option through a webhook. Without it, unseen IDs fail the runtime manifest and route human. Tests exercise both behaviors using newly created local synthetic transcripts.

## 7. Workflow behavior and verification limits

n8n attempts Jev at most once (`retryOnFail:false`), after one budget reservation. A refused reservation throws to `Mark human review`; no HTTP call follows that error output. All HTTP failures, including 400/401 and transient errors, go through `Inspect response` to human; no workflow retry loop exists. The CLI pipeline permits at most two attempts only for transient HTTP/transport errors, with a fresh reservation and switch check per attempt. Auth, schema and wrong-model errors do not retry.

`Record trace` uses Data Table `resource:row`, `operation:insert`, and `{__rl:true,mode:'name',value:'proposal_outline_trace'}`. Bind `Jev (TypeSafe) Header Auth` as `httpHeaderAuth`. Successful inserted-row output is not the response source: `Return result` explicitly reads the paired item from `Mark human review` if executed, otherwise `Validate outline`. The trace error output returns human with a null outline. The simulation covers successful review, human, paused and trace-error paths with inserted-row-shaped output. No live n8n import/webhook check was performed during this offline fix.

Current sealed evaluation deliberately exits 1: V03/V04 violate the new closed question policy; E03 now asks about the declined gallery and routes human. Do not relabel the sealed key or treat the unit-test pass / governance & reliability screen as evidence that those original acceptance bars passed.
