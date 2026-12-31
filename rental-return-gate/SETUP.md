# Run the constrained return showcase

This is an inactive tested copy: this exact workflow.json (sha256 6fe5b45ebc11) passed 3 manual n8n runs (clean, risky, forced failure) on 2026-12-31; not production-ready, no credentials or sends.

Product PARKED. Synthetic data only. Every person and company is fictional. A person approves every READY and releases every item. READY is not a safety inspection or approval to rehire. No AI model is used at run time. No judge.


## Node checks actually run

Run from the folder root using Node 24.24.0. No package install is needed. All fenced Node commands below ran on 31 December 2026 in a temporary copy without `answer-key/`, retaining the shipped workflow and generator. The source tests were unchanged. An empty evidence directory was provided for temporary test outputs.

```sh
NODE_OPTIONS='--test-isolation=none --require ./tests/runner-compat.cjs' node --test tests/index.js
NODE_OPTIONS='--test-isolation=none --require ./tests/runner-compat.cjs' node --test tests/*.test.js
```

Full index: 1,618 tests, 1,617 pass, 0 fail, 1 skipped. Test glob: 1,616 tests, 1,615 pass, 0 fail, 1 skipped. The one skip is `sealed file verification`, because the private answer key is not shipped. Both commands exit 0.

The commands overlap; do not add their counts. The index adds two cross-node checks.

```sh
node scripts/eval.js --dev --gate-enabled true
node scripts/eval.js --dev --gate-enabled false
```

Enabled: 8 exact matches of 8 supplied development cases, 2 clean READY of 2 and 0 wrong READY of 8. Disabled: 0 READY of 8, 0 clean READY of 2 and 0 wrong READY of 8. Against the enabled labels, disabled matched 6 statuses of 8, 1 reason list of 8 and 1 exact outcome of 8 because KILL_SWITCH is added. These commands write aggregate reports in the temporary evidence folder. They need no private key. Sealed, blind and private probe commands were not rerun in documentation.

The same two development commands also ran without workflow artifacts, with the same counts. Their source fingerprint differs because absent workflow artifacts contribute explicit WITHHELD markers. They do not claim parity with the shipped workflow.

```sh
# requires shipped workflow
node scripts/build-workflow.js --gate-enabled true --check
```

This returned two matching exports, `active: false`, `check: true`. It checks existing artifacts without regenerating them. The source fingerprint matched the post-fix evidence. Hashes in the runtime notice describe the shipped workflow in this folder; no separate public export was regenerated in this phase.

## Node kill switch

The runner requires explicit `--gate-enabled true` or `--gate-enabled false`. Omission or malformed flags exit with a held control state. Its trusted context uses `enabled`; only boolean true permits READY. Direct engine callers must supply a trusted clock and config as well. Do not put enable controls in the payload. Payload fields cannot authorise processing. Disable the runner with `--gate-enabled false`; the development command above tested it. Recorded post-fix sealed and blind switch-off regressions on 31 December 2026 each returned 0 READY of 40.

## Inactive n8n import

These are instructions, not actions performed during documentation.

1. Import `workflow.json`. It carries `executionOrder: v1`, `saveDataSuccessExecution: none`, `saveDataErrorExecution: none` and `saveManualExecutions: false`.
2. If importing `workflow.sdk.ts` instead, apply those settings by hand. The SDK has no settings call. Inspect the resulting instance settings and retention. The recorded test instance retained execution results for evidence; it did not apply all these saving settings.
3. Keep the workflow inactive and manual trigger only. It uses Code nodes and needs no credentials. Keep Slack Stub, Rental App Stub and Audit Data Table Stub disabled and disconnected.
4. Inspect Synthetic Batch and Trusted Config before a manual synthetic run. The generated trusted switch is pinned in Synthetic Batch, Trusted Config and Output. A future switch change must rebuild all three together and repeat parity and runtime checks. Do not edit the submitted envelope to enable it.
5. Repeat clean, risky, forced failure, real node throw and enabled/disabled/missing/malformed switch controls on any changed copy. A person must inspect Output. Keep credentials and live feeds absent during these checks.

Recorded post-fix tests on 31 December 2026: clean READY_FOR_STOCK_RELEASE_SIGNOFF; risky HOLD_RETURN_REVIEW RETURN_STATUS; forced engine failure HOLD_RETURN_REVIEW ENGINE_ERROR at Output. A real Single Entry Gate throw used the error edge through Failure Hold and ended HOLD_RETURN_REVIEW ENGINE_ERROR at Output. Enabled produced READY; disabled, missing and malformed values produced HOLD with KILL_SWITCH. Missing also added OUTPUT_INVALID. Payload enable attempts held with KILL_SWITCH and UNKNOWN_KEY.

Two consecutive clean manual runs both started from the genesis hash. Receipts do not chain across manual n8n runs. Chaining is shown only offline with a shared store or with persistent storage. Hashes are unkeyed and detect accidental edits only.

Real n8n pass-through, forged READY, skipped Output, hang and abort paths remain untested. No n8n calls were made during documentation.

## Before any client trial

Resolve the open later-rental rule. Map a real rental export, another inspection and service source, an accessory register, a staff register, a durable audit store and the warehouse review channel. No live rental export was used; the schema is pinned from the plan. Booqable has no inspection, usage-hours or accessory-count fields needed here. Any non-blank notes, comments, service description or custom text holds, including described services and annotated returns. Measure the share of useful real records before a trial.

A person approves every READY and releases every item. Nothing is released, rebooked or charged and nobody is contacted. The client chooses retention and hosting region. Real customer or staff names and linkable identifiers need UK GDPR review. Flag for the client's counsel, never legal advice. This is not PUWER, LOLER or PAT advice, nor liability, damage-charge or consumer advice. The governance and reliability review is not a certification, pen test or legal opinion.

<!-- public-workflow-hashes:start -->
## Public copy checks

The offline seal test `sealed file verification` in `tests/integrity.test.js` is skipped only when the private answer key is absent. In a private-source copy containing that answer key, the same test runs. Skipping it does not prove seal integrity in the public copy.

| File or digest | SHA-256 |
|---|---|
| workflow.json private export and shipped public file (identical) | `6fe5b45ebc111a3bce9acf2ae339d92ce4f953bd0ac9f5078b30c6fd47418946` |
| workflow.sdk.ts private export and shipped public file (identical) | `282b0322ec0520e4ad562ad30702340b0ea69b8f11c7bd1720f9d0fa7b5487cd` |
| Private source digest (measured before public scrubbing) | `2ac27003e0acfa68c2f617d95e10d438c2874123efe68900047475377e0ceb30` |
| Public source digest (recomputed from the staged files) | `2ac27003e0acfa68c2f617d95e10d438c2874123efe68900047475377e0ceb30` |

Historical evaluation digests identify the files used in those runs; they are not rewritten to match a later public file.

<!-- public-workflow-hashes:end -->
