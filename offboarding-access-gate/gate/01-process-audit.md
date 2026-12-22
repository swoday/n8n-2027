# P1: Process Audit and AI Fit

Made-up business: yes
Failure modes: 5

## Reframe

Pain: at the fictional Bramley Freight Tech Ltd, the IT lead, Dan, closes leaver tickets from a checklist, and a token, shared login or automation can still work after the box is ticked. Constraint: only synthetic tickets, exports and read-backs are available. Opportunity: one review card per leaver that lists every reason an item is not proven cleared. Number: unsafe results and clean tickets released on graded sets. Time saved is unknown.

## Confirmed map

Trigger: a synthetic leaver ticket is loaded. Code checks the format, channel and identity, compares the register with the exports in both directions, then checks read-back status, freshness, handover, rotation and admin roles. Any written note holds the ticket for a person. The highest severity wins and every reason is kept. Failure modes: a missing, partial or stale export; a credential still active or not rotated; an agent with no valid new owner; a note that needs reading; a judge, audit or switch failure. Each goes to a person.

## Opportunities

| Opportunity | Explainable and reachable | Works means | One right answer / cost of miss | Impact x feasibility |
|---|---|---|---|---|
| Compare listed access with system read-backs | Structured synthetic fields | Holds match the sealed labels | Code; a miss closes a ticket with live access | Planning assessment: impact 4 x feasibility 4 = 16 |
| Label written notes for the reader | Advisory judge labels | A useful label, never a release | Judgement; the note is held either way | Planning assessment: impact 2 x feasibility 3 = 6 |
| Remove access or close tickets | Not in scope | Not built | A miss interrupts work or hides live access | Leave It |

## Sort

Do Now: check synthetic tickets against read-backs and hold anything unproven.
Do Later: read-only connections to real systems, blocked on permissions and labelled past tickets. An n8n version, blocked because the first copy failed its only manual test.
Leave It: revoking access, reassigning agents, closing tickets, deciding on legal holds.

## Human line

Dan reads every note and decides whether to close, because the gate cannot see access that nobody listed. The process is a synthetic model, not an observed client workflow.
