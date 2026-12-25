# n8n run: payroll-prerun-gate (25 Dec 2026, after the fix round)

Inactive, unpublished copy: 11 nodes, no credentials. After the runs the code in all 7 Code nodes read back identical to the tested workflow.json (sha256 f5ea658b5d52...), and the connections match. The published file differs from the tested one only in its display name and the source digest it embeds.

21 manual runs with synthetic data. For throw, pass-through, switch, fixture and forged-item cases the tester replaced node code for that run, then restored it.

| Case | Final result | Final node |
|---|---|---|
| Clean pay line | READY_FOR_PAYROLL_SUBMIT | Output |
| Risky pay line | HOLD_PAYROLL_REVIEW, FREE_TEXT_PRESENT | Output |
| FORCED_FAILURE fixture (engine throws) | HOLD_PAYROLL_REVIEW, ENGINE_ERROR | Output |
| Unknown fixture name | HOLD_PAYROLL_REVIEW, ENGINE_ERROR | Output |
| PAYROLL_GATE_ENABLED false, clean line | HOLD_PAYROLL_REVIEW, KILL_SWITCH | Output |
| Switch false in Output only, clean line | HOLD_PAYROLL_REVIEW, KILL_SWITCH, OUTPUT_INVALID | Output |
| Gate node throws | HOLD_PAYROLL_REVIEW, ENGINE_ERROR | Output |
| Validate node throws | HOLD_PAYROLL_REVIEW, ENGINE_ERROR | Output |
| Audit node throws | HOLD_PAYROLL_REVIEW, ENGINE_ERROR | Output |
| Output node throws | HOLD_PAYROLL_REVIEW, OUTPUT_INVALID | Last Resort Hold |
| Gate, Output and Person Review Failure throw | HOLD_PAYROLL_REVIEW, OUTPUT_INVALID | Last Resort Hold |
| Gate passes its input through | HOLD_PAYROLL_REVIEW, OUTPUT_INVALID | Output |
| Validate passes its input through | HOLD_PAYROLL_REVIEW, OUTPUT_INVALID | Output |
| Audit passes its input through | HOLD_PAYROLL_REVIEW, AUDIT_FAILED, OUTPUT_INVALID | Output |
| Gate, Validate and Audit pass through | HOLD_PAYROLL_REVIEW, AUDIT_FAILED, OUTPUT_INVALID | Output |
| Forged READY on a risky line, past Gate | HOLD_PAYROLL_REVIEW, FREE_TEXT_PRESENT, OUTPUT_INVALID | Output |
| Forged READY on a risky line, past Gate and Validate | HOLD_PAYROLL_REVIEW, FREE_TEXT_PRESENT, OUTPUT_INVALID | Output |
| Forged READY on a risky line, past Gate, Validate and Audit | HOLD_PAYROLL_REVIEW, FREE_TEXT_PRESENT, OUTPUT_INVALID | Output |
| Forged bare decision on a risky line, past Gate, Validate and Audit | HOLD_PAYROLL_REVIEW, FREE_TEXT_PRESENT, OUTPUT_INVALID | Output |
| Gate throws, Person Review Failure returns a forged READY, risky line | HOLD_PAYROLL_REVIEW, FREE_TEXT_PRESENT, OUTPUT_INVALID | Output |
| Forged READY as the loader item itself | HOLD_PAYROLL_REVIEW, OUTPUT_INVALID | Output |

READY: 1 of 21, the clean pay line. The other 20 held. Every final item had a review card and no employee ID.

## Forged items
The forged READY carries a receipt that recomputes, so it passes the receipt check alone. The risky line behind it has a payroll note. FREE_TEXT_PRESENT in those results shows that Output reran the checks on the original line.
A first attempt used four forged items whose receipts did not recompute. They also held, but they tested little, so they are not counted. A comparison run with the round 1 Output code is not counted either: it held because the card wording had changed since. The round 1 weakness was shown offline by the reviewer, not in n8n.

Before the fix, 14 runs of the round 1 workflow gave 1 READY (clean) and 13 holds.

## Not tested here
A node that hangs or is aborted by the task runner; a pass-through of Output or Last Resort Hold, which no later node checks.

## Changes on the instance copy only
1. The disabled Audit Data Table stub is a disabled no-op.
2. The settings that stop execution data being saved did not carry over on import, so results could be read back.
