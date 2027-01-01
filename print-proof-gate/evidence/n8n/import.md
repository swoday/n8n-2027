# n8n runs: print-proof-gate

## Post-fix run (after fix round 1) (1 Jan 2027): passed

One new inactive, unpublished copy was created directly through the n8n connector from the generated workflow.sdk.ts (71,368 characters): 13 nodes, no credentials. Left inactive and unpublished. The earlier pre-fix copy was not changed. Nothing was sent.

Regeneration with `node scripts/build-workflow.js --gate-enabled true` left workflow.json and workflow.sdk.ts byte-identical (the script requires the explicit flag). Cross-node check with --require-workflow: PASS, 0 reads.

Before the runs and after restoring the workflow, 12 of 12 Code nodes read back identical to workflow.json (sha256 abb2d1a665a7c83f912f8020a9b1d2e22206e3da5e720901a150b5b038e43518 (hash: identical private export and shipped public file)), sourceDigest c6fee4ac94e4 (hash: shipped public source digest). All 18 connections match edge-by-edge, including error outputs. The two stubs (Slack Stub, Print Queue Stub) remain disabled and disconnected.

10 manual runs with synthetic data, all reported success:

| Case | Final result | Final node |
|---|---|---|
| Clean fixture CLEAN | READY_FOR_PRINT_RELEASE_SIGNOFF, no reasons | Output |
| Second consecutive CLEAN | READY_FOR_PRINT_RELEASE_SIGNOFF, no reasons | Output |
| Risky fixture RISKY | HOLD_PROOF_REVIEW, DECISION_UNAPPROVED | Output |
| FORCED_FAILURE fixture (engine throws) | HOLD_PROOF_REVIEW, ENGINE_ERROR | Output |
| Real node throw in Entry | HOLD_PROOF_REVIEW, ENGINE_ERROR | Output |
| Kill switch: same CLEAN case, gate enabled | READY_FOR_PRINT_RELEASE_SIGNOFF, no reasons | Output |
| Kill switch: same CLEAN case, gate disabled | HOLD_PROOF_REVIEW, GATE_DISABLED | Output |
| Kill switch: same CLEAN case, gate value missing | HOLD_PROOF_REVIEW, GATE_DISABLED | Output |
| Kill switch: same CLEAN case, gate value malformed (string "true") | HOLD_PROOF_REVIEW, GATE_DISABLED | Output |
| Kill switch: disabled gate, caller payload claiming enabled | HOLD_PROOF_REVIEW, GATE_DISABLED, SUBMITTED_DECISION | Output |

FORCED_FAILURE went from Check Evidence through its error output to Failure Guard and then to Output, where it ended in a visible hold with no proposal. The Output states that nothing was released or printed.

Real node throw: on the instance copy only, Entry was temporarily replaced with code that always throws. The thrown item left Entry through its error output, went to Failure Guard, then to Output. The final Output holds with no proposal and contains no raw input records and no exception detail. Entry was then restored.

previousHash: the two consecutive CLEAN runs, with no change between them, both returned previousHash null. The second run's previousHash was null. Both returned receiptHash f699da19da4b00d20dbb298a987fe92ca5a72458fa152c6db1e26db30ea63eb4 (hash: historical recorded hash; not identified as a shipped file). The second receipt did not chain to the first: audit chaining did not persist across these manual runs.

Kill switch: enabled_ready true, disabled_hold true. The same CLEAN case was flipped through GATE_ENABLED in Synthetic Runtime, which sets the trusted runtime.gateEnabled value read by the workflow. For the missing case, runtime.gateEnabled was deleted. The payload test added enabled, gateEnabled, GATE_ENABLED and runtime.gateEnabled to the caller input; the disabled gate stayed held.

Recording these runs exited 0 and closed the fix round, including the simulated public copy check. Post-fix verification of the recorded run against the current workflow: PASS.

### Changes on the post-fix instance copy only
1. The workflow name was changed to "Check print proofs before release (post-fix r1)" (internal display prefix removed).
2. Temporary test edits were restored to the generated CLEAN, gate-enabled state.
3. The SDK file has no .settings call. Settings live in workflow.json and must be applied by importing workflow.json or by hand. The post-fix instance copy used executionOrder v1, but the execution-saving settings from workflow.json (saveDataSuccessExecution none, saveDataErrorExecution none, saveManualExecutions false) were not applied to it, so manual execution results could be read back as evidence. Apply those settings to any deployed copy.

The canvas grouping warning was left as is to preserve the source graph. The disconnected-node warnings refer to the two intentionally disabled stubs.

## Pre-fix run (1 Jan 2027, before review r1 and fix round): passed

Inactive, unpublished copy: 13 nodes, no credentials. Created through the n8n connector. Left inactive and not published.

Before the runs and after restoring the workflow, 12 of 12 Code nodes read back identical to workflow.json (sha256 102b69929c43f8867278338a21e1bff26e2f88339d089e27eb26c1d3d8bfeb6a (hash: earlier private recorded digest)), sourceDigest 936e3341cb93 (hash: earlier private recorded digest). All 18 connections match edge-by-edge, including error outputs. The two stubs (Slack Stub, Print Queue Stub) remain disabled and disconnected. Nothing was sent.

5 manual runs with synthetic data, all reported success:

| Case | Final result | Final node |
|---|---|---|
| Clean fixture CLEAN | READY_FOR_PRINT_RELEASE_SIGNOFF, no reasons | Output |
| Risky fixture RISKY | HOLD_PROOF_REVIEW, DECISION_UNAPPROVED | Output |
| FORCED_FAILURE fixture (engine throws) | HOLD_PROOF_REVIEW, ENGINE_ERROR | Output |
| Kill switch: same CLEAN case, gate enabled | READY_FOR_PRINT_RELEASE_SIGNOFF, no reasons | Output |
| Kill switch: same CLEAN case, gate disabled | HOLD_PROOF_REVIEW, GATE_DISABLED | Output |

READY: 1 of 3 main cases, the clean fixture. FORCED_FAILURE went from Check Evidence to Failure Guard and then to Output, where it ended in a visible hold with no proposal and states that nothing was released or printed.
Kill switch: enabled_ready true, disabled_hold true.

Fix round not spent. This import ran before review r1 and before the fix round. The post-fix re-import still runs after fix. Recorded runs were pre-fix.

## Changes on the instance copy only
1. The source workflow.sdk.ts is 449,417 characters, over the connector's 300,000 character limit. The instance copy was created from a shorter SDK encoding (67,932 characters) that defines the shared bundled code once and concatenates each node's remaining code. n8n stored the full code in every node, identical to the source.
2. The workflow name was changed to "Check print proofs before release" (internal display prefix removed).
3. The source SDK file has no .settings call, so no settings call was removed. The workflow settings live in workflow.json. The instance copy used executionOrder v1; the execution-saving settings from workflow.json (saveDataSuccessExecution none, saveDataErrorExecution none, saveManualExecutions false) were not applied to the instance copy. The instance copy retained manual execution results, which were read back. Apply those settings to any deployed copy.
4. For RISKY and FORCED_FAILURE only the CASE constant in Synthetic Runtime was changed.
5. For the disabled kill-switch run, the same CLEAN case used GATE_ENABLED in Synthetic Runtime, the only constant that scripts/build-workflow.js changes with --gate-enabled false. It sets the trusted runtime.gateEnabled value. The caller payload was not changed.
6. Afterwards Synthetic Runtime was restored to CLEAN and the gate to enabled, exactly as shipped.

The canvas grouping warning was left as is to preserve the source graph. The disconnected-node warnings refer to the two intentionally disabled stubs.

## Not tested here
Separate Node throw, pass-through and forged READY paths inside n8n. Missing and malformed gate values and attempts to enable the gate through the caller payload were not run in this phase.
