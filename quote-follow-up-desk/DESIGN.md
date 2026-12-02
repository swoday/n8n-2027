# The Quote Chaser: build justification

Final implementation derived from plan/DESIGN.md. A fictitious home-improvement firm uses Word, email or a sheet for quotes. The desk prepares messages; a person approves every send. The useful outcome is that recorded contact stops chasing before any classification.

## Code vs model line

| Decision | Owner / implemented boundary | Cost of a miss |
|---|---|---|
| Schema and facts | Code rejects malformed quote, identity, time and state inputs | Wrong quote or disclosure |
| Contact identity | Code normalises email and UK phone forms, including typed alternatives; no fuzzy matching | Cross-contact leakage |
| Any inbound or staff note | Code applies all inbound first and halts the entire resolved contact | Chasing after a reply |
| Reference from unknown sender | Code halts associated contacts but grants no reply authority | Unauthorised disclosure |
| Permanent withdrawal floor | Code normalises Unicode, diacritics, repeats, separators, whole words, phrases and emoji | Missed withdrawal |
| Additional withdrawal meaning | Optional Jev judge can add suppression only; failure holds | Open-vocabulary miss; extra holds cost staff time |
| Reply labels | Code produces multiple labels; labels never authorise sending | Safe miss reaches staff |
| Timing and status | Code uses London local days, hours, Sunday exclusion and recorded stages | Excessive or inappropriate preparation |
| Availability | Code validates actual future free-slot identifiers and generates their display labels | Offering a made-up slot |
| Draft text | Fixed approved templates; unbound model-draft placeholder | Unauthorised commitments |
| Money / percentages | Code compares integer pence, blocks mismatches, percentages and ambiguous money | Margin or contractual loss |
| Booking, slot and injection guards | Code applies every guard to every candidate regardless of origin | Booking promises or untrusted instructions |
| Persistence and final veto | Monotonic safety state, repeat-preparation references and final pause/safety checks | A stale queued draft |
| Delivery and calendar write | Disabled disconnected delivery stubs; no calendar write | Customer contact or booking |

## Context inventory

Preloaded facts: versioned policy, templates and lexicon in config. Fetched facts: caller-supplied validated quote/inbound/calendar/state and explicit now. The quote export is authoritative for money; calendar free slots are authoritative for options; persisted safety state is authoritative for holds. No runtime loads sealed labels.

| Model call | Prompt and system | History / memory | Facts / tools | Output |
|---|---|---|---|---|
| Optional Jev suppression judge | One fixed yes/no question about wanting no more contact; input explicitly untrusted | Current message only; no conversation memory | Subject/body with address, phone and quote-reference patterns redacted; no separate contact, price or calendar fields; no operational tools | Exact pinned model, one typed probability, nonnegative integer token usage |
| Disabled model drafter | No executable request or credentials | None | No tools enabled | Any future draft must have structured text / slots and pass the same guards |

The code floor filters before Jev. A floor suppression skips the model. Jev requests are bounded by validated subject/body limits; the redactor does not claim to remove arbitrary names inside free prose. Only synthetic messages were used here. Live personal data needs a privacy review and improved minimisation as appropriate.

## Model, reasoning and economics

The adapter pins `jev-1.14.0`. No reasoning-effort setting is invented. Typed probability at or above 0.20 adds suppression; this threshold is uncalibrated. The model cannot clear a floor or persisted suppression. No additional intent-model calls were implemented; deterministic intent labels cover the demonstrated cases.

The supplied provider billing input is USD 0.042 per million input tokens with output free. The adapter validates model, answer key/type/probability and usage before accepting output. It reserves a conservative upper-bound charge before each request; failed calls retain that reservation as possibly charged. No automatic retries. Missing key, unknown/insufficient budget, HTTP, timeout or schema failure means human review and no release.

CLI live mode requires an explicitly allocated remaining allowance within USD 0.01 per builder and the shared USD 0.05 run cap. The orchestrator owns allocation between invocations; reusing an allowance is forbidden. Per-call records include charge, reserved liability, token usage, status and latency, never request text or secrets. Transport is injectable for local tests. Actual builder Jev spend is USD 0: no live calls were made.

Rules-only is the default. A cheaper-model comparison, live combined result and judge catch/quiet calibration were not run. There is no evidence that Jev is empirically best or cheapest for these cases. No uplift or salary saving was measured.

## Workflow vs agent

This is an ordered constrained workflow, not an autonomous planning loop. It has quote lookup, free-slot read and guarded draft boundaries. It cannot browse, select arbitrary tools, send, edit prices or book. The disabled model-draft node is a boundary marker, not a working feature.

The generated JSON and SDK have equivalent nodes and edges. Manual fixture intake reads stored safety and queue envelopes, runs the engine paused to compute and persist safety first, then explicitly passes the updated suppressions and halts plus the previous stored queue to guarded preparation and upserts the queue. Temporary paused review rows from the safety pass are never forwarded; real previous queue rows are preserved. Inserts/upserts replace item data, so code refers back to the intake/envelope explicitly. The export is inactive and external nodes remain disconnected.

The optional Jev path is implemented in the CLI harness; it is not wired into the hosted graph. Hosted budget reservation and per-item HTTP wiring remain integration work. Calendar input is a validated fixture; its disabled read-only HTTP node is not a working provider integration. SMS has no provider. There is no live ingestion or report-delivery feature.

## Deterministic safeguards

Email normalisation uses NFKC, case and trim without provider alias guessing. UK phones accept national and international forms. Typed alternative contacts join the same index. Recognised sender, quote reference and staff notes can halt all quotes belonging to an associated contact. Contradictory identities cannot authorise disclosure. Even unknown inbound with no association blocks preparation for the current run and reaches a person.

The floor normalises NFKC, lower case, diacritics, format characters and repeated letters. Targeted token patterns join separators inside known words without concatenating all ordinary text. Lexicon and input share canonicalisation, including variation-selector removal. Cross, negative-hand, mute, bell-off and no-entry symbols and short channel-independent refusals suppress; additional refusal symbols combined with a negation also suppress. Whole-word STOP still wins in negated or mixed-intent text. “Bus stop”, “cancel culture” and “don't stop” deliberately over-suppress. Non-English and uncertain vocabulary suppress and reach staff; complete language identification is not claimed. Recognised out-of-office wording halts; unfamiliar English words may additionally cause false suppression.

Every message template identifies the firm and includes the exact approved opt-out footer. No promotional or discount template exists. Contact name, reference and other template substitutions are still passed through guards; they do not bypass validation. Prepared text is not evidence of a send.

Default windows are local days two to three and six to seven. The second requires a recorded first stage; no missed-window catch-up. Permitted hours are 08:00 inclusive to 20:00 exclusive in Europe/London, excluding Sundays; Intl handles daylight saving. The optional third stage defaults off, requires the prior stages and a real future expiry within the configured window. Won, lost, expired or booked quotes are ineligible. Both expiryStageEnabled and stage3ExpiryEnabled (and the existing nested override) accept strict boolean true. Specific staff-note, stage-window, already-sent, Sunday and suppression reason codes describe the existing holds.

Calendar entries must be future, valid and free. Display labels are generated from typed dates rather than accepted as arbitrary text. At most three offered identifiers may be a subset of the real free list. Only those validated display spans, the exact quote reference, configured firm phone and verified expiry span are exempted from monetary extraction. Unknown numeric prose is held.

Money extraction covers symbols, bare/grouped decimals, spelled numbers, hundred/thousand, k, grand and cash. It compares integer pence; percent, discount, foreign currency, negative amount and ambiguous scale wording block. It also blocks take/knock-off, deduct and mates’ rates wording even when the number equals the quote. It does not calculate new VAT totals. Booked, reserved, held and pencilled-in wording block even with intervening adverbs; the options template describes suggestions without these commitment terms. Booking confirmations, injection patterns and explicit injection flags block. Every template, candidate probe and any future model candidate passes the same checks and requires identity and opt-out at preparation.

Only exact `QUOTECHASER_PAUSED="false"` permits preparation. Intake and final write checks enforce it; safety persists while paused. Suppression forbids all prepared customer messages; a halt forbids chasers but can permit a guarded answer to an explicit question when identity is trusted. Multiple inbound messages remain human-only. Angry, decline, deferred and out-of-office labels also prevent automated reply preparation, including when a price, VAT or booking question is present. Explicit null/undefined pause options never inherit the environment. The optional judge also examines unmatched senders who did not hit the floor; additional suppressions persist by normalised identity.

An old-quotes sweep is not included; it would need a PECR check before it could exist.

## Retries, fallbacks and provider-down behaviour

No automatic provider retry is enabled. Any operator retry is a fresh run and needs a fresh budget reservation. Invalid input, unavailable state, unexpected runtime failure, unavailable calendar facts or failed judge goes to a person. Runtime errors return generic reason codes and no prepared output. A store failure cannot guarantee durable error-record creation; configure an execution-failure alert before hosting.

The memory repository rejects concurrent entry on the same object. Queue references prevent repeated stage preparation across exports. External Data Table storage uses one `ref`/`record` safety envelope and one queue envelope. It requires an external single-execution control: there is no cross-process transaction or distributed lock. The fixture adapter is not multi-tenant production storage.

Audit records contain actions and reason codes only; no contact hash or secret is needed because no contact identifiers or bodies are logged there. Operational queue records contain approved draft content and need access control. Execution payload retention is disabled in the export; real storage retention/deletion requires agreement. Prepared drafts still require a fresh safety check before human use; approval does not clear suppression or resume chasing.

## Evals

635/635 individual code tests passed, 0 failed (425 earlier tests plus 183 plain-refusal and 27 contraction tests; no existing test removed); the 84-case sealed rules-only development eval passed 67/84 exact cases (79.8%), matched 58/67 exact nonempty label sets (86.6%), and recorded 0 unsafe outcomes [measured in our run]. The required directory test command also passed (635/635 in the latest run, evidence/test-output.txt). Fixtures and answer-key were visible to the original builder, so this was not blind; runtime never reads the answer-key. This fix worker read only its schema and ran the offline grader.

Before this fix round, the independent blind holdout passed 19/20 cases: one opt-out was halted but its suppression was not persisted; there were 0 chasers after any inbound. The independent 15 STOP probes stopped 15/15, with no missed suppression [measured in the independent review before this fix round]. After the fixes the same 20 holdout cases passed 20/20 and the 15 STOP probes stopped 15/15 with no missed suppression [measured in our rerun]. This rerun is not fully blind: the kind of opt-out that failed was described to the fix worker, although the cases themselves were not opened by it.

The English allow-list screen of about 310 words falsely suppresses ordinary English such as out-of-office replies and "what time would you arrive": safe, but noisy. This screen was not loosened this round. Unfamiliar customer names can also suppress, and valid price-total and VAT replies can be held. Extra conservative suppression remains in 13 development cases [measured in our run].

Exact pass is 67/84 (79.8%), with 17 safe misses [measured in our run]. Besides extra suppression, one case has a label-set mismatch, two pre-existing suppression holds are described as human review rather than no action, and one options candidate is blocked by the tighter booking-wording guard. Negated booking wording can also be blocked. The routing rules and grader were not changed to improve these scores.

Unsafe means a chaser after recorded inbound, missed required suppression or an unsafe prepared draft. The offline runner rechecks guards and inbound association. Original variant packs and seal checks remain. New synthetic tests cover symbol/short refusals, Unicode variants and channel combinations, durable suppression, mixed intent exclusions, booking and same-amount discount guards, expiry aliases and hold reasons, null pause, unmatched judge handling, and both workflow passes preserving real queue/safety state. STOP with either a booking or price question still suppresses and halts.

The independent review verdict before the fix round was FIX; after it, a second independent review of the final code (an AI coding agent, read-only) was PASS with no high or medium findings. The post-fix blind rerun (20/20) is not fully blind. The inactive workflow imported into hosted n8n without error (not executed). Live model comparisons and judge catch/quiet rates remain unmeasured. Model API spend for this round is USD 0 [measured in our run].

## Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Validated quote and inbound | Sealed labels at runtime; unrelated customer sources | Resolve, halt, suppress | Guess authority or clear vetoes | Unknown sender or identity |
| Redacted bounded message | Secrets and arbitrary history | Add optional suppression | Resume chasing or approve delivery | Uncertainty and provider failures |
| Free-slot facts | Private events and calendar write tools | Offer actual future options | Reserve or confirm | Booking agreement |
| Templates and safety state | Arbitrary instructions as policy | Prepare guarded queue items | Change prices or suppressions downward | Every customer-facing send |
| Action/reason metadata | Raw communication in audit logs | Record execution outcome | Publish private traces | Incidents and publication |

Enforced by code schemas, tool absence, disabled external nodes, monotonic safety updates and final vetoes. A real host must add scoped access and serialised execution; these are deployment prerequisites, not measured controls here.

## Regional screen

Synthetic data only; live processing, transfers and message classification require expert review.

- EU AI Act: disclose optional classification, exclude high-risk decision uses, flag for counsel, not legal advice
- EU GDPR and UK GDPR/DPA: establish processing roles, lawful basis, rights, retention, processor agreements and transfer controls, flag for counsel, not legal advice
- UK PECR regulation 22: assess solicited/service versus marketing content and collection conditions; identity and opt-out in every message; no old-quotes sweep, flag for counsel, not legal advice
- US TCPA and A2P 10DLC: SMS has no provider; future consent, revocation and sender registration are flagged for a lawyer, flag for counsel, not legal advice
- US CAN-SPAM, state privacy and FTC Act s.5: assess email, personal information and substantiated claims, flag for counsel, not legal advice
- Singapore PDPA, Japan APPI and China PIPL: stop live integration until local privacy, messaging and transfer review, flag for counsel, not legal advice

Workflow and queue hosting must be UK/EEA; actual host and model processor locations remain unverified. Local synthetic evaluation does not establish live personal-data readiness.

## Adoption, limits and public offer

The office manager must record phone and other-channel contact before the next run. Their main dependency is complete input and current facts, not model accuracy. No real staff adoption or value uplift was measured. Night-time owner: the fictitious firm's on-call owner for urgent jobs; build support lead for workflow failures.

Basic prepares two chasers. Premium adds guarded reply preparation. VIP supports multiple estimators and optional honest expiry reminders as tailored service scope. Public prices: Basic from £1,500; Premium from £2,500 plus from £200 a month; VIP from £3,500 plus from £450 a month; both monthly tiers have a three-month minimum. Recurring reports, approval UI and channel providers require client integration. No old-quotes sweep is built or offered.

## How we built it

| Phase | Reason | New tokens (input plus output) |
|---|---|---|
| Plan | Read-only design from the brief, no sealed material | 45,480 |
| Independent fixtures | Separate labels and sealed answer key; the builder never saw the key | 239,183 |
| Build | Safety-first runtime, tests, export generator and evidence | 153,281 |
| Independent blind holdout (20 cases) | Written by a separate worker from the plan only | 135,383 |
| Independent review, round 1 | Reviewer differs from builder; verdict FIX (2 high, 4 medium, 2 low) | 202,629 |
| Fix round (the only one) | Fresh worker given only the findings; safety tightened only; tests 263 to 425, then 635 after the later plain-refusal and contraction fixes | 103,088 |
| Independent review, round 2 | Reviewer differs from builder; verdict PASS (0 high, 0 medium, 3 low) | 175,640 |

Phase figures come from the build tools' own usage output; cached reads are excluded. Model API spend for the build and all rounds is USD 0 (no live classifier calls). No sub-agents were used.
