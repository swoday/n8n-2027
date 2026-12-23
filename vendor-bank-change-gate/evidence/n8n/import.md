# n8n run: vendor-bank-change-gate (23 Dec 2026, after the fix round)

The inactive, unpublished copy was updated to the fixed workflow: 11 nodes, no credentials. The code in all 7 Code nodes and every connection read back identical to workflow.json. The published file differs from the tested one only in its display name and the source digest it embeds. This replaces the round 1 run.

11 manual runs with synthetic data. For the throw and pass-through cases the tester temporarily replaced one node's code, then restored it. After the last case all 7 Code nodes read back identical again.

| Case | Final result | Final node |
|---|---|---|
| Clean request | READY_FOR_CONTROLLER_UPDATE, no reasons | Output |
| Free text present | HOLD_HUMAN_REVIEW, FREE_TEXT_PRESENT | Output |
| Engine failure caught inside the gate node | HOLD_HUMAN_REVIEW, ENGINE_ERROR | Output |
| Unknown fixture name | HOLD_HUMAN_REVIEW, ENGINE_ERROR | Output |
| Loader node throws | HOLD_HUMAN_REVIEW, ENGINE_ERROR | Output |
| Gate node throws | HOLD_HUMAN_REVIEW, ENGINE_ERROR | Output |
| Audit node throws | HOLD_HUMAN_REVIEW, ENGINE_ERROR | Output |
| Output node throws | HOLD_HUMAN_REVIEW, OUTPUT_INVALID | Last Resort Hold |
| Gate node replaced by a pass-through | HOLD_HUMAN_REVIEW, OUTPUT_INVALID | Output |
| Validation node replaced by a pass-through | HOLD_HUMAN_REVIEW, OUTPUT_INVALID | Output |
| Audit node replaced by a pass-through (clean input) | HOLD_HUMAN_REVIEW, AUDIT_FAILED | Output |

Not tested: a node that hangs or is aborted by n8n's task runner. A pass-through of the Output node itself was not run; it is a stated limit, because nothing checks the last node.

Changes on the instance copy only:
1. The disabled data table stub is a disabled no-op.
2. The settings that stop execution data being saved were not carried over, so the results could be read back.
