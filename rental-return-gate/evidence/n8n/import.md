# n8n runs: rental-return-gate

## Post-fix run (after fix round 1) (31 Dec 2026): passed

One new inactive, unpublished copy was created through the n8n connector from the generated workflow.sdk.ts (62,620 characters): 11 nodes, no credentials. Left inactive and unpublished. The earlier pre-fix copy was not changed. Nothing was sent.

Regeneration with `node scripts/build-workflow.js --gate-enabled true` left workflow.json and workflow.sdk.ts byte-identical (the script requires the explicit flag). Cross-node check with --require-workflow: PASS, 0 reads.

Before the runs and after restoring the workflow, 10 of 10 Code nodes read back identical to workflow.json (sha256 6fe5b45ebc111a3bce9acf2ae339d92ce4f953bd0ac9f5078b30c6fd47418946 (hash: identical private export and shipped public file)), sourceDigest 2ac27003e0ac (hash: shipped public source digest). All 12 connections match edge-by-edge, including error outputs. The three stubs remain disabled and disconnected.

10 manual runs with synthetic data:

| Case | Final result | Final node |
|---|---|---|
| Clean fixture CLEAN | READY_FOR_STOCK_RELEASE_SIGNOFF, no reasons | Output |
| Second consecutive CLEAN | READY_FOR_STOCK_RELEASE_SIGNOFF, no reasons | Output |
| Risky fixture RISKY | HOLD_RETURN_REVIEW, RETURN_STATUS | Output |
| FORCED_FAILURE fixture (engine throws) | HOLD_RETURN_REVIEW, ENGINE_ERROR | Output |
| Real node throw in Single Entry Gate | HOLD_RETURN_REVIEW, ENGINE_ERROR | Output |
| Kill switch: same CLEAN case, gate enabled | READY_FOR_STOCK_RELEASE_SIGNOFF, no reasons | Output |
| Kill switch: same CLEAN case, gate disabled | HOLD_RETURN_REVIEW, KILL_SWITCH | Output |
| Kill switch: same CLEAN case, gate value missing | HOLD_RETURN_REVIEW, KILL_SWITCH, OUTPUT_INVALID | Output |
| Kill switch: same CLEAN case, gate value malformed (string "true") | HOLD_RETURN_REVIEW, KILL_SWITCH | Output |
| Kill switch: disabled gate, caller payload claiming enabled | HOLD_RETURN_REVIEW, KILL_SWITCH, UNKNOWN_KEY | Output |

All 10 executions reported success. FORCED_FAILURE final output states that nothing was released (proposal: none).

Real node throw: on the instance copy only, Single Entry Gate was temporarily replaced with code that always throws. The thrown item left Single Entry Gate through its error output, went to Failure Hold, then to Output. The final Output holds with no proposal and contains no raw input records and no exception detail. Single Entry Gate was then restored.

previousHash: the two consecutive CLEAN runs, with no change between them, both returned previousHash 0000000000000000000000000000000000000000000000000000000000000000 (hash: historical recorded hash; not identified as a shipped file). Both returned recordHash 2a04f68d634cd52301cdc5e8fb0ad10830f082dc0f1228732ab29f2059214877 (hash: historical recorded hash; not identified as a shipped file). The second receipt did not chain to the first: audit chaining did not persist across these manual runs. Each inactive manual run produced a single-run receipt.

Kill switch: enabled_ready true, disabled_hold true. The same CLEAN case was flipped through the generated constants that scripts/build-workflow.js sets from --gate-enabled: GATE_ENABLED in Synthetic Batch, the trusted enabled value in Trusted Config, and the pinned trusted enabled value in Output. The missing case added OUTPUT_INVALID alongside KILL_SWITCH because Output requires an enabled context field. The payload test added enabled, gateEnabled, GATE_ENABLED and context.enabled to the caller input; the disabled gate stayed held.

### Changes on the post-fix instance copy only
1. The workflow name was changed to "Check returned rental tools before stock release (post-fix r1)".
2. Temporary test edits were restored to the generated CLEAN, gate-enabled state.
3. The SDK file has no .settings call. Settings live in workflow.json and must be applied by importing workflow.json or by hand. The post-fix instance copy used executionOrder v1, but the execution-saving settings from workflow.json (saveDataSuccessExecution none, saveDataErrorExecution none, saveManualExecutions false) were not applied to it, so manual execution results could be read back as evidence. Apply those settings to any deployed copy.

The canvas grouping warning was left as is to preserve the source graph. The disconnected-node warnings refer to the three intentionally disabled stubs.

## Pre-fix run (31 Dec 2026, before review r1 and fix round): passed

Inactive, unpublished copy: 11 nodes, no credentials. Created through the n8n connector. Left inactive and not published.

Before the runs and after restoring the workflow, 10 of 10 Code nodes read back identical to workflow.json (sha256 bfb9af3914cc9e8e590c6149d39402b421059584d4817a3fc5f4f93a6a0978a0 (hash: earlier private recorded digest)), sourceDigest 4dd848f64298 (hash: earlier private recorded digest). All 12 connections match edge-by-edge, including error outputs. The three stubs (Slack Stub, Rental App Stub, Audit Data Table Stub) remain disabled and disconnected. Nothing was sent.

5 manual runs with synthetic data, all reported success:

| Case | Final result | Final node |
|---|---|---|
| Clean fixture CLEAN | READY_FOR_STOCK_RELEASE_SIGNOFF, no reasons | Output |
| Risky fixture RISKY | HOLD_RETURN_REVIEW, RETURN_STATUS | Output |
| FORCED_FAILURE fixture (engine throws) | HOLD_RETURN_REVIEW, ENGINE_ERROR | Output |
| Kill switch: same CLEAN case, gate enabled | READY_FOR_STOCK_RELEASE_SIGNOFF, no reasons | Output |
| Kill switch: same CLEAN case, gate disabled | HOLD_RETURN_REVIEW, KILL_SWITCH | Output |

READY: 1 of 3 main cases, the clean fixture. The forced failure ended in a visible hold at Output and states that nothing was released.
Kill switch: enabled_ready true, disabled_hold true.

Fix round not spent. This import ran before review r1 and before the fix round. The post-fix re-import still runs after fix. Recorded runs were pre-fix.

## Changes on the instance copy only
1. The source workflow.sdk.ts is 312,112 characters, over the connector's 300,000 character limit. The instance copy was created from a shorter SDK encoding that defines the shared bundled code once and concatenates each node's remaining code. n8n stored the full code in every node, identical to the source.
2. The workflow name was changed to "Check returned rental tools before stock release".
3. Correction: the SDK file has no .settings call. Settings live in workflow.json and must be applied by importing workflow.json or by hand. The pre-fix instance copy did not apply the execution-saving settings from workflow.json. The instance copy retained manual execution results, which were read back.
4. For RISKY and FORCED_FAILURE only the CASE constant in Synthetic Batch was changed.
5. For the disabled kill-switch run, the same CLEAN case used the two constants that scripts/build-workflow.js sets from --gate-enabled: GATE_ENABLED in Synthetic Batch and the trusted enabled value in Trusted Config. The caller payload was not changed.
6. Afterwards Synthetic Batch was restored to CLEAN and the gate to enabled, exactly as shipped.

The canvas grouping warning was left as is to preserve the source graph. The disconnected-node warnings refer to the three intentionally disabled stubs.

## Not tested here
Node throw, pass-through and forged READY paths inside n8n. Missing and malformed gate values and attempts to enable the gate through the caller payload were not rerun in this phase.
