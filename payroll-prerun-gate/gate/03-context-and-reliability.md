# P3: Context, Workflow and Reliability

Retries: yes
Retry type: manual correction and rerun only; no automatic retry
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: client's finance manager or on-call operations role, unassigned

## Code vs model line

Fixed code comparisons only. No model, prompt, retrieval or learned memory.

## Context inventory

Supplied line, employee register, prior pay, timesheet, punch summary, bank-change checks, overtime policy, payroll-system signal, sign-offs, seen-line register and decision_at. No live lookups.

## Scenarios and lanes

READY_FOR_PAYROLL_SUBMIT describes supplied checks only; a finance manager decides. HOLD_PAYROLL_REVIEW retains accumulated reasons. Unknown input goes to a person. Seen-line snapshots are not updated.

## Failure plan

Retries means a person corrects sources, versions and bound sign-offs, then explicitly reruns. No automatic retry exists. Exceptions route to Person Review Failure and Output, then Last Resort Hold if Output fails. Failed receipt persistence holds. Add external final-output supervision and an owned alert channel before trial.

Recorded manual synthetic n8n tests on 25 December 2026: 21 intended outcomes of 21, 1 clean READY of 1 clean run and 20 holds of 20 hold runs. Any non-blank note or payslip message holds; the real share is unknown. A checked bank change with no IBAN can be READY, so a person must check account details. IBAN checks cover format, length and check digits, not ownership. All values are supplied; live intake must stamp decision_at. The exported switch is fixed at generation and DEMO_RUN is a fixed reference. Unkeyed receipts are demo only. Hangs, n8n aborts and terminal pass-through were not tested in n8n. Demand for a separate gate is unproven; native payroll tools already show pre-run variances.
