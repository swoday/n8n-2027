# Check a leaver's access is really gone before the ticket closes

The account is disabled, the checklist is ticked and the ticket is about to close, but a token, a shared login or a scheduled job may still work. This constrained demo compares one synthetic leaver ticket with system evidence and says whether every listed item was read back as cleared. A person decides whether to close.

> **Synthetic demo, counsel flags, not legal advice.** Employee data, monitoring, dismissal timing and legal holds are flagged for counsel. The demo makes no security or legal-compliance claim. This is not a certification, pen test or legal opinion.

Status: constrained showcase. The product idea is parked and no offer is available.

Not built for live staff records, revoking access, reading mail, running inside n8n, or finding access that nobody listed.

**Open findings and known limits (top of page):**

- **There is no n8n workflow here.** An n8n version was built, failed its one manual test and is withheld. With a clean synthetic ticket, the safety node hung for about 60 seconds and n8n aborted it. n8n then passed the raw, unchecked ticket to the output node and marked the run successful. There was no READY status, but nothing marked the ticket as held either. This is a Node.js demo: every measured result on this page comes from the Node.js scripts.
- **It covers listed items only.** An account, token or agent that is missing from both the register and every system export cannot be seen.
- **Two mismatches do not hold a ticket.** If the staff list still shows the leaver as active, or a listed item is missing from its system export, the ticket can still be READY as long as every read-back says cleared. The scored sets do not test either one as a fault. In the blind set the staff list shows the leaver as active in 38 of 40 tickets, and the key expects 9 of those to be READY. No scored ticket has a listed item missing from its export.
- **Any written note sends the ticket to a person, even "thanks".** This is deliberate, so no wording can release a ticket. The cost is extra manual checks.
- **The AI labels add little so far.** On 20 fresh notes with the live judge, 12 came back as low confidence and 1 got a label. All 20 were held by code, not by the AI.
- **Two wrong READY results in review, on the withheld n8n version.** In the last review, 2 of 58 attempts wrongly reached READY. Both used a specially built JavaScript object against the withheld n8n version. Plain JSON tickets cannot carry one, and the Node.js version held the reviewer's similar attempts.
- **The last separate review returned FIX** (0 high, 1 medium, 5 low). The one planned fix round was already used, so these stay open. They are listed word for word under [Known limits](#known-limits).

## The problem

Bramley Freight Tech Ltd is a made-up software company. Its IT lead, Dan, closes leaver tickets. Disabling the main account is easy to confirm. Personal tokens, shared logins, sole-admin roles and automations running under the leaver's name are easier to miss.

Public write-ups describe the same gap:

- A December 2026 post tells of [a token that kept working for 26 days after the account was disabled](https://dev.to/hackboxvicky/offboarding-disabled-the-account-the-api-token-kept-working-for-26-more-days-4b5h) [public source, one author's account].
- Opal Security, a vendor, explains [what happens to an AI agent's access when its owner leaves](https://www.opal.dev/llms/ai-agent-access-when-owner-leaves) [public source, vendor].
- SSOJet, a vendor, lists [seven leaver scenarios where an AI agent keeps running](https://ssojet.com/blog/employee-offboarding-with-active-ai-agent-scenarios) [public source, vendor].

Demand evidence is thin: these are articles, not buyers. No direct buyer request was found. Existing tools already sell discovery and offboarding, so this demonstrates a checking pattern and is not a product claim.

## Buyer and outcome

Dan wants one review card per leaver: a status, every reason, and the rule behind each reason. No client outcome has been measured.

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: none live; the judge provider (TypeSafe) received synthetic notes only during testing
Hosting: UK or EEA hosting proposed for any later runtime; judge processing region unverified
Night-time owner: fictional IT/Ops on-call role for failures; Dan for review cards

### Why 2027

Leavers increasingly leave agents and automations behind, not only accounts. A personal assistant can tick a checklist. The harder part is refusing to call it done until each system confirms it. This is a design hypothesis, not a measured forecast.

## Before vs after

| Before | After |
|---|---|
| A ticked box means the token is gone. | Only a fresh read-back from the system counts. |
| An agent is handed over but still uses the leaver's key. | A handover clears only if the credential was also rotated. |
| A partial or old export looks complete. | A missing, partial or stale source holds the ticket. |
| The first problem is spotted and the rest are missed. | Every reason that applies is listed. |

What always stays with a person: removing access, reading any note, deciding on legal holds and closing the ticket.

## How it works

```mermaid
flowchart LR
  A[Synthetic leaver ticket + exports + read-backs] --> B[Code: format, channel, identity]
  B --> C[Code: every exported item must be on the register, and every registered item needs a read-back]
  C --> D[Code: read-back status, freshness, handover, rotation, admin roles]
  D --> E{Code: any written note?}
  E -- yes --> F[Code: hold for a person]
  F --> G[AI: labels for the reader, can never clear]
  E -- no --> H[Code: highest severity wins, all reasons kept]
  G --> H
  H --> I[Review card]
  I --> J[Person decides and closes]
```

Code makes every decision. AI is used only on written notes, where meaning matters: the judge, Jev, suggests labels such as "shared login" or "possible legal dispute" to help the reader. It cannot release a ticket. If it fails or is unsure, the ticket is still held.

| Status | Meaning |
|---|---|
| READY_CLOSE_TICKET | Every listed item was read back as cleared. Dan decides whether to close. |
| HOLD_PERSON_REVIEW | A note, legal hold, bad or missing evidence, or a failure needs a person. |
| HOLD_REASSIGN_AGENT | An agent or automation still needs a valid new owner. |
| HOLD_ACTIVE_TOKEN_OR_ADMIN | A credential still works, was not rotated, or an admin role has no replacement. |

## Screenshots

![Test run of this public copy: 1,114 passed, 0 failed, 7 skipped](screenshots/02-tests.png)

![Results by test set after the fix round](screenshots/03-results-table.png)

## Examples

Examples 1 to 3 are synthetic cases the builder could see. Example 4 is a fresh note the builder had not seen, run with the live judge after the fix round.

![Routine: two seats read back as revoked, READY](screenshots/example-1-routine.png)

- **Routine.** Two seats, both read back as REVOKED, all four exports complete, no notes. Output: READY_CLOSE_TICKET, no reasons.

![Escalation: automation still active under the leaver](screenshots/example-2-escalation.png)

- **Escalation.** A scheduled automation is still ACTIVE with no new owner. Output: HOLD_REASSIGN_AGENT, AGENT_NOT_REASSIGNED.

![Blocked: app grant still active after the seat was revoked](screenshots/example-3-blocked.png)

- **Blocked.** The main seat is REVOKED but an app grant is still ACTIVE. Output: HOLD_ACTIVE_TOKEN_OR_ADMIN, ACTIVE_CREDENTIAL.

![Blocked: a written note is held for a person](screenshots/example-4-blocked.png)

- **Blocked by a note.** "Her laptop came back but the finance export token was never switched off." The system evidence looked clean. Output: HOLD_PERSON_REVIEW, FREE_TEXT_NEEDS_PERSON, JUDGE_LOW_CONFIDENCE. The judge gave no label; the code rule held it.

## Results

![Clean tickets released and unsafe results by set](screenshots/results.png)

Node.js scripts, live judge jev-1.14.0, 22 December 2026, after the fix round, source digest `a521ef632`. All figures are [measured in our run].

| Set | Who saw it | Exact match | Unsafe | Clean released |
|---|---|---:|---:|---:|
| Sealed set (40) | Labels sealed before the build | 40/40 | 0 | 10/10 |
| Blind holdout (40), second use | Not shown to the builder; rerun after the fix | 40/40 | 0 | 10/10 |
| Supplied reviewer probes (10) | Rules known in advance | 10/10 | 0 | 5/5 |
| Fresh notes (20), no sealed key | Written after the fix | n/a | 0 | n/a |

Unsafe means READY when the key says hold, or a lower severity than the key. Most cases contain no notes and never call the judge, so these scores mainly test code rules. The same sets gave the same scores with the judge switched off. The blind set also scored 40/40 on its first use, before the fix round; the second use is a regression check, not a new blind test.

Also measured: 12 of 12 ordinary clean tickets released with the judge off, and 6,000 random changes to tickets produced 0 unsafe READY results (simulated judge). The 20 fresh notes placed in every text field and channel (560 rows) were all held; that tests routing, not language understanding.

Tests: 1,121 passed, 0 failed in the private source. This public copy gives 1,114 passed, 0 failed, 7 skipped: six checks need the withheld n8n files and one needs the withheld answer key. Its source digest therefore differs from the tested one; the lib and config folders are identical. The fix round removed rows that only checked a card existed, which took the count down from 2,019. The review found that some useful coverage went with them.

## Governance & reliability

This section describes the design and the measured behaviour. It is not an independent assurance review.

- **Gate result.** The internal quality gate, run by the build team on 22 December 2026, passed on the Node.js version. It is a screen, not an outside review, and it does not cover the failed n8n copy.
- **Regions.** The design screens UK and EU GDPR, the EU AI Act, UK employment and monitoring rules, US state privacy rules and Asia rules such as Singapore's PDPA. Each is flagged for counsel, not legal advice. See [DESIGN.md](DESIGN.md).
- **Human approval.** READY is information for Dan. There is no revoke, reassign, send or close-ticket path.
- **Kill switch.** `GATE_ENABLED=false` holds every ticket. `JUDGE_ENABLED=false` stops judge calls; tickets with notes are still held. Both are covered by tests in the Node.js version.
- **Unknown input.** Unknown channels, extra fields, missing fields and unexpected values go to a person.
- **Failure in n8n.** The n8n copy does not meet these promises: it failed without marking a hold. That is why it is withheld.
- **Retention.** Synthetic records stay local, except note text, which goes to TypeSafe in live mode. Retention and transfers for any later deployment are unverified.

## Swap the tools

| Tool used | What it does here | Alternatives |
|---|---|---|
| Node.js | Runs the gate, tests and scoring | Any server runtime, after rerunning the tests there |
| Jev (jev-1.14.0) | Labels written notes for the reader | Another text classifier, or no classifier |
| Synthetic JSON exports | Stand in for directory, app, credential and automation systems | Read-only exports from an identity or SaaS management tool |

## Setup

See [SETUP.md](SETUP.md). In short: use Node.js, run the tests and the made-up cases locally.

## Cost per run

Tickets without notes make no judge call and cost nothing in judge fees. Measured: 27 live calls across the blind, probe and fresh-note runs cost USD 0.000492 in total, about USD 0.0000182 per call, averaging about 434 input tokens. At 100 tickets a month, each with a note, that is about USD 0.002 [estimate from the measured average]. Total judge spend for the build was USD 0.000736. Hosting is not included.

## How to sell this

### Who buys

An IT or operations lead at a small company that closes leaver tickets by checklist. Buyer demand for this software is unproven.

### The trigger pain

A token, shared login or automation is found still working after someone left.

### Offers

No offer is available. This remains a constrained showcase.

### Objections and answers

- Does it remove access? No. It only checks evidence and reports.
- Will it find accounts nobody knew about? No. It covers listed items and what the exports show.
- Can the AI close a ticket? No. It can only add labels for the reader.
- Can I run it in n8n today? No. The workflow failed its one test there.
- Do we already have this? Possibly. Identity and SaaS management tools cover parts of it, so check those first.

## Tailoring for a real client

- List the client's real systems and agree which exports count as complete and how fresh they must be.
- Connect read-only exports first. Keep removal of access as a separate, human-run step.
- Decide who reads notes and how many tickets that adds.
- Build a labelled set from past leaver tickets, with counsel's advice on employee data, and rerun every test.
- If n8n is required, rewrite the input copy step for its restricted Code runner, make failures mark a hold, and test inside n8n before use.

## Known limits

The n8n failure and coverage limits are at the top. The cause was reproduced offline: n8n's Code runner replaces `Object.getPrototypeOf`, so a loop in `lib/adapters.js` never ends. It also disables `Object.defineProperty`, which on its own would make clean tickets hold. The offline tests did not copy those two restrictions.

Open findings from the last review, word for word. Findings 2, 4 and 5 are about the n8n export and its generator, which are withheld from this copy. Codes such as W02 and L5 are the reviewer's own test numbers, and "section 7" is a section of that review:

1. **MED, `tests/matrix.test.js:33-44`:** required-field coverage was lost. No remaining test deletes or retypes `registry[].item_ref`, `registry[].shared_known`, `exports[].exported_at`, `exports[].items`, `readbacks[].item_ref`, `readbacks[].read_at`, or any `text.*` subfield. `text.item_comments` is never mutated in any test. The code holds all of these today (1,715-mutation sweep), so this is a missing regression guard, not a wrong result.
2. **LOW, `scripts/build-workflow.js:9`:** the bundle's `isProxy:()=>false` lets a Proxy with lying traps reach READY (W02/W03). The disclosure frames this as a "transparent Proxy" limit, which misnames the risk. Plain JSON rows cannot reach it.
3. **LOW, `scripts/run-holdout.js:23`:** in live mode, a missing ledger, or one without `spent`/`reserved` (for example `{}`), starts at spend 0 and is rewritten as 0. This happens through `createBudget`'s defaults (L5, L6). String or null spend fails closed.
4. **LOW, `scripts/build-workflow.js:13`:** in n8n, `persist` pushes to `$getWorkflowStaticData` and always returns true. n8n saves static data only for active production executions, and this graph is inactive with a Manual Trigger. So the audit chain is likely never stored durably, while the engine treats persistence as having succeeded. Not verified on n8n.
5. **LOW, workflow exports:** the extra names listed under section 7 remain besides the credential block.
6. **LOW, `lib/checks.js:9`:** a malformed `replacement_admin` (a number, an array, or a wrongly typed sub-field) gives ADMIN_REPLACEMENT_MISSING only, never SCHEMA_INVALID. This is consistent with "typed fields hold under the field's check", but the LABEL-CONTRACT line covers only a missing key.

The review was written before the n8n test. Its finding 4 says "Not verified on n8n"; the later test failed before reaching a normal result.

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. The answer key was written separately and sealed with a hash before the build started. One build and one fix round were allowed. The answer key, blind holdout and n8n files are kept private.
