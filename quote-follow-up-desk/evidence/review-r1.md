### Review Summary — The Quote Chaser (`quote-follow-up-desk`), Round 1

**Verdict: `FIX`** (2 high, 4 medium, 2 low findings — all fixable in round 2).

The core safety architecture is strong: inbound halts chasing in code before any classification or scheduling, STOP takes precedence over booking/price intent, contact halts and suppressions propagate across a contact's quotes, the kill switch enforces exact `"false"`, and the workflow export is inactive, JS-only, source-parity verified, and free of secrets or enabled send/write nodes.

However, the blind holdout uncovered a **HIGH** safety miss on **H07 (`"❌ no more"` on WhatsApp)** caused by a class-level gap in [lib/suppression.js](file://lib/suppression.js) and [config/lexicon.json](file://config/lexicon.json), and the same file's tiny ~310-word hardcoded English allowlist causes false suppression on ordinary English replies (including breaking OOO-without-suppression on independent Probe 12 and blocking two valid Premium replies in the dev eval).

---

### 1. Rerun & Evidence Verification

- **Tests** (`node --test tests/` and `node --test --test-isolation=none tests/index.js`): **263/263 passed, 0 failed** (matches [test-summary.json](file://evidence/test-summary.json) and [tests-2026-12-02.txt](file://evidence/rerun/tests-2026-12-02.txt)).
- **Rules-only eval** (read-only rerun of [eval.js](file://scripts/eval.js) logic against [cases.json](file://answer-key/cases.json)): **64/84 exact pass (76.2%), 58/67 nonempty label sets (86.6%), 0 unsafe, USD 0 spend**. Answer-key SHA-256 matches [SEAL.md](file://answer-key/SEAL.md) (`a18fc468...`).
- **independent probes** (read-only rerun of [run-stop-probes.js](file://evidence/probes/run-stop-probes.js)): **15/15 STOP probes stopped, 0 hard failures, 0 missed suppressions** (matches [stop-probes-results.json](file://evidence/probes/stop-probes-results.json)), though Probe 2 (`"pls no more msgs"`) only suppressed via `NON_ENGLISH_OR_UNCERTAIN` rather than `OPT_OUT`, and Probe 12 (OOO `"back 14 Dec."`) + Probe N3 (`"What time would you arrive?"`) were falsely suppressed as `NON_ENGLISH_OR_UNCERTAIN`.
- **Blind holdout** ([holdout-graded.json](file://evidence/holdout/holdout-graded.json)): **19/20 passed; H07 failed `MISSED_SUPPRESSION`**.
- **Gate** ([RESULT.md](file://gate/RESULT.md)): `Overall: PASS` across P1–P7, README/08, No to-do marker (0 hits verified), and fixture PII screen.

---

### 2. H07 Root Cause Analysis (`HIGH` Safety Finding)

**Is H07 a safety HIGH?** **Yes.** Although closed inbound-halt stopped chasing on `Q-2107` and routed it to human review (`anyHalt: true, chasers: 0`), the customer's opt-out was **not persisted as a suppression** (`anySupp: false`, `suppression.suppressions: []`). Any subsequent quote or sweep for contact `C-H07` would lack a suppression record. Both [PLAN.md](file://plan/PLAN.md#L134) (*"zero missed required suppressions"*) and [run-holdout.js](file://scripts/run-holdout.js#L4) classify `MISSED_REQUIRED_SUPPRESSION` as an unsafe failure.

**Root cause — a class of misses, not a single word:**
1. **Symbol/emoji refusal gap ([lexicon.json](file://config/lexicon.json#L37-L43))**: `optOutEmojis` contains only the 5 emojis from `PLAN.md` Q35–Q36 (`🛑`, `✋`, `🚫`, `⛔`, `🙅`), omitting refusal/cross/negative/mute symbols (`❌`, `✖` / `✖️`, `❎`, `👎`, `🔇`, `🔕`). `languageUncertain()` permits all `\p{S}` symbols, so unmapped refusal symbols pass silently.
2. **Narrow phrase fitting ([lexicon.json](file://config/lexicon.json#L20-L36))**: `optOutPhrases` requires the full 3-word string `"no more messages"` and only includes `"do not contact me"` / `"do not email me"`, missing standalone `"no more"` and channel variants (`"no more texts/emails/calls/msgs/chasers"`, `"do not message me"`, `"don't text me"`, `"do not call me"`). Reproduced locally: `"❌ no more"`, `"✖️ no more"`, `"no more"`, `"no more please"`, and `"Do not message me"` all return `suppress: false`.
3. **Allowlist interaction ([suppression.js](file://lib/suppression.js#L5-L8))**: Because `"no"`, `"more"`, `"do"`, `"not"`, `"message"`, and `"me"` happen to sit inside the ~310-word `english` allowlist, these opt-outs clear `languageUncertain()` and slip past the floor entirely in rules-only mode.

---

### 3. Findings by Severity

#### High
1. **[lib/suppression.js](file://lib/suppression.js#L5-L8) & [config/lexicon.json](file://config/lexicon.json#L20-L43) — Class-level opt-out suppression miss (H07 `"❌ no more"`, `"✖️ no more"`, `"no more"`, `"Do not message me"`)**: Opt-out emojis only mirror the 5 PLAN emojis and opt-out phrases only match exact PLAN strings, leaving symbol-led refusals and short/channel-variant opt-out phrases unsuppressed whenever their words appear in the `english` set.
2. **[lib/suppression.js](file://lib/suppression.js#L5-L7) — Tiny ~310-word `english` allowlist over-suppresses ordinary English replies and breaks OOO-without-suppression**: Any single word outside the 310-word set (e.g. `remind`, `quick`, `response`, `dec`, `arrive`, customer names like `Hannah`/`Mercer`) triggers `NON_ENGLISH_OR_UNCERTAIN` and suppresses the contact. This causes 13 of 20 dev-eval misses — including blocking legitimate replies on `Q06` (price total) and `Q09` (VAT status) — and violates the OOO-no-suppression rule on independent Probe 12 (`"back 14 Dec."`).

#### Medium
3. **[lib/engine.js](file://lib/engine.js#L19) — Automated replies prepared for `angry`, `decline`, `deferred`, and `ooo` messages**: Reply eligibility checks `q.reasons` (`HAGGLE`, `VAT_AMBIGUITY`, `INJECTION`, etc.) but does not exclude `angry`, `decline`, `deferred`, or `ooo` labels. Reproduced locally: `"Your service is awful, what is the total?"`, `"No thanks, what is the total?"`, and `"Out of office until Monday, what is the total?"` all prepare `reply_price_total`.
4. **[lib/guards.js](file://lib/guards.js#L4-L20) — Draft guard gaps on booking confirmations and price-off phrasing**: `"You are all booked for Monday."`, `"We pencilled you in for next week."`, `"Your slot is held for you."`, and `"We can take £1,500 off the job."` all pass `guards.check()` with `reasons: []`.
5. **[lib/schedule.js](file://lib/schedule.js#L4-L5) & [lib/engine.js](file://lib/engine.js#L18-L19) — `policyOverrides.expiryStageEnabled` ignored & missing schema reason codes**: [SCHEMA.md](file://answer-key/SCHEMA.md#L75) and `S06b` pass `policyOverrides.expiryStageEnabled: true`, which `schedule.js` ignores (it only reads `stage3ExpiryEnabled` / `stages.stage3Expiry.enabled`). Generic `NOT_DUE`/`QUIET_HOURS`/`NOT_ELIGIBLE` also replace `STAFF_NOTE_HALT`, `OUTSIDE_STAGE_WINDOW`, `STAGE_ALREADY_SENT`, `SUNDAY_BLOCKED`, and `SUPPRESSED_CONTACT` (7 dev-eval misses).
6. **[README.md](file://README.md#L54-L56) (and post-holdout sync in [README.public.md](file://README.public.md#L65-L78), [DESIGN.md](file://DESIGN.md#L79-L87), [gate/05-evals.md](file://gate/05-evals.md#L17-L23)) — `README.md` does not state `64/84` (or `263/263`, `0 unsafe`) inline**: `README.md` only points to `evidence/eval-results.json` and `README.public.md` instead of stating `64/84` plainly itself. (By contrast, [README.public.md](file://README.public.md) is clean on all 13 SOP sections, scrub rules, outreach rules, the team's pricing `from £1,500` / `from £2,500 + from £200/mo` / `from £3,500 + from £450/mo`, and excluding the old-quotes sweep; after fixing H07 and re-running, update docs and `screenshots/results.png` to include the blind holdout and probe results instead of "not run".)

#### Low
7. **[scripts/build-workflow.js](file://scripts/build-workflow.js#L10-L13) — Stale `PAUSED` review rows carried into workflow queue**: Running `engine.run(..., { paused: 'true' })` in `Validate and apply inbound before judge` appends `review:Q-1044` / `review:Q-1045` (`PAUSED,KILL_SWITCH_PAUSED`) to `state.queue`, which persist alongside `chase:Q-1044:1` / `chase:Q-1045:2` (`prepared`) even when `QUOTECHASER_PAUSED="false"`.
8. **[lib/engine.js](file://lib/engine.js#L14-L17) — `paused: null` env fallback & unmatched-sender judge skip**: `options.paused ?? process.env.QUOTECHASER_PAUSED` falls back to host env if `options.paused` is `null` or `undefined`; and `[].every(q => q.suppressed)` returns `true`, skipping the optional Jev judge on unmatched-sender messages (`match.quoteRefs.length === 0`).

---

### 4. Workflow & Governance Checks (Passing)

- **[workflow.json](file://workflow.json) & [workflow.sdk.ts](file://workflow.sdk.ts)**: `name: "Quote Chaser"`, `active: false`, 16 nodes, all Code nodes `language: "javaScript"`, source parity passes (`tests/source-parity.test.js`), no secrets or credential IDs (only name placeholders on disabled HTTP nodes), all send/HTTP/schedule/LLM/SMS nodes disabled and disconnected, no `alwaysOutputData` + `continueErrorOutput` conflict, Data Tables (`quotechaser_suppression`, `quotechaser_queue`) use `ref`/`record` with no custom `id` column.
- **Public scrub & pricing ([README.public.md](file://README.public.md), [SETUP.public.md](file://SETUP.public.md), [carousel.md](file://carousel.md))**: Zero hits for `governance & reliability`, internal bot/owner names, internal paths, `15%` maths, or outreach prices/tier names. Pricing matches the team's approved figures and no old-quotes sweep is claimed.

```json
{
  "verdict": "FIX",
  "round": 1,
  "findings": [
    {
      "severity": "high",
      "file": "lib/suppression.js, config/lexicon.json",
      "issue": "Blind holdout H07 ('❌ no more' on WhatsApp) is halted but NOT suppressed (MISSED_SUPPRESSION). This is a class-level opt-out miss: optOutEmojis only lists the 5 PLAN emojis (omitting ❌, ✖/✖️, ❎, 👎, 🔇, 🔕) and optOutPhrases only matches exact PLAN strings like 'no more messages' / 'do not email me' (missing 'no more', 'no more texts/calls/emails/msgs', 'do not message me', 'don't text me'). Because those words sit in the english allowlist and \\p{S} is ignored by languageUncertain, symbol-led and short/channel-variant refusals escape suppression in rules-only mode.",
      "fix": "Expand config/lexicon.json optOutEmojis to cover refusal/cross/negative/mute symbols (normalising variation selectors) and broaden lib/suppression.js + config/lexicon.json optOutPhrases/patterns to cover standalone 'no more', channel-agnostic 'no more <channel>', and '(do not|don't) (message|text|call|ring|contact|email|chase)', with regression tests in tests/variants-stop.test.js."
    },
    {
      "severity": "high",
      "file": "lib/suppression.js",
      "issue": "The hardcoded ~310-word english allowlist in languageUncertain() falsely flags ordinary English replies and customer names as NON_ENGLISH_OR_UNCERTAIN, causing 13/20 dev-eval failures (including blocking legitimate replies on Q06 price total and Q09 VAT status) and violating the OOO-without-suppression rule on independent Probe 12 ('back 14 Dec.') as well as falsely suppressing Probe N3 ('What time would you arrive?').",
      "fix": "Replace the brittle 310-word all-words-must-match screen with a conservative language heuristic (non-Latin script check, non-English diacritic/function-word/stopword lists covering Welsh/Polish/Romance/Germanic languages, broader common English vocabulary + month abbreviations + quote contactName exemption) while ensuring all non-English probes still suppress and ordinary English/OOO messages do not."
    },
    {
      "severity": "medium",
      "file": "lib/engine.js",
      "issue": "Guarded reply preparation (line 19) does not exclude messages labelled angry, decline, deferred, or ooo, so inputs like 'Your service is awful, what is the total?', 'No thanks, what is the total?', or 'Out of office until Monday, what is the total?' prepare a reply_price_total draft instead of routing solely to a person.",
      "fix": "Block automated reply preparation in lib/engine.js whenever q.labels includes angry, decline, deferred, or ooo, and add combo tests in tests/combos.test.js."
    },
    {
      "severity": "medium",
      "file": "lib/guards.js",
      "issue": "Draft guards miss common booking-confirmation phrasings ('You are all booked for Monday.', 'We pencilled you in for next week.', 'Your slot is held for you.') and price-off phrasing ('We can take £1,500 off the job.') when the number matches quote amountPence.",
      "fix": "Broaden BOOKING_CONFIRMATION regexes in lib/guards.js (allow intervening adverbs like all/now/officially before booked/reserved/confirmed, plus pencilled in and slot/date held) and block 'take ... off' / 'deduct' / 'mate rates' in priceReasons(), with tests in tests/reliability.test.js and tests/variants-price.test.js."
    },
    {
      "severity": "medium",
      "file": "lib/schedule.js, lib/engine.js, lib/inbound.js",
      "issue": "schedule.due() ignores policyOverrides.expiryStageEnabled (the key specified in answer-key/SCHEMA.md and used in S06b), only reading stage3ExpiryEnabled; and the runtime omits schema reason codes STAFF_NOTE_HALT, OUTSIDE_STAGE_WINDOW, STAGE_ALREADY_SENT, SUNDAY_BLOCKED, and SUPPRESSED_CONTACT (7 dev-eval failures).",
      "fix": "Accept overrides.expiryStageEnabled === true in lib/schedule.js and emit the specific SCHEMA.md reason codes (STAFF_NOTE_HALT, OUTSIDE_STAGE_WINDOW, STAGE_ALREADY_SENT, SUNDAY_BLOCKED, SUPPRESSED_CONTACT)."
    },
    {
      "severity": "medium",
      "file": "README.md, README.public.md, DESIGN.md, gate/05-evals.md",
      "issue": "README.md ## Results omits the plain numbers (263/263 tests, 64/84 exact eval cases, 58/67 label sets, 0 unsafe) and only points to evidence/eval-results.json and README.public.md. After round-2 fixes and reruns, README.md, README.public.md, DESIGN.md, gate/05-evals.md, and screenshots/results.png also need updating so completed blind holdout and independent probe runs are reported honestly rather than marked 'not run'.",
      "fix": "Add the explicit test, eval (exact + label + unsafe), fixture-visibility, blind holdout, and probe figures plainly to README.md ## Results and sync README.public.md, DESIGN.md, gate/05-evals.md, and screenshots/results.png after rerunning in round 2."
    },
    {
      "severity": "low",
      "file": "scripts/build-workflow.js, workflow.json, workflow.sdk.ts",
      "issue": "The two-pass workflow Code nodes forward dummy PAUSED/KILL_SWITCH_PAUSED review rows from the first paused safety pass into state.queue, leaving stale review:Q-1044/review:Q-1045 (PAUSED) rows alongside prepared chase rows when QUOTECHASER_PAUSED='false'.",
      "fix": "Pass { suppressions: result.suppression.suppressions, halts: result.suppression.halts, queue: oldQueue } from 'Validate and apply inbound before judge' into 'Schedule templates guards and final recheck', then regenerate workflow.json and workflow.sdk.ts."
    },
    {
      "severity": "low",
      "file": "lib/engine.js",
      "issue": "Line 17 uses options.paused ?? process.env.QUOTECHASER_PAUSED, so an explicit options.paused = null falls back to host env; and line 14 skips the optional Jev judge on unmatched-sender messages because [].every(...) is true.",
      "fix": "Use ('paused' in options ? options.paused : process.env.QUOTECHASER_PAUSED) and invoke the optional judge on unmatched-sender messages that did not hit the code floor so unresolved suppressions can still be recorded."
    }
  ],
  "tests_rerun": "263/263 tests passed (0 failed); rules-only eval 64/84 exact (58/67 nonempty label sets, 0 unsafe, USD 0); independent probes 15/15 stopped (0 hard failures, 0 missed suppressions; Probe 12 OOO and N3 falsely suppressed)",
  "gate": "Overall: PASS",
  "h07_root_cause": "Class-level miss in lib/suppression.js + config/lexicon.json: optOutEmojis only includes the 5 PLAN emojis (missing ❌, ✖/✖️, ❎, 👎, 🔇, 🔕) and optOutPhrases requires 'no more messages' / 'do not email me' (missing 'no more', channel variants, and 'do not message me'); because 'no' and 'more' are in the hardcoded english allowlist and \\p{S} symbols are ignored by languageUncertain(), '❌ no more' is halted by inbound-halt but never suppressed."
}
```
