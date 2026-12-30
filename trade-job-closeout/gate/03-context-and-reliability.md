# P3: Context, Workflow and Reliability

Retries: yes
Retry type: manual correction and explicit rerun only; no automatic retry
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: client office manager and technical operator roles, unassigned

## Code vs model line

Every automated decision uses code. No AI model is used at run time. No judge. A person interprets evidence, approves every READY and closes every job.

## Context inventory

Pinned schema, requirements, reasons, channels, trusted clock and explicit switch. Supplied synthetic feeds include jobs, tasks, documents, snags, sign-off history, parties and prior closures. No live sources or runtime labels. Identity is by ID only; display fields hold. Supplied records do not establish completeness or authenticity.

## Scenarios and lanes

READY_FOR_HANDOVER_SIGNOFF is a proposal. HOLD_CLOSEOUT_REVIEW accumulates reasons. Any non-blank held text or Other holds. No ignored fields. IDs and fileRef are shape-only; readable uppercase wording up to 32 characters can pass the pattern. READY is not approval to close a job, invoice or release retention.

## Failure plan

Correct records and run again manually. Error paths use Failure Hold, Output and Last Resort Hold. Node engine and receipt failures hold. If Output itself were skipped, the raw record would be the last item. Missing or raw output needs investigation. Hashes are unkeyed and detect accidental edits only.

On 30 December 2026 the fixed inactive n8n copy held 3 of 3 main cases at Output, including 0 releases of 1 clean case. All had KILL_SWITCH and OUTPUT_INVALID. It failed closed. Trigger-record access is a likely, unconfirmed cause. The passing 3 of 3 earlier manual runs were pre-fix. Rebuild and retest the wiring first. SDK imports require manual execution-saving settings. Hang and abort paths remain untested. No operating owner is assigned.
