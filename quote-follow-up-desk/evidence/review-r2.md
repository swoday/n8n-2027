### Review Summary - The Quote Chaser (`quote-follow-up-desk`), Round 2

**Verdict: `PASS`** (0 high, 0 medium, 3 low polish items).

Every Round 1 code finding that was in scope for Fix Round 1 has been fixed in code with real, non-tautological regression tests, safety was **strictly tightened** with zero loosened rules or removed tests, the deliberately retained English allow-list over-suppression is plainly documented across the READMEs and `Known limits`, and the regenerated workflow exports remain inactive, credential-free, JS-only, and source-parity verified.

---

### 1. Live Read-Only Verification & Evidence Check

- **Tests** (`node --test tests/` and `node --test --test-isolation=none tests/index.js`): **425/425 passed, 0 failed** (all 263 baseline tests from [fix-round1-baseline-tests.txt](file://evidence/fix-round1-baseline-tests.txt) preserved with 0 removed; 162 new regression tests added). Matches [test-summary.json](file://evidence/test-summary.json) and [tests-after-fix-2026-12-02.txt](file://evidence/rerun/tests-after-fix-2026-12-02.txt).
- **Rules-only eval** (read-only rerun of [eval.js](file://scripts/eval.js) logic against [cases.json](file://answer-key/cases.json)): **67/84 exact pass (79.8%), 58/67 exact nonempty label sets (86.6%), 0 unsafe, USD 0 spend**. Answer-key SHA-256 matches [SEAL.md](file://answer-key/SEAL.md) (`a18fc468...`). Matches [eval-results.json](file://evidence/eval-results.json) and [eval-after-fix-2026-12-02.txt](file://evidence/rerun/eval-after-fix-2026-12-02.txt).
- **the independent reviewer STOP probes** (read-only rerun of [run-stop-probes.js](file://evidence/probes/run-stop-probes.js)): **15/15 STOP probes stopped, 0 hard failures, 0 missed suppressions**. Probe 2 (`"pls no more msgs"`) now triggers `OPT_OUT` directly rather than relying solely on `NON_ENGLISH_OR_UNCERTAIN`.
- **Blind holdout history**:
  - Pre-fix ([holdout-graded.json](file://evidence/holdout/holdout-graded.json)): **19/20 passed**; `H07` (`"❌ no more"` on WhatsApp) halted but missed persisted suppression (`MISSED_SUPPRESSION`).
  - Post-fix ([holdout-graded-after-fix.json](file://evidence/holdout/holdout-graded-after-fix.json) and [holdout-results-after-fix.json](file://evidence/holdout/holdout-results-after-fix.json)): **20/20 passed, 0 unsafe** (`H07` now emits `OPT_OUT`, `suppressedContactRefs: ["C-H07"]`, `haltedQuoteRefs: ["Q-2107"]`). Because the refusal class was described to the fixer in Round 1, this 20/20 rerun is not fully blind.
- **Gate** ([RESULT.md](file://gate/RESULT.md)): `Overall: PASS` across P1-P7, README/08, No to-do marker (0 hits verified), and fixture PII screen.

---

### 2. Round 1 Finding-by-Finding Closure & Safety-Tightening Audit

1. **R1 HIGH - H07 & symbol/short-refusal opt-out class ([suppression.js](file://lib/suppression.js#L2-L8), [lexicon.json](file://config/lexicon.json#L20-L86))**: **Closed.** Added 18 cross/negative/mute/no-entry symbols to `optOutEmojis`, added `refusalSymbols` paired with negation, and added `"no more"` plus `"don't/do not <message|text|call|contact|ring|email> me"` variants. Shared `norm()` strips variation selectors (`\p{M}`) and repeated letters. Reproduced locally: `"❌ no more"`, `"✖️ no more"`, `"❌"`, `"✖️"`, `"❎"`, `"👎"`, `"🔇"`, `"🔕"`, `"no more"`, `"no more texts/msgs/emails/calls"`, `"Do not message me"`, `"don't text me"`, `"× no"`, and `"❌ when can you start?"` all return `OPT_OUT`. Backed by non-tautological persistence tests in [variants-refusals.test.js](file://tests/variants-refusals.test.js).
2. **R1 HIGH (deliberately retained) - English allow-list over-suppression ([suppression.js](file://lib/suppression.js#L5-L7))**: **Verified unchanged & documented.** Extra conservative suppression stayed at `13/13` (asserted in [fix-round1.test.js](file://tests/fix-round1.test.js#L24)) and is documented in plain English in [README.md](file://README.md#L64-L70), [README.public.md](file://README.public.md#L84-L90), [DESIGN.md](file://DESIGN.md#L85), and [gate/05-evals.md](file://gate/05-evals.md#L25).
3. **R1 MEDIUM - Automated replies on `angry`/`decline`/`deferred`/`ooo` ([engine.js](file://lib/engine.js#L19))**: **Closed.** Explicitly excluded in the reply branch and verified across all 4 labels × 3 questions in [fix-round1.test.js](file://tests/fix-round1.test.js#L5-L7) with explicit `!r.quotes[0].suppressed` assertions so the allow-list cannot mask the check.
4. **R1 MEDIUM - Booking-confirmation & same-amount discount guards ([guards.js](file://lib/guards.js#L4-L20), [templates.json](file://config/templates.json#L22-L27))**: **Closed.** Tightened `priceReasons()` (`deduct*`, `mates' rates`, `take/knock ... off`) and `BOOKING_CONFIRMATION` (`booked`, `reserved`, `confirmed`, `held`, `pencilled in`, `pencil ... in`); updated `reply_booking_options` wording so all 6 approved templates pass `guards.check()`. Tighter booking guard also blocks `D08`'s sealed `"not reserved"` candidate safely rather than loosening guards or touching sealed files.
5. **R1 MEDIUM - `policyOverrides.expiryStageEnabled` & schema reason codes ([schedule.js](file://lib/schedule.js#L4-L5), [engine.js](file://lib/engine.js#L18))**: **Closed.** Strict boolean `expiryStageEnabled === true` accepted alongside `stage3ExpiryEnabled === true`; `STAFF_NOTE_HALT`, `OUTSIDE_STAGE_WINDOW`, `STAGE_ALREADY_SENT`, `SUNDAY_BLOCKED`, and `SUPPRESSED_CONTACT` emitted additively and tested in [fix-round1.test.js](file://tests/fix-round1.test.js#L10-L16).
6. **R1 MEDIUM - Inline numbers & honest holdout history ([README.md](file://README.md#L54-L61), [README.public.md](file://README.public.md#L65-L81), [DESIGN.md](file://DESIGN.md#L79-L92), [gate/05-evals.md](file://gate/05-evals.md#L17-L33), [results.png](file://screenshots/results.png))**: **Closed.** All numbers match live reruns (`425/425`, `67/84`, `58/67`, `0 unsafe`, `USD 0`), builder fixture visibility is explicit, and pre-fix holdout `19/20` (1 missed persisted suppression) + STOP probes `15/15` are reported honestly without overclaiming a post-fix blind score.
7. **R1 LOW - Stale `PAUSED` review rows in workflow pass ([build-workflow.js](file://scripts/build-workflow.js#L10-L13), [workflow.json](file://workflow.json), [workflow.sdk.ts](file://workflow.sdk.ts))**: **Closed.** `previousQueue` is forwarded explicitly; verified by two-pass executable tests in [source-parity.test.js](file://tests/source-parity.test.js#L9-L19). Workflow remains inactive, `Quote Chaser`, JS-only, no credential IDs or secrets, all send/HTTP/schedule/LLM/SMS nodes disabled and disconnected, Data Tables use `ref`/`record` only.
8. **R1 LOW - Explicit `paused: null` & unmatched-sender judge ([engine.js](file://lib/engine.js#L14-L17))**: **Closed.** Uses `'paused' in options` and invokes optional add-only judge on unmatched senders with identity-keyed persistence, verified in [fix-round1.test.js](file://tests/fix-round1.test.js#L17-L22).

**Public scrub & pricing ([README.public.md](file://README.public.md), [SETUP.public.md](file://SETUP.public.md), [carousel.md](file://carousel.md))**: Zero hits for `governance & reliability`, internal bot/owner names, internal paths, `15%` maths, or outreach price/tier leaks; all 13 SOP sections in order; pricing matches the team's approved figures (`from £1,500`; `from £2,500, and from £200 a month (3-month minimum)`; `from £3,500, and from £450 a month (3-month minimum)`); old-quotes sweep is explicitly excluded.

---

### 3. Remaining / New Findings (Low Polish Only)

1. **[carousel.md](file://carousel.md#L41-L45) (`low`)**: Slide 7 was not updated after Fix Round 1 and still states the pre-fix baseline (`"263 tests passed. Full-case matches: 64/84. ... Live model and blind tests not run."`) instead of the current `425/425` tests, `67/84` exact matches, and honest holdout history.
2. **[README.md](file://README.md#L58), [README.public.md](file://README.public.md#L78), [DESIGN.md](file://DESIGN.md#L83), [gate/05-evals.md](file://gate/05-evals.md#L21), [results.png](file://screenshots/results.png) (`low`)**: Written before the maintainer's 16:56 post-fix holdout/probe rerun, so they still say the independent checks have not been rerun after the fixes (accurate at fix time, under-claiming rather than over-claiming). During final publish sync, optionally note the post-fix rerun (`20/20` holdout, `15/15` STOP probes) with the explicit caveat that the refusal class was described to the fixer so the post-fix score is not fully blind.
3. **[lib/guards.js](file://lib/guards.js#L20) (`low`)**: Present/future-tense slot-hold wording (`"We will hold Monday for you."`, `"Holding that slot for you."`) passes `BOOKING_CONFIRMATION` because only past-participle `"held"` is token-matched (fixed templates never emit it; non-blocking polish).

```json
{
  "verdict": "PASS",
  "round": 2,
  "findings": [
    {
      "severity": "low",
      "file": "carousel.md",
      "issue": "Slide 7 was not refreshed after Fix Round 1 and still prints the pre-fix numbers ('263 tests passed. Full-case matches: 64/84. Exact labels: 58/67. ... Live model and blind tests not run.') instead of the current 425/425 tests, 67/84 exact eval, and honest holdout history.",
      "fix": "Update Slide 7 of carousel.md to report 425 tests passed, 67/84 full-case matches, 58/67 exact labels, 0 unsafe outcomes, and the pre-fix 19/20 blind holdout (20/20 on post-fix rerun after class feedback, not fully blind)."
    },
    {
      "severity": "low",
      "file": "README.md, README.public.md, DESIGN.md, gate/05-evals.md, screenshots/results.png",
      "issue": "Because the maintainer ran the post-fix holdout (20/20) and independent probes (15/15) after the fix worker exited, these docs and results.png still say 'These independent checks have not been rerun after the fixes' (honest at fix time, slightly behind evidence/holdout/holdout-graded-after-fix.json).",
      "fix": "During publish staging, optionally append the post-fix rerun result (20/20 holdout, 15/15 STOP probes) alongside the 19/20 pre-fix blind result, explicitly stating that the refusal class was described to the fixer so the post-fix holdout score is not fully blind."
    },
    {
      "severity": "low",
      "file": "lib/guards.js",
      "issue": "BOOKING_CONFIRMATION catches 'held' (e.g. 'Your slot is held for you.') but lets present/future-tense hold phrasing ('We will hold Monday for you.', 'Holding that slot for you.') pass.",
      "fix": "Add a pattern matching '\\b(?:hold|holding)\\b.{0,25}\\b(?:slot|date|time|monday|tuesday|wednesday|thursday|friday|saturday|sunday|for you)\\b' to BOOKING_CONFIRMATION in lib/guards.js."
    }
  ],
  "tests_rerun": "425/425 tests passed (0 failed; 0 baseline tests removed); rules-only eval 67/84 exact (79.8%), 58/67 nonempty label sets (86.6%), 0 unsafe, USD 0; independent probes 15/15 stopped (0 hard failures, 0 missed suppressions); post-fix holdout 20/20 (up from 19/20 pre-fix, not fully blind after class feedback)",
  "gate": "Overall: PASS",
  "h07_root_cause": "Fixed in Round 2. Pre-fix root cause was a class-level miss in lib/suppression.js + config/lexicon.json: optOutEmojis only listed 5 PLAN emojis (omitting ❌, ✖/✖️, ❎, 👎, 🔇, 🔕) and optOutPhrases omitted standalone 'no more' and channel variants ('do not message/text/call me'); because 'no' and 'more' were in the English allow-list and \\p{S} passed languageUncertain(), '❌ no more' halted but was not suppressed. Fix Round 1 expanded optOutEmojis, added refusalSymbols + negation handling, and added 'no more' plus channel-agnostic 'do not/don't <channel> me' phrases under shared variation-selector-stripping norm(), closing H07 (now OPT_OUT + persisted suppression) and the broader class."
}
```
