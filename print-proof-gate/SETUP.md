# Run the synthetic checks

This is an inactive tested copy: this exact workflow.json (sha256 abb2d1a665a7) passed 3 manual n8n runs (clean, risky, forced failure) on 2027-01-01; not production-ready, no credentials or sends.

Constrained showcase, parked, no offer. All data is synthetic. Every example person and business is fictional. No AI model is used at run time. No judge. A person decides and releases every job.

The post-fix inactive n8n copy passed its manual tests on 1 January 2027. The shipped `workflow.json`, `workflow.sdk.ts` and `scripts/build-workflow.js` remain unchanged. No import or live call was made during documentation. The recorded SDK-imported copy retained manual execution results for evidence. The JSON export carries the execution-saving settings described below.

## Node checks run without the private key

Use a disposable copy containing the shipped source, configuration, schemas, fixtures, tests and workflow files. Leave out `answer-key/`. Run from that copy's root. Node 24.24.0 was used on 1 January 2027. No package installation is needed.

All of these unfiltered commands exited with 0 in the public copy on 1 January 2027. Full index: 55 tests, 54 pass, 0 fail, 1 skipped. Test glob: 53 tests, 52 pass, 0 fail, 1 skipped. In each suite, `sealed file verification` was skipped because the private `seal.json` from the answer key was absent. In the private build earlier that day, the entry suite passed 55 of 55 tests. In the private build, with seals available, the glob suite passed 53 of 53. No seal test was changed.

```sh
node --version
node --test tests/
NODE_OPTIONS='--test-isolation=none' node --test tests/index.js
NODE_OPTIONS='--test-isolation=none' node --test tests/*.test.js
```

The first two commands below optionally filter out `sealed file verification`, which the public copy already skips. The remaining commands run the development and workflow checks. Filtering removes that named test before counting and changes the reported totals; the recorded public results above are from the unfiltered commands. Neither run establishes seal integrity in a copy without the key. `tests/runner-compat.cjs` is not shipped or needed here. The entry file exposes individual counts without process isolation; importing a directory with isolation disabled is not the supported route on this Node version.

```sh
NODE_OPTIONS='--test-isolation=none' node --test --test-skip-pattern='^sealed file verification$' tests/index.js
NODE_OPTIONS='--test-isolation=none' node --test --test-skip-pattern='^sealed file verification$' tests/*.test.js
node scripts/eval.js --dev --gate-enabled true
node scripts/eval.js --dev --gate-enabled false --out evidence/docs-off.json
# requires shipped workflow
node scripts/build-workflow.js --gate-enabled true --check
```

These commands all returned exit 0 in the disposable copy on 1 January 2027. Enabled dev matched 7 of 7 exact decisions and reasons, with 3 clean READY of 3, 0 wrong READY of 7 and 0 invalid outputs of 7. With the switch off, dev returned 0 READY of 7 and 0 invalid outputs of 7. Its labels expect enabled decisions, so four of the seven statuses matched and none of the seven exact reason lists matched. That mismatch is expected when the switch is off. The workflow check found both exports equal to source and inactive. Evaluation files were written only in the disposable copy.

An additional disposable withheld copy omitted both workflow exports and their generator, as well as the key. In the withheld copy, the full index ran 55 tests: 38 pass, 0 fail, 17 skipped. In the withheld copy, the test glob ran 53 tests: 36 pass, 0 fail, 17 skipped. Both used the unfiltered commands. Sixteen tests need the missing workflow files or generator, and one checks the private seals. The workflow tests cover Code-node parity, pass-through, failures and switches, export regeneration and size, graph shape, stubs, trusted configuration, cards and shared-store receipts. See the documentation report. The shipped copy includes these artifacts.

## Node kill switch

The runner requires an explicit `--gate-enabled true|false`. False overrides the fixture flag and adds `GATE_DISABLED`. True preserves the fixture's trusted permission rather than turning a missing or malformed value into permission. Trusted config and channel permissions must also be exactly true. Submitted payload flags cannot grant permission. Use false to hold the entire supplied set. A person corrects evidence and starts any new run.

## Import and run manually

These are reader instructions. Keep synthetic data and keep the workflow inactive. No credentials are required. Manual Trigger is the only trigger; every other node is Code. Slack Stub and Print Queue Stub are disabled and disconnected.

1. Import `workflow.json`. It includes `executionOrder: v1`, `saveDataSuccessExecution: none`, `saveDataErrorExecution: none` and `saveManualExecutions: false`. Inspect these in Workflow Settings after import.
2. If importing `workflow.sdk.ts` instead, apply those four settings by hand. The SDK has no settings call. Importing the JSON is the direct route for carrying them.
3. In a disposable inactive import, inspect Synthetic Runtime. `CASE="CLEAN"` and `GATE_ENABLED=true` should produce `READY_FOR_PRINT_RELEASE_SIGNOFF` at Output, with no reasons. A person still decides whether to release.
4. Change only `CASE` to `RISKY`. Expect `HOLD_PROOF_REVIEW` with `DECISION_UNAPPROVED` at Output.
5. Change `CASE` to `FORCED_FAILURE`. Expect `HOLD_PROOF_REVIEW` with `ENGINE_ERROR` at Output through Failure Guard. Restore `CLEAN` afterwards. A missing terminal card requires investigation.
6. For the same clean case set the trusted `GATE_ENABLED` in Synthetic Runtime to false. Expect `HOLD_PROOF_REVIEW` with `GATE_DISABLED`. Missing and malformed values also hold. A payload value cannot enable it. Restore the synthetic default after testing; keep the workflow inactive.

The post-fix recorded inactive copy on 1 January 2027 returned the expected results for all 10 manual runs: two consecutive clean, risky, forced engine failure, a real Entry throw, enabled, disabled, missing, malformed and disabled with caller-enablement claims. The Entry throw routed through Failure Guard to Output with `ENGINE_ERROR`. This does not establish hang, abort or real-instance forged pass-through behaviour. Those remain client-reuse holds.

Two consecutive clean runs both returned `previousHash: null`. Each manual run has a standalone receipt. Receipt chaining is demonstrated offline by sharing a store; persistent audit storage is needed for real cross-run history. Hashes are unkeyed and detect accidental edits only.

## Before a real trial

A real adapter must pass the original JSON text to Entry, not a parsed object. Duplicate keys and fractional numbers are detected only in raw JSON text; an upstream parser can collapse them and allow READY. The shipped workflow uses fixed synthetic objects.

Evaluation gate P5 is CONSTRAINED, not PASS. Fresh and graded runs are now recorded with 0 wrong READY results, but the product is deterministic and offline, with no live AI judge.

Connect a file-store export with checksums and revision identifiers, an authenticated approvals source, the order system, the customer and staff register, a persistent audit store and the person's release channel. No live print shop export was used; the schema is pinned from the plan. PDF approved-revision availability on a small shop's plan is unconfirmed. Establish genuine authority, complete later-event history, a trusted clock, input limits, access controls, final-output supervision and a named operator.

Any non-blank approval comment, file description, note or custom text holds. Annotated approvals hold. File names are ignored and unscreened. The frequency of real blank-text approvals is unknown. A person approves every READY and releases every job. This workflow never prints, sends to a press or RIP, releases, charges or contacts anyone.

This is not customer approval and not a preflight pass: bleed, colour, resolution and fonts were not checked. This is not contract, reprint or copyright advice. Client chooses retention and hosting region. Real customer or staff names require UK GDPR review. Flag these questions for the client's counsel. Never legal advice. The governance and reliability review is not a certification, pen test or legal opinion.

<!-- public-test-counts:start -->
Public copy test results: Full index: 55 tests, 54 pass, 0 fail, 1 skipped. Test glob: 53 tests, 52 pass, 0 fail, 1 skipped.
Skipped test details: sealed file verification. Reason: private answer key is absent from this public folder
<!-- public-test-counts:end -->

<!-- public-workflow-hashes:start -->
## Public copy checks

The offline seal test `sealed file verification` in `tests/integrity.test.js` is skipped only when the private answer key is absent. In a private-source copy containing that answer key, the same test runs. Skipping it does not prove seal integrity in the public copy.

| File or digest | SHA-256 |
|---|---|
| workflow.json private export and shipped public file (identical) | `abb2d1a665a7c83f912f8020a9b1d2e22206e3da5e720901a150b5b038e43518` |
| workflow.sdk.ts private export and shipped public file (identical) | `2c5d584ceaa5889965de3fcddcd681b3dfee409b1f535f511787a01fe7cc9bba` |
| Private source digest (measured before public scrubbing) | `c6fee4ac94e41aad148bfca0e8c25f024f0ea19e714afaa7c419807e6096f565` |
| Public source digest (recomputed from the staged files) | `c6fee4ac94e41aad148bfca0e8c25f024f0ea19e714afaa7c419807e6096f565` |

Historical evaluation digests identify the files used in those runs; they are not rewritten to match a later public file.

<!-- public-workflow-hashes:end -->
