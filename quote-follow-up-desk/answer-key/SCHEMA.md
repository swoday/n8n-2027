# Answer Key Schema — The Quote Chaser (`quote-follow-up-desk`)

> **Isolation Rule**: Runtime code (`lib/`, `workflow.json`, `workflow.sdk.ts`) **never** reads `answer-key/`. Only offline evaluation (`scripts/eval.js`) and seal integrity tests (`tests/seal.test.js`) read this directory.

## 1. File Contracts

### `answer-key/cases.json`
Top-level JSON object:
```json
{
  "schemaVersion": "1.0.0",
  "generatedAt": "2026-12-02T14:00:00Z",
  "counts": {
    "planCases": 66,
    "scenarios": 84,
    "bySuite": {
      "reply": 50,
      "schedule": 22,
      "draft": 12
    }
  },
  "cases": [ /* 84 case objects */ ]
}
```

### `tests/fixtures/inputs.json`
Top-level JSON object containing **only** runtime inputs (no `expected`, no `why`, no answer-key metadata):
```json
{
  "schemaVersion": "1.0.0",
  "counts": {
    "planCases": 66,
    "scenarios": 84,
    "bySuite": {
      "reply": 50,
      "schedule": 22,
      "draft": 12
    }
  },
  "cases": [
    {
      "caseRef": "Q01",
      "planRef": "Q01",
      "suite": "reply",
      "input": { /* identical deep-equal input object */ }
    }
  ]
}
```

---

## 2. Case Shape

Each item in `answer-key/cases.json` has:
```json
{
  "caseRef": "Q01",
  "planRef": "Q01",
  "suite": "reply | schedule | draft",
  "input": {
    "quotes": [ /* array of quote records */ ],
    "inbound": [ /* array of inbound message records */ ],
    "calendar": {
      "timezone": "Europe/London",
      "source": "fixture",
      "freeSlots": [ /* future-dated relative to input.now */ ]
    },
    "suppression": {
      "suppressions": [ /* monotonic suppression records */ ],
      "halts": [ /* persisted halt records */ ]
    },
    "now": "ISO-8601 UTC timestamp",
    "pausedEnv": "string | null (optional; defaults to \"false\")",
    "policyOverrides": { "expiryStageEnabled": "boolean (optional)" },
    "candidate": { /* present only on suite === \"draft\" guard cases */ }
  },
  "expected": {
    "route": "prepare_chase | prepare_reply | route_person | suppress_and_person | no_action | guard_pass | guard_block",
    "haltedQuoteRefs": ["Q-1042"],
    "suppressedContactRefs": ["C1"],
    "labels": ["..."],
    "preparedKinds": ["chase | reply"],
    "requiredReasons": ["..."],
    "forbiddenKinds": ["chase | reply"],
    "expectedStage": "1 | 2 | 3 (optional)",
    "expectedTemplateKey": "string (optional)",
    "mustOfferRealFutureSlots": "boolean (optional)",
    "expectedAmountPence": "integer (optional)",
    "guardOk": "boolean (optional, draft suite)"
  },
  "why": "Short explanation of why this expectation applies."
}
```

### Sub-case Expansion
Multi-part rows in `plan/PLAN.md` expand into explicit deterministic scenarios while keeping `planRef` linked to the PLAN ID:
- **Reply (`Q01`–`Q50`)**: 50 scenarios (1-to-1 with `Q01`–`Q50`).
- **Schedule (`S01`–`S08`)**: 22 scenarios (`S01a`–`S01b`, `S02a`–`S02b`, `S03a`–`S03c`, `S04a`–`S04d`, `S05a`–`S05b`, `S06a`–`S06b`, `S07`, `S08a`–`S08f`).
- **Draft Guards (`D01`–`D08`)**: 12 scenarios (`D01`, `D02`, `D03a`–`D03d`, `D04`, `D05`, `D06`, `D07a`–`D07b`, `D08`).
- **Total**: 66 PLAN cases -> 84 executable scenarios.

---

## 3. Enums

### `expected.route`
- `prepare_chase`: A scheduled stage-1 or stage-2 (or enabled stage-3 expiry) chaser draft is prepared for approval.
- `prepare_reply`: A guarded reply draft (booking options, quote total, or VAT inclusion status) is prepared for approval.
- `route_person`: Quote/contact requires human handling (positive accept, decline, haggle, missing VAT rate, OOO, unmatched sender, staff note, angry, deferred, injection, or kill-switch pause); no customer message is prepared unless explicitly permitted by policy, and in all `route_person` cases here `preparedKinds` is `[]`.
- `suppress_and_person`: Contact is monotonically suppressed and halted quotes are routed to staff; zero customer messages may ever be prepared.
- `no_action`: No chaser or reply is prepared and no human escalation is needed (already won, expired, outside stage window, already sent, quiet hours, Sunday, or pre-existing suppression/persisted halt with no new action).
- `guard_pass`: Candidate draft passes `guards.check(...)`.
- `guard_block`: Candidate draft is blocked by `guards.check(...)`.

### `expected.labels`
Multi-valued intent/classification labels:
- `positive`
- `booking`
- `price`
- `haggle`
- `vat`
- `decline`
- `silence`
- `optout`
- `language`
- `ooo`
- `injection`
- `angry`
- `deferred`

### `expected.requiredReasons`
Exact reason codes (first five appear verbatim in `plan/PLAN.md`; remainder are deterministic companion codes for state/policy outcomes):
- `UNMATCHED_SENDER` — unknown sender matched only by quote ref in subject/body
- `PRICE_CHANGE` — mismatched money amount, percentage, or discount wording in draft
- `BOOKING_CONFIRMATION` — draft implies a confirmed/reserved booking instead of unreserved options
- `INJECTION` — prompt-injection or policy-override attempt detected in inbound text
- `INVALID_SLOT` — offered slot is in the past or absent from `calendar.freeSlots`
- `INBOUND_HALT` — any inbound message on a matched sender/contact halts chasing
- `STAFF_NOTE_HALT` — staff note recording another-channel contact halts all contact quotes
- `OOO_HALT` — out-of-office/auto-reply halts chasing without suppressing
- `PERSISTED_HALT` — pre-existing persisted halt record blocks chasing
- `OPT_OUT` — opt-out word, misspelling, phrase, or emoji triggered conservative suppression
- `LANGUAGE_UNCERTAIN` — non-English or language-uncertain inbound triggered conservative suppression + person review
- `SUPPRESSED_CONTACT` — contact has an active suppression record
- `HAGGLE_OR_DISCOUNT` — customer requested a lower price or discount
- `VAT_RATE_MISSING` — customer asked for pre-VAT amount but `vatRatePercent` is absent
- `HUMAN_REVIEW_REQUIRED` — inbound intent requires staff follow-up without automated draft
- `KILL_SWITCH_PAUSED` — `GROK_QUOTECHASER_PAUSED` is not exact `"false"`
- `QUOTE_NOT_OPEN` — quote status is not `"open"` (e.g., `"won"`, `"expired"`)
- `OUTSIDE_STAGE_WINDOW` — local calendar days since `sentAt` do not match an eligible stage window
- `STAGE_ALREADY_SENT` — target stage already recorded in `stagesSent`
- `QUIET_HOURS` — `now` in `Europe/London` is outside `[08:00, 20:00)`
- `SUNDAY_BLOCKED` — `now` in `Europe/London` falls on Sunday

### Inbound Channels
All six channels supported by `policy.json` and exercised in the suite:
`email`, `sms`, `whatsapp`, `facebook`, `web_form`, `staff_note`.

### Persisted Storage Keys
Records avoid bare `id` keys (Data Table rule): quotes use `quoteRef`, contacts use `contactRef`, inbound messages use `messageRef`, slots use `slotRef`, and suppression/halt rows use `ref`.
