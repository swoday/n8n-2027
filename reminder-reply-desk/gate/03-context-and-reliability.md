# P3: Context, Workflow and Reliability

Retries: yes
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: the made-up salon's owner for urgent client messages; the workflow maintainer for workflow failures

## Code vs model line

This is a bounded workflow, not an autonomous agent. SPEC.md is the behaviour authority. Binary rules and safety checks belong in code; the only eligible model task is recoverable grey-zone intent classification. The following is the implementation contract; passing test evidence is recorded in P5.

| Decision | Code or model choice | Lane and wrong-call consequence |
|---|---|---|
| Booking eligibility, elapsed-time reminders, London DST/quiet hours/cutoff | Code | System for valid inputs; invalid time/input -> safe state with no reminder and human correction |
| Pause | Code before routing and effects | Safe state: HUMAN, no outbound queue; preserve urgent flags and STOP suppression |
| STOP including mixed intent | Code, always wins when unpaused; FIX r8 STOP floor (stop/unsubscribe/cancel/end/quit token) runs before any model on every reply | System suppression and a staff item for every floor match; co-occurring harm also alerts a human; consent failure if missed |
| Possible harm after a service | Code before routine intent | Always a human, urgent; no diagnosis |
| Positive unqualified confirmation | Code evidence required | System local confirmed state only; any disqualifier -> human |
| Clear move/cancel request | Code | System holds or cancel-request proposal; conflicting/third-party input -> human |
| Remaining recoverable intent | Optional Jev typed Choice with frozen threshold | System only if eligible and validated; absent evidence, low probability, malformed output or failure -> human |
| Post-model safety veto | Code | Safe state or human; can only preserve protection/escalate |
| Slot/waitlist selection and fixed text | Code from supplied synthetic snapshots | System draft plan; missing slot/recipient -> human; every customer-facing item requires approval |
| Sending or live database mutation | No capability in MVP | Always a human plus a separately reviewed future integration |
| Acceptance and cost aggregation | Code graders and human review | Safe state: stop release on unsafe grades, missing evidence or unknown usage |

## Context inventory

| Context slot | What the model may see | One source of truth |
|---|---|---|
| System/instructions | Classifier-only instructions, no conversational memory | Versioned Choice builder; SPEC.md meanings encoded in code |
| Current prompt | Bounded reply text as untrusted data; routing criteria | Current synthetic reply input |
| History and memory | None, zero turns | No stores exist |
| Retrieval | None; no key labels, booking history, slots or waitlist | No retrieval path |
| Tools | None callable by model | Adapter owns its one injected provider request |
| Output schema | CONFIRM, RESCHEDULE, CANCEL or HUMAN Choice and validated finite probability | Versioned adapter schema; code owns promotion and veto |
| Threshold and model version | calibrated-1 frozen by the maintainer: confidence strictly above 0.9; safety-2 frozen (harm 0.5, opt-out STOP 0.8, review 0.2, no clear-intent waiver since FIX r8) | config/thresholds.json, config/safety.json; r8 live: evidence/r8-live-sealed.json, evidence/r8/ |
| Actions/calendar | Not sent to model | Local supplied slot/waitlist data only |

The eval harness alone reads labels after input projection; runtime and provider requests never receive sealed answer-key content. Credential is environment-only, used for provider authentication and omitted from logs/artifacts.

## Scenarios and lanes

System lane covers valid eligible schedules, explicit opt-out suppression, clear local booking proposals and approved-template draft plans. Safe-state lane covers pause, invalid schedules, exhausted budget and unusable model output: no outbound queue, no guessed times and a diagnostic. Human lane covers all unknowns, mixed/third-party bookings, questions, hedges and uncertainty; possible harm is urgent. A HUMAN handoff is an accuracy miss unless the key expressly accepts it.

## Failure plan

Retry policy: zero automatic Jev retries. A failed attempt still consumes its measured or reserved budget. Local action plans use stable IDs plus caller-owned processed reply IDs to suppress replay; there is no persistent action store. Implemented provider timeout is 3 seconds, followed by HUMAN; missing key, low confidence, absent calibration, outage, malformed output and budget exhaustion have the same safe fallback. Offline mode never injects a network client, even if a credential is present. Live mode requires the maintainer to provide a verified provider-envelope input-token bound; the builder has no offline basis to invent one.

Reports log case IDs, versions, timestamps, route/urgency/reason, veto, latency, measured/unknown usage and reservation state. Secrets and raw reply text are excluded. Write failures surface; action plans are not described as persisted queues. The shared atomic budget ledger reserves before dispatch, counts attempts, retains unknown-usage reservations and disables further calls for investigation. The exclusive evaluation lock and ledger persist across live phases; tests cover reopening in a second process.

At 2am the assigned made-up salon owner reviews urgent client messages; the workflow maintainer handles workflow failure, pauses processing and preserves the incident trace. These are scenario ownership assignments, not proof of staffed live cover. Front desk processes the safe queue manually until the lead has diagnosed, replayed safely and recorded passing recovery checks.
