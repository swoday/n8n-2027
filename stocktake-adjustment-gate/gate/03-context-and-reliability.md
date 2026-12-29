# P3: Context, Workflow and Reliability

Retries: yes
Retry type: manual correction and explicit rerun only; no automatic retry
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: client stock lead and workflow operator roles, unassigned

## Code vs model line

All automated steps use code. No AI model is used at run time. No judge. A person interprets evidence and applies every stock change.

## Context inventory

Supplied count scope, stock snapshots, counts, movements, recounts, prior adjustments and role records. Closed local catalogue, contract, channels and explicit switch. No live lookups or runtime label access. Supplied records do not establish authenticity, completeness or real authority.

## Scenarios and lanes

READY_FOR_STOCK_SIGNOFF means the supplied records cleared the pinned checks. HOLD_STOCK_REVIEW accumulates reasons. Unknown input goes to a person. Any non-blank note, memo or Other holds. Title and binName wording is unread and absent from the card but may reach READY. A wrong-type container also keeps UNKNOWN_KEY for its contents.

## Failure plan

Retries means corrected source evidence and a new manual run. No automatic retry exists. Engine errors route through Failure Guard; Output errors route to Last Resort Hold. Final Output restricts the terminal shape. Receipt failures hold visibly. The final guard itself is trusted; if it fails, offline test evidence does not prove a further hold. Missing output requires manual investigation and future supervision.

Only local records are linked. Receipts are unkeyed; writers can recompute them. n8n receipts are standalone. The 1 MB check does not bound canonicalisation or hashing work. The recorded pre-fix n8n clean, risky and forced-failure cases on 29 December 2026 each returned their expected outcome in 1 of 1 run. The fixed workflow was checked offline only. Importing the inactive copy did not carry the no-persistence settings over; the source still has them. Inspect and set them manually after import.
