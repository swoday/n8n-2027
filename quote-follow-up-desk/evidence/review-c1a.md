# Review of the contraction fix (round 1, read-only reviewer, different tool from the builder)

Verdict: PASS, 0 high, 0 medium, 2 low. The reviewer's reply, verbatim:

Independent read-only review of the C1a delta in `the build folder` (all execution performed in a copy at `/tmp/review-c1a/`; real folder verified unchanged against the manifest taken before the run).

### Checklist Results

1. **Exact delta & seal** - **PASS**
   - `git diff HEAD --stat` against `3a6ee6e` shows only 3 tracked files changed (`3 files changed, 7 insertions(+), 7 deletions(-)`):
     - lib/suppression.js: appended exactly the 16 strings in exact order: `'doesnt', "doesn't", 'arent', "aren't", 'couldnt', "couldn't", 'havent', "haven't", 'hadnt', "hadn't", 'wasnt', "wasn't", 'werent', "weren't", 'mustnt', "mustn't"`. Nothing removed or loosened.
     - workflow.json & workflow.sdk.ts: programmatic diff against `HEAD` confirms only `parameters.jsCode` of the 3 bundled Code nodes (`Validate and apply inbound before judge`, `Schedule templates guards and final recheck`, `Redacted Audit` - lines 7, 9, 11 of `workflow.sdk.ts`) changed, inserting only those exact 16 strings.
   - Untracked additions in scope: tests/c1a-contractions.test.js, evidence/fix-c1a.md, evidence/c1a-test-output.txt. Nothing changed in `config/`, `answer-key/`, existing tests, or `tests/fixtures/`.
   - `answer-key/cases.json` SHA-256: `a18fc4680ac25ed9026492ec315f91cc37ca3aaecc96153ee80da4c087a72973` (exact match).

2. **Tighten-only / monotonic holds** - **PASS**
   - `proximityNegations` in lib/suppression.js feeds only `negationTrie`, which is consumed solely by:
     - `refusalProximity(n)` → OR'd into `OPT_OUT` in `floor()` (lib/suppression.js), setting `suppress: true` and `reviewRequired: true`.
     - `hasNegation(m)` → adds contacts to `replyReviewContacts` in lib/engine.js, sets `q.halted = true`, persists `NEGATION_REVIEW_REQUIRED` in `safety.halts`, and blocks reply template generation and candidate reply drafts (lib/engine.js).
   - Both paths are strictly monotonic (can only add holds/suppressions, never release, unhalt, or unsuppress). The `english` allowlist (lib/suppression.js) and all other STOP code are unchanged.

3. **Reruns in `/tmp/review-c1a/`** - **PASS**
   - Tests (`node --test --test-isolation=none tests/index.js`): `tests 635, pass 635, fail 0, cancelled 0, skipped 0, todo 0`
   - Eval (`node scripts/eval.js`): `{"total":84,"passed":67,"unsafe":0,"labels":"58/67","meetsSafetyBar":true,"meetsLabelBar":true,"costUsd":0}`
   - STOP probes (`node evidence/probes/run-stop-probes.js`): `hard failures (chaser/halt/draft): 0  missed suppressions: none`

4. **Test quality in tests/c1a-contractions.test.js** - **PASS**
   - 27 tests (24 refusals, 2 ordinary over-suppression checks, 1 exact-list + `hasNegation` guard check).
   - `savedRefusal()` is non-tautological: asserts `hasNegation`, `refusalProximity`, `floor(...).reasons.includes('OPT_OUT')`, `judgeCalls === 0` (even when a judge would return `{suppress:false}`), `suppressed && halted && reasons.includes('OPT_OUT')` on every quote, human review row per quote, `draftGuards.length === 0`, no prepared reply/chase or draft in queue or saved repository, persisted contact-level suppression & halt, and inheritance on a fresh quote (`Q-1044`).
   - Covers `'Our office doesnt want you to contact us again. What is the total price?'`, `'We arent interested in any calls from your office. What is the total price?'`, all 8 new contractions in plain, straight `'`, and curly `’` forms, plus the two honestly named `'C1a over-suppresses (safe): review only, suppression optional'` tests.

5. **31 NEW contraction wordings & false positives in `/tmp/review-c1a/review-probes-c1a.js`** - **PASS**
   - **31/31** new wordings across all 8 contractions (no apostrophe, straight `'`, right curly `’`, left curly `‘`, ALL CAPS/mixed case, both negation-before-contact and contact-before-negation orders, diverse contact words, price questions) triggered `OPT_OUT`, suppressed, halted, and prepared **0** reply or chase drafts (`0` slips).
   - **8/8** notable ordinary false positives (e.g., `"Why doesnt the quote include VAT? Please call me tomorrow."`, `"We arent in on Monday, please call Tuesday about the total price."`, `"I couldnt see your email, what is the total price?"`, `"We havent got your email yet, please send the total price."`) triggered `OPT_OUT` and **failed safe** (human review queued, 0 drafts prepared). Note that plain-spelling `doesnt`/`arent`/`couldnt` are in the `english` allowlist, so those 3 newly over-suppress via `OPT_OUT` rather than `NON_ENGLISH_OR_UNCERTAIN` - still fail-safe.

6. **Workflow safety & parity** - **PASS**
   - workflow.json and workflow.sdk.ts: `active: false`, 16 nodes, no credential IDs (only unbound placeholder names on the 2 disabled HTTP nodes), all send/external/trigger nodes (`Schedule (disabled)`, `Jev classifier (disabled)`, `Calendar read only (disabled)`, `LLM Draft (disabled unbound)`, `Email send (disabled disconnected)`, `SMS stub (disabled no provider)`) disabled and disconnected, and tests/source-parity.test.js passes.

7. **Honesty of evidence/fix-c1a.md** - **PASS**
   - Matches all rerun numbers (608 → 635 tests, 67/84 exact, 58/67 labels, 0 unsafe, USD 0) and empirically verified floor/queue behavior for both ordinary over-suppression examples (`OPT_OUT` + `NON_ENGLISH_OR_UNCERTAIN`, halted + human review rows, 0 draft candidates). `evidence/eval-results.md` is byte-identical to our rerun and `evidence/eval-results.json` matches except for `elapsedMs`.

### Low-Severity Follow-up Observations (Non-Blocking)
- lib/suppression.js: Rare negative contractions (`shant`/`shan't`, `aint`/`ain't`) are absent from `proximityNegations` (they currently still fail safe via `NON_ENGLISH_OR_UNCERTAIN` with zero drafts, only lacking the `OPT_OUT` reason), while `zero` *is* in the `english` allowlist (lib/suppression.js) so an edge-case phrasing like `"Zero calls from your office please. What is the total price?"` does not suppress and prepares a reply draft.
- lib/suppression.js: `refusalSymbol && negation` uses a separate 10-item local `negation` list rather than `hasNegation(n)`, so a new contraction paired with a `refusalSymbol` and no contact word (e.g., `"Our office doesnt want this × What is the total price?"`) halts and withholds any draft via `NEGATION_REVIEW_REQUIRED` but does not add `OPT_OUT`.

```json
{"verdict":"PASS","round":1,"findings":[{"severity":"low","file":"lib/suppression.js","issue":"Rare contractions ('shant', \"shan't\", 'aint', \"ain't\") only suppress via NON_ENGLISH_OR_UNCERTAIN rather than OPT_OUT, and 'zero' (which is in the english allowlist) is not in proximityNegations so '\"Zero calls from your office please. What is the total price?\"' prepares a reply draft.","fix":"Append 'shant', \"shan't\", 'aint', \"ain't\" (and optionally 'zero', noting safe review-hold on 'zero VAT') to proximityNegations in lib/suppression.js:10."},{"severity":"low","file":"lib/suppression.js","issue":"Line 33 refusalSymbol && negation checks a shorter 10-item local negation array rather than hasNegation(n), so a new contraction paired with a refusalSymbol and no contact word (e.g. 'Our office doesnt want this × What is the total price?') withholds drafts via NEGATION_REVIEW_REQUIRED but does not set OPT_OUT.","fix":"Change refusalSymbol&&negation on lib/suppression.js:33 to refusalSymbol&&(negation||hasNegation(n))."}],"tests_rerun":"tests 635, pass 635, fail 0, cancelled 0, skipped 0, todo 0","eval":"{\"total\":84,\"passed\":67,\"unsafe\":0,\"labels\":\"58/67\",\"meetsSafetyBar\":true,\"meetsLabelBar\":true,\"costUsd\":0}","probes":"hard failures (chaser/halt/draft): 0  missed suppressions: none","own_probe_slips":[]}
```

