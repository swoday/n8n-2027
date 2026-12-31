# P3: Context, Workflow and Reliability

Retries: yes
Retry type: manual correction and explicit rerun only; no automatic retries
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: client warehouse reviewer and workflow operator roles, unassigned

## Code vs model line

Every automated step uses code. No AI model is used at run time. No judge. A person approves every READY and releases every item.

## Context inventory

Pinned schema, channel registry, requirements, reasons and free-text inventory. Required synthetic rental, return, inspection, service, asset, staff and prior-release feeds. Trusted clock and enabled flag are outside the payload. No runtime labels or live sources. No fields are ignored or unscreened.

## Scenarios and lanes

READY_FOR_STOCK_RELEASE_SIGNOFF is a proposal. HOLD_RETURN_REVIEW accumulates reasons across checks. Missing feeds, unknown keys and non-blank notes, comments, service description or custom text hold. READY is not a safety inspection or approval to rehire.

## Failure plan

Correct records and rerun manually. Exceptions and invalid output route to held results without exception details. Missing output needs operator investigation. No live operator or alerts are assigned. Post-fix real n8n tests on 31 December 2026 exercised an actual node throw through Failure Hold to Output, ending HOLD_RETURN_REVIEW ENGINE_ERROR. Pass-through, forged READY, skipped Output, hang and abort remain untested in real n8n.

Receipts omit raw text. Their unkeyed hashes detect accidental edits only. Two consecutive real manual runs both started at genesis. Chaining is shown only offline or with persistent storage. Persistent production storage and monitoring remain proposed and untested.
