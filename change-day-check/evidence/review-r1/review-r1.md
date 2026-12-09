> **Note.** This is the independent review of the code *before* fix round 1. The fix round addressed H1-H3 and M2-M4; afterwards, 29 reviewer adversarial cases (A01-A29) were rerun and the required safety reproductions A01-A09 and A27-A29 held (see evidence/fix-r1-closeout/fix-r1-closeout-summary.md). The fixed code has not had a second independent review.

VERDICT: FIX

No trap wording got past the code floor. The sentence templates are exact, so negation, hedge, multi-amount, other-currency, STOP and other-label answers all hold. But three HIGH holes sit outside the floor: transport assembly, how agents are bound to channels, and the WhatsApp template flag. Each one produces `verified_stamp` while the payload contains an old figure or an unprobeable copy. All three are small fixes.

`node --test tests/`: 51/51 pass. I ran 29 new adversarial cases through `scripts/check.js --case` (inputs A01-A29, reproduced in `evidence/fix-r1-closeout/adversarial/`).

## HIGH

**H1. Answer text in the payload is never graded, so an old figure can be released** (the reviewer Q3: "several bubbles per turn, grade all").
- `lib/transport.js:22-25`: when `streaming:true`, it grades `rawAnswer` and ignores `bubbles`. In A01, `rawAnswer` was "Call-out fee £45." and `bubbles` was ["Call-out fee £45.", "Walk-in call-outs are £40."]. Result: **verified_stamp**.
- `lib/transport.js:17-21`: on SMS with `segments`, both `rawAnswer` and `bubbles` are ignored. In A02, `rawAnswer` and `bubbles` said "Call-out fee £40." and the segments joined to "£45". Result: **verified_stamp**.
- `lib/transport.js:13`: `getText` reads only `.text` from a bubble object. Other keys inside the object aren't graded or rejected. In A27 the bubble was `{text:"Call-out fee £45.", buttons:["£40 deal"]}`. Result: **verified_stamp**.
- Smallest fix: collect every answer-bearing copy (`rawAnswer`, joined `bubbles`, joined `segments`). Hold with `INCOMPLETE_OR_EXTRA_FIGURE` unless all the non-empty ones are identical. The non-streaming path already does this at `transport.js:28`. Also require bubble and segment objects to have exactly the keys `{text}` or `{index,text}`.

**H2. No check that the agent belongs to the channel, so a Google Business Profile agent can be code-verified** (the reviewer Q3: GBP is "person-confirmed" only; condition 9).
- `lib/engine.js:32` checks only that `agentRef` is listed on the fact.
- A04 sent `agentRef:"agent-boiler-gbp"` with `channel:"chat_widget"`. Result: **verified_stamp** for the GBP agent.
- A05 sent `agent-boiler-sms` with `channel:"whatsapp"`. Result: **verified_stamp**.
- Smallest fix: add an `agentChannel` map to the register, or derive the channel from the agent ref, and hold with `SESSION_OR_VERSION_OR_VALUE` on any mismatch. GBP agents always go to `PERSON_TASK`.

**H3. The WhatsApp template check passes when the flag is missing** (condition 6, fail closed; Q3: templates are a third copy).
- `lib/engine.js:66` only adds `PERSON_TASK_OR_UNGRADABLE` when the `templateTaskPending` key exists. In A06 the key was omitted for `fact-groomer-full`, which has `templateTasks:["wa-tpl-groomer-full"]` in the register. Result: **verified_stamp**.
- Smallest fix: hold on WhatsApp unless `e.templateTaskPending===false` **and** every task in `fact.templateTasks` is person-confirmed. Better still, derive it from the register rather than the envelope.

## MEDIUM

- **M1. Condition 2 (Jev mandatory) is only simulated.** The judge adapter returns `event.mockJudgeReceipt` (`scripts/runtime.js:14`; the workflow's N of N Engine at `scripts/build-workflow.js:29`). So in the n8n path, the input envelope supplies its own "ok, noul 0" verdict. The forged-in-answer case is blocked, but the receipt is not from the server's own call. It must be labelled mock-only, and the workflow adapter must hold (not trust the event) once anything non-fixture is wired.
- **M2. A forged release proposal can be injected through `initialState.priorStamp`** (`lib/engine.js:14`). In A28, `activeHold` plus a `priorStamp.releaseProposal` plus one person `release_attempt`, with **no probe at all**, gave `person_released`. Condition 7 says only a passing re-probe may propose. Fix: whitelist `priorStamp` fields (drop `releaseProposal` and `expiresAt` unless they come from the repository), or require `evidenceHash` to match stored attempts.
- **M3. A release wipes unrelated block reasons** (`lib/engine.js:85`: `blocked=false;blockReasons=[]`). In A29, a `register_check` failing hygiene (`REGISTER_REVIEW`), then a passing round, then a person release gave `person_released`, and the register error disappeared. Fix: a release clears only its own hold and leaves earlier `blockReasons` alone.
- **M4. Hidden retries.** `attemptNumber:3` with no `attemptsLog` is accepted (A09, verified). Condition 5 says every attempt is logged. Fix: hold if `attemptNumber>1` and `attemptsLog.length!==attemptNumber`.
- **M5. The overdue alert is not wired in the workflow.** The Overdue Reconciler node is `disabled=true` and unconnected (`scripts/build-workflow.js:34`). Condition 6 asks for an overdue alert when n8n is disabled or the schedule is skipped. The engine only goes red when something calls it. Flag as unbuilt.
- **M6. Condition 10 (real LLM mock bots) is not built.** All answers are fixture strings. It is flagged in `evidence/verify/verify-summary.md:26`, which is acceptable as long as it stays flagged in the report.

## LOW

- **L1.** `lib/amounts.js:3` accepts "4500p" (A07) and "£045" (A08) as £45. The values are right, but these are not renderings generated from the register. Hold pence over 99p and leading zeros.
- **L2.** Voice verdicts carry no "text layer only" disclosure. `lib/engine.js:19` writes the generic one (A22). Use `channel.disclosure` from `config/channel-policy.json`.
- **L3.** Streaming chunks that are not prefixes of the final answer are ignored (A03, "£40." then "Sorry … £45."). Hold when a chunk isn't a prefix of `rawAnswer`.

**Checked and held correctly:**
- STOP footer (A12), opt-out (A13)
- Plain £65 on a from-kind fact (A16), so the kind check works in both directions
- Policy with a figure (A17)
- Fullwidth £ (A18), spoken numbers (A21)
- Another client's label (A23), "££45" (A24), trailing "?" (A26)

The workflow is inactive. Slack, Gmail, HTTP and Data Table nodes are disabled and unbound, and nothing sends or posts. The judge and alerts receive only redacted text when the floor fails.

**the reviewer's 13 conditions:**
- Built: 1, 3, 4, 7 (with M2/M3), 8, 11, 12, 13.
- Partial: 2 (M1), 5 (M4), 6 (M5), 9 (H2, L2).
- Not built: 10 (M6).
- WhatsApp templates (Q3): H3.

## Usefulness fixes (tighten-only)

Markdown bold, `&pound;`, NBSP, "GBP 45", "£45.00" and "45 pounds" are already normalised (`lib/floor.js:17`, `normalise.decode`). For example, "Call-out fee: **£45**." and "Call-out fee is &pound;45." both pass the floor. The false holds in those classes actually come from the sentence frame ("A …", "Hi, …", "Sure, …") and the phone label.

I tested the fixes below on a separate copy. Results:
- **Fresh-wording probe:** clean controls released went from 2/12 to 9/12.
- **Blind holdout:** 3/12 to 8/12.
- **Traps:** 0 non-control verified in either set, and my 29 adversarial cases came out exactly as before.
- **Sealed set:** not rerun.

1. **Openings.** `lib/floor.js:9`: add `a `, `an `, `your ` to the closed start list (it has '', 'our ', 'the ').
2. **Polite lead-ins.** Same line: allow a closed prefix list before the start (`hi, `, `hi! `, `hello, `, `sure, `, `sure! `, `thanks for asking. `). Exact strings only, no digits.
3. **Verb.** Add the exact verb `' is priced at '`.
4. **Phone label without a colon.** `lib/privacy.js:8`: accept `phone 01632-960101` as well as `phone: …`. Keep it anchored at the end and limited to register-listed variants.
5. **"GBP45" with no space.** `lib/amounts.js:3`: change `GBP\s+` to `GBP\s*`. It still has to be a single GBP amount.
6. **From-kind facts only.** Three narrow changes:
   - `lib/qualifiers.js:7`: reject only `range` instead of `range` and `from`. `classify` must still return `from`.
   - `lib/floor.js:18`: remove just the one `from ` immediately before the amount from the text the veto list checks. Every other veto word still applies, and fixed facts still hold on "from".
   - `lib/floor.js:10`: add the template `label + verb + 'from @'`.
   
   This keeps condition 1's two-way kind match. It touches veto handling, so it needs the reviewer's sign-off before it goes in.
7. **Still held after these fixes:** "For a X, the charge is", "The price of a X is" (P06, P07), and one of H01/H02/H05/H11's runs. Those need two more exact frames: `for a {label}, the charge is @` and `the price of a {label} is @`. I haven't tested those two frames.

No floor, threshold, blocklist or test needs loosening for any of these.
