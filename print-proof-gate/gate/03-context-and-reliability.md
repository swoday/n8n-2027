# P3: Context, Workflow and Reliability

Retries: yes
Retry type: manual correction and explicit rerun only; no automatic retry
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: client studio manager and technical operator roles, unassigned

## Code vs model line
All runtime decisions use code. No AI model is used at run time. No judge. A person interprets original held wording and decides every release.

## Context inventory
Synthetic jobs, files and bytes, approvals, releases, staff and a pinned complete-event manifest. Trusted clock and enable state are outside caller control. No live fetch or runtime answer-label access.

## Scenarios and lanes
READY_FOR_PRINT_RELEASE_SIGNOFF prepares a proposal. HOLD_PROOF_REVIEW accumulates reasons. Any non-blank approval comment, file description, note or custom text holds. File names are ignored and unscreened. Unknown input goes to a person.

## Failure plan
Correct records and rerun manually. Engine errors route through Failure Guard to Output. Output errors route to Last Resort Hold. Missing output needs operator investigation; the terminal guard cannot guard its own pass-through. Receipt-store failure holds. No alert is sent. Post-fix manual n8n runs on 1 January 2027 included a forced engine failure and a real Entry throw; both ended HOLD with ENGINE_ERROR at Output.

Receipts omit raw held text and bytes. Offline shared-store tests bound storage at 200 receipts and an anchor. Two consecutive real manual n8n runs both returned previousHash null, so manual runs have no cross-run chain. Persistent audit storage remains client work. Receipt hashes are unkeyed and detect accidental edits only.
