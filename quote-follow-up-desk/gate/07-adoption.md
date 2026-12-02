# P7: Adoption and Capability Building

Build owner: the workflow maintainer
Dependency owner: the workflow maintainer
Flag owner: the made-up firm's office manager
Change owner: the workflow maintainer
Night-time owner: the made-up firm's on-call owner for urgent jobs; the workflow maintainer for workflow failures
Adoption target promised: no

## Intended users

The office manager reviews prepared drafts, records phone and other-channel contact promptly, and checks current safety before any send. People agree bookings and commercial changes outside this graph. External storage actions need scoped access and serialised execution before hosting.

## Known and unproven

Known: local synthetic tests and rules-only evidence; inactive equivalent exports; no enabled sender. Unproven: staff behaviour, client value, complete live-channel ingestion, hosted execution (the inactive export imported cleanly but was not run), provider integration, live model quality and a fully blind post-fix holdout. Independent review: FIX, then PASS on the final code. No adoption percentage or guarantee is offered.

## Main blocker

Missing contact notes undermine any stop rule. Before deployment, agree channel ownership and how staff record a phone call before the next preparation run. Also replace/serialise the fixture storage boundary and validate customer-labelled cases.

## Handover

SETUP.md names exact pause behaviour, credentials by name only, safe deployment-copy handling, storage names, error alerts and retry/budget policy. Office manager owns flags and customer-facing approvals; the on-call owner handles urgent jobs. Build lead owns code, dependencies and changes. Proposed follow-up: inspect missed/extra holds with the manager and retest every changed adapter. No live support session or acceptance sign-off occurred in this showcase.
