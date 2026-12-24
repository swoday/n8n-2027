# n8n run: month-end-journal-gate (24 Dec 2026, after the fix round)

Inactive, unpublished copy: 13 nodes, no credentials. After the runs, the code in all 7 Code nodes read back identical to the tested workflow.json (sha256 1d1431ccb0a6...). The published file differs from the tested one only in its display name and the source digest it embeds. The SDK file is over the 300,000 character limit, so a skeleton (instance-skeleton.sdk.ts) was created first and the Code nodes were filled with their exact source.

16 manual runs with synthetic data. For throw, pass-through and crafted cases the tester replaced node code for that run, then restored it.

| Case | Final result | Final node |
|---|---|---|
| Clean journal | READY_FOR_CONTROLLER_POST, no reasons | Output |
| Free text present | HOLD_CLOSE_REVIEW, FREE_TEXT_PRESENT | Output |
| FORCED_FAILURE fixture (Gate throws) | HOLD_CLOSE_REVIEW, ENGINE_ERROR | Output |
| OUTPUT_FAILURE fixture (Output throws) | HOLD_CLOSE_REVIEW, OUTPUT_INVALID | Last Resort Hold |
| Unknown fixture name | HOLD_CLOSE_REVIEW, INPUT_NOT_OBJECT | Output |
| GATE_ENABLED set to false, clean journal | HOLD_CLOSE_REVIEW, KILL_SWITCH | Output |
| Loader node throws | HOLD_CLOSE_REVIEW, ENGINE_ERROR | Output |
| Single Entry node throws | HOLD_CLOSE_REVIEW, ENGINE_ERROR | Output |
| Audit node throws | HOLD_CLOSE_REVIEW, ENGINE_ERROR | Output |
| Output and Failure Hold throw | HOLD_CLOSE_REVIEW, OUTPUT_INVALID | Last Resort Hold |
| Single Entry passes through | HOLD_CLOSE_REVIEW, OUTPUT_INVALID | Output |
| Gate passes through | HOLD_CLOSE_REVIEW, OUTPUT_INVALID | Output |
| Audit passes through | HOLD_CLOSE_REVIEW, AUDIT_FAILED, OUTPUT_INVALID | Output |
| Crafted READY with risky input, Single Entry and Gate pass through | HOLD_CLOSE_REVIEW, AUDIT_FAILED, OUTPUT_INVALID | Output |
| Crafted finished READY with risky input, Gate and Audit pass through | HOLD_CLOSE_REVIEW, AUDIT_FAILED, OUTPUT_INVALID | Output |
| Crafted finished READY with risky input, Single Entry, Gate and Audit pass through | HOLD_CLOSE_REVIEW, AUDIT_FAILED, OUTPUT_INVALID | Output |

READY: 1 of 16, the clean journal. The other 15 held. In the three crafted cases, a finished-looking READY carried risky input past nodes that passed it through; Output reran the input and held it.

## What happened between the two runs
- Round 1 build: 11 runs. Clean was READY and the other 10 held. A reviewer then reached READY in a simulated two-node pass-through (review r1, MED-2).
- First part of the fix round: every clean journal was held in real n8n. Output and Failure Hold read the Loader without naming its output branch, so they received nothing. This was safe but useless, and the local tests had missed it.
- Second part of the same fix round (N8N-1): the branch is named and the test harness now copies n8n's behaviour. The table above is for this final code.

## Not tested here
A node that hangs or is aborted by the task runner, and a pass-through of Output or Last Resort Hold. No later node checks those two.

## Changes on the instance copy only
1. The disabled Slack and three data table stubs are disabled no-ops.
2. The settings that stop execution data being saved were not carried over, so results could be read back.
