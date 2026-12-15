# P1: Process Audit and AI Fit

Made-up business: yes
Failure modes: 5

## Reframe
- **Made-up business:** **Fernhill Hair Studio**, a five-stylist UK hair salon using an AI receptionist on phone and WhatsApp that books, moves, and cancels appointments in its booking system (appointment slots only; no client notes or health details in this demo).
- **Pain:** When the AI receptionist confirms a booking, reschedule, or cancellation, the salon does not know whether the calendar state actually matches what the agent claimed and told the client until the client arrives at reception.
- **Constraint:** No live booking-platform API credentials, no client notes or health details in the demo, zero runtime AI budget (`0 USD`), and a human must approve any customer-facing message or calendar correction.
- **Opportunity:** Run a read-only, deterministic post-action calendar truth check after every `BOOK`, `RESCHEDULE`, or `CANCEL` claim.
- **Buyer number:** `0` unsafe silent booking misses per audited booking claim while keeping at least `8/10` (`80%`) clean bookings quiet.

## Confirmed map
True trigger: **Client initiates a booking, reschedule, or cancellation request via phone or WhatsApp (or via their own personal assistant).**
1. Receptionist AI interprets the request and calls the salon booking system (manual receptionists previously checked slot, salonian, duration, and old slot by hand).
2. Booking system updates (or fails to update) the salon calendar.
3. AI receptionist states a confirmation (`claim` + `told_customer`) to the client.
4. **Booking Truth Check** compares `claim` against `business` rules, `calendar_before`, and `calendar_after`.
5. Receptionist / `Fernhill salon manager` investigates any `ALERT` before the client arrives.

Failure modes along this map:
1. **Booking missing or stuck tentative:** Agent says it booked, but the slot is absent or left as `TENTATIVE` (`BOOKING_MISSING`).
2. **Slot, service, salonian, duration, or client-told mismatch:** Wrong time, wrong treatment duration, wrong stylist, or `told_customer` differs from `claim` (`START_MISMATCH`, `SERVICE_MISMATCH`, `RESOURCE_MISMATCH`, `DURATION_MISMATCH`, `TOLD_MISMATCH`, `PAST_START`, `URGENT_DELAYED`).
3. **Double booking:** New slot overlaps an active (`CONFIRMED` or `TENTATIVE`) slot for the same stylist (`DOUBLE_BOOKED`).
4. **Reschedule old-slot failure:** Move succeeds without releasing the old slot (`OLD_SLOT_NOT_RELEASED`), or drops the old slot early when `keep_old_until_confirmed` is `true` and the new slot failed (`OLD_SLOT_RELEASED_EARLY`).
5. **Failed cancel or collateral edit:** Cancel leaves the slot active (`CANCEL_NOT_APPLIED`), or another client's slot is altered/added/deleted (`COLLATERAL_CHANGE`).

## Opportunities
| Candidate opportunity | Explainable & reachable | What "works" means | Two killers: (a) one clear right answer? (b) cost of a miss | Impact (1-5) | Feasibility (1-5) | IF |
|---|---|---|---|---:|---:|---:|
| **1. Post-action deterministic calendar truth check** | Yes: pure code diff on structured `claim` + `calendar_before`/`calendar_after` snapshots; zero runtime AI. | `0` unsafe silent misses on discrepancies and `>= 8/10` clean bookings quiet. | (a) Yes, exact closed rules against calendar state. (b) High, missed slot or double booking causes lost appointment and client trust. | `4` | `4` | `16` |
| **2. Transcript-vs-claim semantic check** | Partially: requires reading free-text client transcripts and salon rules. | Catches when the agent's structured `claim` mis-states what the client asked for in chat/voice. | (a) No, phrasing is ambiguous. (b) High privacy/cost risk if client context appears in transcripts. | `3` | `2` | `6` |
| **3. Autonomous calendar repair & client re-messaging** | Reachable technically via write APIs, but unsafe without human review. | Auto-edits slots and texts clients to rebook without reception approval. | (a) No, salonian preference and client urgency require judgment. (b) Very high, wrong cancellation or unapproved text damages trust and care. | `2` | `2` | `4` |

## Sort
- **Do Now:** **1. Post-action deterministic calendar truth check** (`IF = 16`), one right answer per check, zero runtime model cost, read-only, immediately verifiable by code graders.
- **Do Later:** **2. Transcript-vs-claim semantic check** (`IF = 6`; **blocker:** legal counsel review on UK GDPR handling of personal data in transcripts, client consent/disclosure, and a labelled transcript eval set) and **n8n booking-platform webhook wrapper** (**blocker:** read-only booking API adapter and salon staging calendar).
- **Leave It:** **3. Autonomous calendar repair & unapproved client re-messaging** (`IF = 4`), high trust and attendance stakes; stays with a human.

## Human line
Every calendar correction, client phone call, and WhatsApp/SMS confirmation or apology stays strictly with a person (**Fernhill salon manager** and front-desk reception staff). The checker flags discrepancies with closed reason codes and never writes to the calendar or contacts a client because repairing a salon schedule and messaging clients carry direct trust and attendance consequences.
