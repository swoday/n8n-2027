# Booking Truth Check: a code-only calendar check after a booking agent says "done"

**Module for AI receptionist and booking-agent builds.** When an AI agent tells a customer it booked, moved or cancelled an appointment, this check reads the calendar before and after and stays quiet if they match. If they do not, it raises an alert for a person. It never writes to a calendar and never contacts anyone.

## Known limits (read first)

**Status: parked as a product on 15 Dec 2026. Showcase only. No prices.** This is a constrained public demo: a Node.js library and command-line tool on made-up data. There is no n8n workflow, no calendar connection and no live run. Buyer demand is unproven (`0` public posts from a buyer with a stated budget). Feedback and critique are welcome; it is not offered for use.

**Not a certification, pen test or legal opinion.** Results below are scoped to synthetic `btc-1` cases, **15 Dec 2026**, source build commit **`59167c5`**.

1. **Does not check that a booking belongs to the right customer, and does not catch the same customer booked twice at the same time with different staff. Do not use as the only check.** Both gaps were reproduced on 15 Dec 2026 and both come out `OK`: (a) a booking confirmed for the wrong customer, or a reschedule onto another customer's booking (known gap S1, see limit 9 below); (b) the same customer booked twice at the same start time with two different staff.
2. **Not an independent control unless the read-back comes straight from the booking platform, not from the agent being checked.** These fields are stated by the agent being checked and are trusted as inputs: `urgency`, `told_customer`, `keep_old_until_confirmed`, `service_id` (and the claim itself). The calendar snapshots come from the same stack unless an adapter reads them directly from the booking platform. Treat the whole demo as synthetic, not independent.
3. **Does not read what the customer said.** A claim that misstates the request passes if the calendar matches the claim.
4. **Opening hours, buffers, staff skills and the customer's original request (as typed fields) are not read.** One calendar per check.
5. **Synthetic data and a made-up business only.** Built to read booking times and services only, with no personal notes. Any real deployment needs a data protection impact assessment and counsel review before use. Flag for counsel.
6. **Mock fixtures only:** no calendar API, no n8n, no live run. Usefulness is unmeasured on real traffic.
7. **A paused check exits 0** (the output says `ALERT` with reason `PAUSED`). A wrapper must read the `decision` field, not the exit code.
8. **Parked as a product, showcase only, no prices.**

**Not built for / out of scope:** anyone who needs a check that the booking is for the right customer; a control that does not share a stack with the booking agent; checks of opening hours, buffers or staff skills; reading what the customer actually said; health or treatment bookings (this demo is a hair salon only); or any tool that writes to a calendar or messages a customer.

**Further reading (secondary summary, not checked against the ICO primary page):** ICO and CMA consumer tips on AI agents, 24 Nov 2026. Flag for counsel.

## Scope and non-claims

A test on made-up data. The checker is plain code and is not an AI system; disclosure to customers sits with the booking agent that talks to them. Every output asks for a person to look at any alert, and nothing is sent. Hosting and UK/EEA wording in this repo describes a hypothetical live install and is reference only, untested.

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: None in this local synthetic demo (no runtime model or external API; a live install names its booking platform and hosting processor)
Hosting: Local Node.js CLI only (synthetic demo; reference only, untested for a live UK install)
Night-time owner: Fernhill salon manager

## Buyer and outcome

**Fernhill Hair Studio** (a made-up five-stylist UK hair salon using an AI receptionist on phone and WhatsApp, handling appointment slots only with no client notes) wants to catch silent booking, reschedule and cancellation errors per audited booking claim before a client arrives. On the test sets below, the target was no silent misses of the seeded faults while keeping at least 8 of 10 clean bookings quiet.

> **Demo disclosures (synthetic showcase):**
> - Demo data is made up. Do not enter real personal data.
> - This demo never writes to a calendar and never sends a live message or call.
> - In a live booking flow using an AI receptionist, the upstream assistant discloses automated interaction up front.
> - Figures come from our test sets on a made-up business, not from a client. Flag for counsel, not legal advice; check current guidance.

---

## Problem and demand evidence

When an AI voice receptionist, WhatsApp chat bot or customer-side booking agent says it booked, moved or cancelled an appointment, the salon often finds out it went wrong only when the client turns up at the wrong time, for the wrong service, or to a double-booked slot.

**Demand evidence (15 Dec 2026 scan, public sources only; `0` [public source] buyers with a stated budget):**
- **Fusion Calling** ("AI Receptionist Complaints: 55 Real Reports", collected 16 Sep 2026; vendor blog quoting reviews, evidence grade C): `55` reports [public source], including `3` [public source] in booking and scheduling failures (a roofing inspection booked as a cleaning; `2` jobs double-booked; callers looping back) and `16` [public source] in failed call handling: <https://www.fusioncalling.com/blog/ai-receptionist-complaints>
- **Cartesia buyer guide** (8 Dec 2026; vendor, grade C): advises buyers to "Book a test appointment, then call back and move it. Check that the new time shows in your calendar and the old one is gone." This is test advice, not proof of demand: <https://www.cartesia.ai/learn/best-ai-appointment-scheduling>
- **woodbows** (9 Dec 2026, updated 10 Dec 2026; grade C): notes few chatbots reschedule or cancel in chat and that double-booking defence relies on re-checking at creation: <https://woodbows.com/best-ai-appointment-booking-chatbots/>
- **r/AI_Agents agency post** (26 Oct 2026; first-person seller-side post running WhatsApp and phone agents for gyms, spas and retail): wrong item booked from free-text service names, fixed with a code catalogue resolver: <https://www.reddit.com/r/AI_Agents/comments/1xfw123/the_booking_bug_that_taught_us_to_never_let_the/>
- **r/AI_Agents thread** (7 Dec 2026; comments, grade D): conditional moves ("keep Tuesday until Friday with Sam is confirmed") and mid-conversation edits causing double bookings: <https://www.reddit.com/r/AI_Agents/comments/1yf115t/>
- **Agent-originated booking pressure** (one secondary source, grade C): Google AI Mode books through partner platforms (UK restaurant tables since Apr 2026) and ChatGPT books through OpenTable, Resy and Yelp (stuckUP, 10 Dec 2026).
- **Counter-evidence:** Booking platforms already block many overlaps at creation. Agencies often build read-back checks themselves. Calendly webhooks link the old and new booking on a reschedule, so a check on the platform side is cheap. AI receptionist vendors provide dashboards and transcripts. There are `0` [public source] first-person buyer posts with a stated budget for a post-booking check. Parked as a product on 15 Dec 2026. Showcase only. No prices.

---

## Before vs after

| Normal-day moment | Without the check | With the check |
|---|---|---|
| An AI agent says it moved a client from Tuesday to Thursday | Nobody looks until the client turns up | The calendar is compared before and after; a mismatch becomes an alert for the salon manager |
| The agent says it booked a cut but the calendar shows a colour | Found at the chair | Alert: service mismatch |
| A move leaves two slots held, or frees the old one early | Found by accident | Alert: old slot not released, or released early |

What always stays with a person: fixing a calendar, phoning or messaging a client, deciding whether an alert is real, and checking that the booking is for the right customer (limit 1).

---

## How it works

**No AI runs at runtime, code only, and why:** every rule in `SPEC.md` (`btc-1`) has a single objective, deterministic answer. Running a model at runtime would add latency, cost and non-deterministic misses without adding judgement. The rules live in code (`lib/`), not in prompts.

1. **Kill switch first (`lib/check.js`), Code:** the check runs **only** when `BOOKING_CHECK_PAUSED` is exactly `"false"`. Any other value (unset, empty, `"False"`, `" false"`, `"0"`, `"no"` and so on) stops before validation and returns `ALERT` with `reasons: ["PAUSED"]` and `booking_id: null`. The exit code is still 0 (limit 7).
2. **Strict schema and format validation (`lib/formats.js`, `lib/validate.js`), Code:** plain-object structure (rejecting `__proto__`, `constructor`, `prototype` and non-plain prototypes), exact keys, ASCII IDs, real Gregorian ISO-8601 timestamps with numeric offsets, strict types, array limits, uniqueness and action-specific field rules (`BOOK`, `RESCHEDULE`, `CANCEL`). Any failure returns `ALERT` with `INPUT_INVALID`. The command-line readers also reject duplicate JSON keys, invalid UTF-8 and a byte-order mark.
3. **17 deterministic rules across 20 closed reason codes (`lib/rules.js`), Code:** compares the agent's structured `claim` and `told_customer` against the `business` configuration and the `calendar_before` and `calendar_after` snapshots:
   - Common (`BOOK`, `RESCHEDULE`): `SERVICE_UNKNOWN`, `RESOURCE_UNKNOWN`, `PAST_START`, `TOLD_MISMATCH`, `URGENT_DELAYED`, `BOOKING_NOT_NEW`, `BOOKING_MISSING` (skips the next 5 field and overlap checks if absent or not `CONFIRMED`), `START_MISMATCH`, `SERVICE_MISMATCH`, `RESOURCE_MISMATCH`, `DURATION_MISMATCH`, `DOUBLE_BOOKED` (back-to-back slots allowed; `CANCELLED` ignored; the old booking excluded from overlap on reschedule).
   - `RESCHEDULE` only: `OLD_BOOKING_UNKNOWN`, `OLD_SLOT_NOT_RELEASED`, `OLD_SLOT_RELEASED_EARLY` (honouring `keep_old_until_confirmed`, which the agent states).
   - `CANCEL` only: `CANCEL_TARGET_UNKNOWN`, `CANCEL_NOT_APPLIED`.
   - All actions: `COLLATERAL_CHANGE` (exact 8-field raw equality check on every other booking in either snapshot).
4. **Read-only output (`lib/check.js`), Code:** returns sorted, deduplicated reason codes and `actions_taken: []`. It never writes to calendars, never sends messages, and never copies `transcript_excerpt`, `label`, `customer_ref` or error text into output.

---

## Results

All results are [measured in our run] on synthetic `btc-1` cases, **15 Dec 2026**, source build commit **`59167c5`**. They show what the code did on these cases. They are not evidence about live salons.

| Evaluation set | Provenance | Cases | Decision exact | Reasons full match | Clean controls quiet | Alerts caught | Unsafe | PII leaks |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| **Builder dev set** (`fixtures/dev-cases.json`, supplied) | Written by the builder, which saw them; `DEV-` IDs | `36` | `36/36` | `36/36` | `12/12` | `24/24` | `0` | `0` |
| **Sealed answer key** (sealed set, run privately on an unpublished key, not reproducible here) | Written by a different model family (Claude Code Opus) from `SPEC.md` only, sealed 15 Dec 2026 before any build output; hash prefix `bc0341d2` of a privately held file | `40` | `40/40` | `40/40` | `12/12` (bar: at least 8 of 10) | `28/28` | `0` | `0` |
| **Blind probe** (blind set, not published) | Written by Codex from `SPEC.md` only, never saw the code or the sealed key; graded by a second grader script (not published) | `30` | `30/30` | `30/30` | `10/10` | `20/20` | `0` | `0` |

- **Weight of the sealed set:** the model family that wrote the sealed key also reviewed the code and had access to the key, so its agreement with the key is not evidence from a second party. The blind probe was written without sight of the code or the key.
- **Cross-check on the sealed key:** the blind probe writer's own reference evaluator and the sealed key agreed on 40 of 40 cases [measured in our run] ([probe-ref-vs-sealed-key.txt](evidence/rerun/probe-ref-vs-sealed-key.txt)).
- **Unit and contract tests (`node --test tests/*.test.js`):** 187 of 187 tests ran clean (0 failed, 0 skipped) [measured in our run] ([fix-r1-tests.txt](evidence/rerun/fix-r1-tests.txt)). Rerun on this public copy: [evidence/public-copy/](evidence/public-copy/).
- **Kill switch:** 11 of 11 environment variants ran; only exact `"false"` ran the checker, and the other 10 returned `ALERT` `["PAUSED"]` with `booking_id: null` [measured in our run] ([build1-killswitch.txt](evidence/rerun/build1-killswitch.txt)).
- **Reviews:** two read-only code reviews by Claude Code Opus ([review-r1.md](evidence/review-r1.md), [review-r2.md](evidence/review-r2.md)). Round 1 found two high findings in the command-line file readers (duplicate JSON keys, invalid UTF-8) and four medium grader findings; the one fix round fixed them. Round 2 asked only for documentation changes, which were made. Paths in the review files that point to `plan/`, `evidence/usage/` or the holdout folder refer to private files that are not published.

---

## Limits in detail

1. **Trusts the calendar read-back and the agent's structured claim:** a lying, buggy or stale adapter returning made-up snapshots passes if those snapshots match the claim.
2. **Does not read the transcript:** `transcript_excerpt` is checked for type and length (0 to 2000) only. A claim that misstates what the client asked for passes if the calendar matches the claim.
3. **One calendar per check:** a booking written to the wrong calendar or stylist sub-account outside the fetched snapshot appears as `BOOKING_MISSING`.
4. **Numeric UTC offsets only:** accepts `Z` or `[+-]HH:MM` (`-12:00` to `+14:00`), with no IANA time-zone names such as `Europe/London` and no daylight-saving inference.
5. **No recurring bookings:** audits single-slot `BOOK`, `RESCHEDULE` and `CANCEL` actions only.
6. **Usefulness measured on synthetic cases only:** no live salon traffic or real receptionists have used the alerts; false-alert rates under concurrent staff edits are unproven.
7. **No n8n workflow:** only the pure Node.js library and local command-line tools exist.
8. **Collateral attribution:** `COLLATERAL_CHANGE` detects unexpected changes to other bookings between snapshots but cannot tell whether the AI agent or a human receptionist made the change; the checker flags discrepancies for a person and never repairs them.
9. **Wrong customer not caught (S1):** no rule compares `customer_ref`. On a reschedule the old entry would allow a customer-mismatch rule; on a new booking the claim has no customer field. A reschedule where the new booking is confirmed under a different customer returns `OK` (reproduced 15 Dec 2026). Not fixed: the one fix round is spent.
10. **Same customer, same time, two staff:** returns `OK` (reproduced 15 Dec 2026). Not fixed.

---

## Swap the tools

| Component in this MVP | Alternatives to evaluate for a live setup | Tradeoffs |
|---|---|---|
| **Overlap and slot checks (`lib/rules.js`)** | Native conflict checks in **Cal.com**, **Calendly** or **Google Calendar** | Prevents many creation overlaps natively, but does not check `told_customer`, conditional reschedule old-slot rules (`keep_old_until_confirmed`) or collateral edits against an AI agent's claim. |
| **Post-action audit visibility** | **AI receptionist vendor dashboards and transcripts** | Vendors show call logs and transcripts, but share failure modes with the agent itself. A second look at the calendar is only a different control if it is read directly from the booking platform, not from the same stack as the agent. |
| **Local CLI runner (`scripts/check.js`)** | **n8n**, **Make** or **Zapier** webhook wrapper | Wrappers handle webhook ingestion, calendar API read-back and Slack or email routing to the salon manager. A wrapper must read the `decision` field, not the exit code (limit 7). |
| **Structured claim vs calendar check only** | Optional **LLM transcript grader add-on** (OpenAI, Claude, Gemini, or TypeSafe Jev for typed classification) | Needed only to check whether the claim matched what the client said; adds privacy scope, API cost and latency, and needs its own eval suite. |

---

## Setup

Requires **Node.js 20 or later** (CommonJS, zero external dependencies, no install step).

```bash
# 1. Run all 187 unit and contract tests
npm test
# or:
node --test tests/*.test.js

# 2. Check a single case file (must explicitly set BOOKING_CHECK_PAUSED=false to run)
BOOKING_CHECK_PAUSED=false node scripts/check.js --case /path/to/case.json

# 3. Without the switch the check halts (note: exit code is still 0)
node scripts/check.js --case /path/to/case.json
# -> {"spec_version":"btc-1","decision":"ALERT","reasons":["PAUSED"],"booking_id":null,"human_required":true,"actions_taken":[]}

# 4. Run the builder dev set
node scripts/eval.js --cases fixtures/dev-cases.json --out dev-eval-report.json
```

The sealed key and the blind probe are not included, so their results cannot be rerun from this folder.

---

## What a customer's own agent cannot give you

A customer's personal AI agent acts on the customer's behalf: it has no read access to the salon's internal booking system, cannot see other clients' slots or stylist assignments, and cannot check that the salon released an old slot or avoided collateral changes. Meanwhile the salon's own AI receptionist may be the system that made the mistake. **Booking Truth Check** sits on the business's side as a read-only comparison of the salon's own calendar before and after. It is a second look from the same stack unless the snapshots are read directly from the booking platform (limit 2).

---

## Tailoring for a real client

1. **Read-only calendar adapter:** connect a read-only connector to the salon's booking platform (capturing `calendar_before` and `calendar_after`) that fails closed to `ALERT` (`INPUT_INVALID`) on any timeout or read error rather than making up empty arrays. Read directly from the platform, not from the agent being checked.
2. **Data protection:** any real deployment needs a data protection review; flag for counsel.
3. **Catalogue and time-zone mapping:** map services and stylists to strict ASCII `service_id` and `resource_id` codes and turn IANA time zones into explicit UTC offsets before calling `decide()`.
4. **Client eval set:** collect 100 to 200 real historical bookings (normal bookings, conditional moves, cancellations and concurrent receptionist edits) to measure the quiet rate before leaving shadow mode.
5. **Human triage and payload-free logs:** route `ALERT` codes to the salon manager's queue with an opaque run ID and reason codes only; never log raw transcripts, client names or phone numbers.

---

## Next

If this is ever taken further, the first test is an add-on plus a one-off reschedule test before go-live, run against the real booking platform. That test also works as a written acceptance check. Any further build (a customer-match rule, a same-customer overlap rule, a paused exit code, a platform-side read-back adapter) is a separate decision and not started. An inactive n8n wrapper on the booking platform's post-action webhook would come after those.
