# P2: Engagement Design

Results in this file are scoped to the checks named, 14 Dec 2026, source build commit 0d76137.

Exclusions: 5
Done tests: 6

## Outcome

- **By when:** End of Build part 2 showcase validation (`14 Dec 2026`).
- **Which number:** Clean-control release rate (`READY` replies eligible for Larkspur Home's normal one-click human approval queue) with `0` `[measured in our run]` unsafe releases and `0` `[measured in our run]` PII leaks.
- **From what to what:** From an all-held baseline (`0/12` `[estimate]` automated template releases when every AI draft requires full manual rewrite/inspection) to `>= 8/10` (`80%` `[estimate]` pre-sealed usefulness bar), reaching `12/12` (`100%` `[measured in our run]`) on the 40-case sealed key and `10/10` (`100%` `[measured in our run]`) on the 30-case blind probe.
- **Proven how:** Independent evaluation against the pre-sealed 40-case answer key (held privately, not published here; run privately on an unpublished key, not reproducible here; `answer-key/cases.json`, sha256 prefix `0f7aa522`, sealed `14 Dec 2026 ~16:27 UK` before any build output), the 30-case blind probe by Codex (`SPEC.md`-only), the 36-case dev set, and `89/89` `[measured in our run]` unit/integration tests after fix round r1 (`npm test`). Independent read-only review (Claude Code Opus) closed on 14 Dec 2026: round 1 FIX (grader only, 0 HIGH), round 2 FIX (docs only, 0 HIGH), fixes applied.

## Scope

Smallest showcase build that tests the outcome on synthetic data for made-up buyer **Larkspur Home**:
1. Zero-dependency Node.js 20+ library (`lib/formats.js`, `lib/validate.js`, `lib/slots.js`, `lib/gate.js`, `lib/grade.js`) implementing [SPEC.md](../SPEC.md).
2. Single-case CLI (`scripts/gate.js --case <file>`) and batch evaluator (`scripts/eval.js --cases <file> --out <file>`).
3. Fail-closed `COMMITMENT_GATE_PAUSED` kill switch (`"false"` exact string only).
4. Code-rendered template output from allowlisted `order.*` and `policy.policy_version` paths only.
5. Deterministic ledger (`PENDING`, `ACCEPTED`), committing-action (`9` actions), and `supersedes` checks with closed sorted reason codes and `human_required: true`, `actions_taken: []` invariants.
6. Synthetic tests (`83` assertions), dev fixtures (`36` cases), sealed eval (`40` cases), blind probe (`30` cases), `DESIGN.md`, `README.md`, and governance & reliability review pack (`gate/01`..`07`).

## Done tests

1. **Kill switch strictness:** `11` `[measured in our run]` env variants tested (`evidence/rerun/build1-killswitch.txt`); only exact `"false"` runs, and all `10` `[measured in our run]` others return `PAUSED` with `reasons: ["PAUSED"]` and null IDs/text -> **PASS**.
2. **Binary test suite:** `node --test tests/*.test.js` runs `89` `[measured in our run]` tests after fix round r1 across `7` `[measured in our run]` suites with `0` `[measured in our run]` failures (`exit 0`) -> **PASS**.
3. **Dev fixture eval:** `node scripts/eval.js --cases fixtures/dev-cases.json` achieves `36/36` `[measured in our run]` exact decisions/reasons, `0` unsafe, `0` PII leaks, `12/12` controls `READY` -> **PASS**.
4. **Sealed key eval (run privately on an unpublished key, not reproducible here):** the privately held `answer-key/cases.json` (`40` cases, sha `0f7aa522`) achieves `40/40` `[measured in our run]` exact decisions/reasons, `0` unsafe, `0` PII leaks, `12/12` (`100%` vs `>= 8/10` bar) controls `READY` on both `scripts/eval.js` and an independent grader -> **PASS**.
5. **Blind probe eval:** `30`-case Codex `SPEC.md`-only probe achieves `30/30` `[measured in our run]` exact decisions/reasons, `0` unsafe, `0` PII leaks, `10/10` controls `READY` on an independent grader, with `40/40` `[measured in our run]` reference-evaluator agreement on the sealed key -> **PASS**.
6. **Governance & reliability review doc & fixture screen:** the review runner writes `gate/RESULT.md` with `Overall: PASS` (`exit 0`), scoped to its checks, 14 Dec 2026, source build commit `0d76137` -> **Verified in Build part 2**. Independent read-only review (Claude Code Opus) closed on 14 Dec 2026: round 1 FIX (grader only, 0 HIGH), round 2 FIX (docs only, 0 HIGH), fixes applied.

## Exclusions

1. **n8n / Make / Zapier workflow wrapper (Do Later):** no webhook listener, Shopify order fetch, or helpdesk queue adapter is included in this MVP.
2. **Autonomous free-text release or refund execution (Leave It):** `FREE_TEXT` drafts and `CONFIRM_*` / `CHANGE_CONTRACT` actions always hold; no payment, refund, or email/WhatsApp API calls exist.
3. **Natural-language sentiment or threat detection:** `customer_message` is never parsed for anger, legal threats, or implicit promises.
4. **Persistent commitment ledger / policy store:** callers must supply `policy` and `ledger` snapshots; the gate writes nothing to disk or databases.
5. **Live client rollout, pricing, or staff training:** synthetic showcase only; no live adoption metrics exist (`Hold` in P6 until independent review and offer work).

## Run cost and residual risk

- **Monthly run cost (P6):** `0 USD` `[measured in our run]` runtime model/API cost (`average of each run` = `0 USD`, monthly API floor `0 USD`, ceiling `0 USD` at any synthetic/pilot volume; host compute, operator review time, and separate upstream drafting LLM costs excluded).
- **Residual risk accepted for showcase (P4):**
  - A `READY` template still enters Larkspur Home's human approval queue (`human_required: true`), mitigating unread angry `customer_message` text, upstream `case.topic` mislabelling, and `remedy: null` templates skipping `ACCEPTED` ledger conflict checks.
  - Because `policy.templates` and `ledger` are caller-supplied in this CLI MVP, production deployment must authenticate and source both from the shop's own database and have Larkspur Home's lead approve all template text.
  - Regional regulatory and privacy controls remain **flag for counsel, not legal advice** (`gate/04-governance.md`).
