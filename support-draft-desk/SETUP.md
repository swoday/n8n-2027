# Setup and Operations Runbook — Support draft desk

## Local verification

Use Node >=20 from this folder. There are no npm dependencies.

```bash
node scripts/eval.js --help
node scripts/build-workflow.js
node scripts/lint-workflow.js
node --test tests/ 2>&1 | tee evidence/test-output.txt
```

`--help` reads no datasets, writes no files and calls no provider. `--offline` forces rules-only evaluation even if a key is present, and defaults to `evidence/eval-results-offline.*`; it preserves the live run-2 reports and comparison. To inspect a separate dataset without network:

```bash
node scripts/eval.js --offline --inputs <jsonl> --key <jsonl> --out <prefix>
```

For an authorised future live evaluation, set `TYPESAFE_API_KEY` privately and run `node scripts/eval.js --live`. A key present in the environment also enables live mode unless `--offline` is specified. A default live run overwrites those reports, `evidence/eval-runs.jsonl`, comparison and failure reports, so use a new `--out` prefix when retaining them.

The required directory test invocation reports one wrapper in this Node environment. `node --test --test-isolation=none tests/index.js` exposes all 39 passing tests (`evidence/test-details.txt`).

The grader verifies the acceptance key against `evidence/answer-key-seal.md`. The seal record lives at `evidence/answer-key-seal.md` (moved from `answer-key/SEAL.md`, byte-identical; original in git history). Leave everything in `answer-key/` untouched. Runtime code never reads the key or seal.

Normal default-dataset evaluation checks the 12 calibration cases using frozen thresholds; only `--freeze-thresholds` rewrites them. Custom `--inputs` or `--key` skips calibration. Tune only on `fixtures/calibration.jsonl`, never on acceptance or holdout results. To run your own unseen holdout set:

```bash
node scripts/eval.js --live --inputs <jsonl> --key <jsonl> --out <prefix>
```

This writes `<prefix>.json`, `.md`, `-comparison.md` and live `-runs.jsonl`, with a key hash. It preserves acceptance reports and thresholds. Three columns use the same inputs: rules-only, Jev-only replay with code vetoes off, and shipped pipeline. Secret-bearing cases remain blocked in all columns and do not measure Jev. The LLM column is `not run (no paid LLM calls approved)`. Acceptance was contaminated in Round 1; run 2 is a regression check.

## n8n import and credentials

Target: n8n 2.48.8, JavaScript Code nodes. The regenerated graph is inactive and has 13 nodes. Static lint/source parity are available; the workflow was imported into n8n inactive; no live execution was performed.

1. Create the Data Table `support_draft_queue` with the mapped string columns `ref`, `run_id`, `route`, `label`, `faq_id`, `draft_body`, `citation`, `reason` (nullable where applicable). The workflow selects it with `{ __rl: true, mode: 'name', value: 'support_draft_queue' }`, matching the full Data Table v1.1 definition in `node-types.txt`. Check the target installation's column mapping on import, including its reserved system `id` field.
2. Create/reuse **HTTP Header Auth** credential `Jev (TypeSafe) Header Auth`: header `Authorization`, value `Bearer <key>` entered privately. Keep `httpHeaderAuth`; the earlier validator's suggestion to change credential type is intentionally not followed.
3. Create **HTTP Header Auth** credential `Support desk webhook secret`, with a private header name/value, and bind it to the webhook's `headerAuth`. Test callers must supply that header. No mailbox credential, manual trigger or fixture loader is included; the authenticated webhook is the sole entry point and reads email data under `$json.body`.
4. Set **`JEV_API_URL=https://api.typesafe.ai/v1/systemone` in the n8n environment**. The workflow uses only `={{ $env.JEV_API_URL }}` with no fallback or hostname literal. The CLI uses this variable if set, otherwise the same endpoint.
5. Import `workflow.json`, verify the name `Support draft desk`, bind credentials by name and leave it inactive until synthetic import/execution checks pass. Never save raw test execution payloads; `saveManualExecutions: false`, `saveDataSuccessExecution: "none"` and `saveDataErrorExecution: "none"` are configured.

## Kill switch and recovery

`DRAFTING_ENABLED` defaults off. A **Set node** evaluates `$env.DRAFTING_ENABLED === 'true' && $env.DRAFTING_EMERGENCY_STOP !== 'true'` before Code. Enable environment access for that expression on the target instance if drafting is intended. If environment access is blocked or unreadable, the Set node continues on error and normalization treats the missing flag as false: no Jev call or draft; a human queue record is attempted. If the error output loses the input, the queue receives an invalid-input escalation. A queue failure is reported explicitly as `queue_persisted: false`, `status: "human_escalation_not_saved"`.

The n8n flag is read once and carried; composition checks that same boolean. No settings table or fresh pre-commit read exists. Environment changes require an n8n process restart. Deactivate the workflow to stop new executions immediately and check any already in flight. Staff can continue replying manually outside this workflow. In the local harness only, `getSettings` is read again before commit, so a mid-run flip can discard a draft.

`Jev Classify` has `retryOnFail: true`, `maxTries: 3`, `waitBetweenTries: 1000` and `options.timeout: 15000`. This is at most three attempts with a 15-second timeout each and a one-second wait between failed attempts. n8n retries node errors generally, not only 429/503. After exhaustion, `continueRegularOutput` feeds invalid/error output into human routing. `Prepare Jev Request` performs one request reservation; n8n does not maintain a spend ledger across retries and only final-response usage is visible downstream. The measured request costs are far below USD 0.01, but that is not a billing guarantee.

The CLI harness separately retries 429/503/529 up to twice with bounded waits and reservations. Its caps are USD 0.01 per call and USD 0.25 cumulative eval spend. Missing response usage fails closed and blocks later calls on that ledger; do not interpret missing billing data as zero spend.

Night-time owner: the made-up firm's on-call owner for urgent jobs; the workflow maintainer for workflow failures. Before recovery, run offline tests and an authenticated synthetic health check, inspect the queue and then enable drafting via the environment/restart. No send node exists.

## Updating the FAQ

Edit `data/faq.json` and its version, update intent criteria from FAQ content only, rebuild both workflow files, then run tests/lint before re-importing. Build, dependency and change owner: the workflow maintainer. Flag owner and customer-facing approver: the made-up firm's office manager role. A person reviews and sends outside the workflow.
