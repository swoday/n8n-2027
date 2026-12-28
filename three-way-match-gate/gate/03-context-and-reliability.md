# P3: Context, Workflow and Reliability

Retries: yes
Retry type: manual correction and explicit rerun only; no automatic retry
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: client AP lead and workflow operator roles, unassigned

## Code vs model line

Every automated step uses code. No AI model is used at run time. No judge. A person resolves exceptions and approves every bill.

## Context inventory

Supplied invoice, approved PO, linked receipts, prior bills, seen invoices and four role records. Frozen channel registry, GBP, tolerance and synthetic audit retention complete the inputs. There are no live lookups. Supplied snapshots do not establish freshness, completeness or authenticity. No runtime access to labels exists.

## Scenarios and lanes

READY_FOR_AP_APPROVAL means the supplied records cleared the pinned checks. HOLD_AP_REVIEW accumulates reasons. Unknown input goes to a person. A repeated receipt reference gives FIELD_INVALID and an incomplete received sum; a conflicting prior-bill item gives ITEM_MISMATCH. Descriptions and identifier meanings are unread. Any non-blank notes, memo or Other holds.

## Failure plan

Retries means a person corrects evidence and explicitly reruns. Unchanged invalid data is not retried automatically. Engine exceptions route to Person Review Failure and Output; Output errors route to Last Resort Hold. Failed required audit writes hold. Hash receipts need an external anchor to resist chain replacement. Manual-run static data may not persist. An Output failure after a written READY row can leave that row while the final item holds. The final item governs. Missing top-level status or no output requires manual review. Add supervision and owned alerts before a trial.

Recorded manual synthetic n8n runs on 28 December 2026 were pre-fix: clean 1 READY of 1, risky 1 HOLD of 1, forced engine failure 1 HOLD of 1 at Output. The fixed workflow was checked offline only. Real import of fixed settings is unproven; SDK comparison uses stubs.
