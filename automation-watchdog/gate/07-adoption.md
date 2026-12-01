# P7: Adoption and Capability Building

Build owner: the workflow maintainer.
Dependency owner: the workflow maintainer.
Change owner: the workflow maintainer.
Flag owner: Fenwick Plumbing office manager.
Customer-facing approver: Fenwick Plumbing office manager.
Night-time owner: Fenwick Plumbing on-call owner for urgent jobs; the workflow maintainer for workflow failures.
Adoption target promised: no

## Intended users

The made-up firm's office manager reads findings/digests and passes incidents to the agreed maintainer. The on-call owner handles urgent jobs. No live staff behaviour was observed.

## Known and unproven

Known: local synthetic rules, source parity, strict pause and separate-clock simulation passed. Unproven: actual import, credentials, real delivery, independent monitor outages, probe rerun after this fix, client time savings and use of the incident queue. No adoption percentage is promised.

## Main blocker

Live commissioning needs scoped data access, approved windows/templates/recipients, a named actual maintainer, retention and serial/transactional persistence, plus an outside liveness route. Independent review must use a different reviewer; this builder is not the reviewer.

## Handover

Supply SETUP.md and SETUP.public.md, the inactive JSON/SDK exports, config, fixture inputs, tests and measured evidence. Rehearse pause, quiet-day operation, fallback routing, no-check external expiry and degraded storage with the client. Name who owns each fix; no automatic repair or response-time promise. Agree a first operational review after installation and review assumptions regularly. All real customer-facing sends require human approval; watchdog-only metadata writes have the documented permission exception.
