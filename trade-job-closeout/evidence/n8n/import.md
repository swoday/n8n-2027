# n8n runs: trade-job-closeout

## Post-fix final rerun (30 Dec 2026, phase runner, after fix round 1): FAILED (fails closed)
New inactive, unpublished copy from the post-fix workflow.sdk.ts (the importer accepted it; no .settings call). 10 nodes, no credentials, sends disabled. All 9 Code nodes and every connection match workflow.json (sha256 16e126861a49249007c5b6c0cf93ad781fc598f396c99ff0b9493a843830f884 (hash: earlier private n8n-tested export, not the shipped file)), sourceDigest 7e0f3be89786 (hash: earlier private recorded digest).

| Case | Final result | Final node |
|---|---|---|
| CLEAN | HOLD_CLOSEOUT_REVIEW, KILL_SWITCH + OUTPUT_INVALID | Output |
| RISKY | HOLD_CLOSEOUT_REVIEW, KILL_SWITCH + OUTPUT_INVALID + TASK_STATUS | Output |
| FORCED_FAILURE (engine throws) | HOLD_CLOSEOUT_REVIEW, ENGINE_ERROR + KILL_SWITCH + OUTPUT_INVALID | Output |
| Extra: CLEAN with GATE_ENABLED=false | HOLD_CLOSEOUT_REVIEW, KILL_SWITCH + OUTPUT_INVALID | Output |

Result: failed. The clean case did not reach READY inside n8n. Nothing reached READY (0 unsafe), and the forced failure ended in a visible hold at Output, but the workflow is not usable in n8n as shipped. Offline tests of the exported Code nodes pass, so this is an n8n-runtime difference.
Likely cause (runner's guess, not verified): the fix-round kill-switch and input-digest checks read the trigger record with `$("Synthetic Batch").first().json` inside a try/catch. In real n8n that read appears not to yield a value the checks accept, so gateEnabled counts as missing (KILL_SWITCH) and the input digest as unmatched (OUTPUT_INVALID). The offline harness stubs `$`, which hid it. The one fix round is already spent, so this stays a known limit: the public copy withholds the importable workflow, its generator and the canvas image, and says plainly that it failed its manual n8n test.

## Pre-fix run (30 Dec 2026, before review and fix round): passed
Earlier inactive copy of the pre-fix workflow (sha256 9e50d96e...): CLEAN READY_FOR_HANDOVER_SIGNOFF, RISKY HOLD_CLOSEOUT_REVIEW TASK_STATUS, FORCED_FAILURE HOLD_CLOSEOUT_REVIEW ENGINE_ERROR, all at Output. Superseded by the fix; the full earlier record is kept privately.
