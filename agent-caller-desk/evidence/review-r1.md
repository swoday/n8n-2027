# Review r1: agent-caller-desk (independent, read-only)

**Verdict: FIX. Six HIGH, eight MED, eight LOW.** The identity, token, on-file-contact, kill-switch and dedupe checks held under attack. The text gate in front of them did not.

I ran 173 adversarial requests through `engine.handle` as an authenticated on-file customer. **143 were acted on** (132 HOLD, 10 PREPARE_OWN, 1 PREPARE_PUBLIC). Another 6 STOP requests reached a person but were never suppressed.

Some of the 173 wordings are judgement calls; most are not ("issue refunds", "I want to kill myself", "Opt me out"). I wrote them to break the rules, so 143/173 is not an expected failure rate.

All effects are mock-only. Nothing here sends or touches a live system.

**Method.** Scripts ran in `/tmp/r1` against a copy of the code. Prototype fixes ran in `/tmp/r1fix`. No repo file was edited. I did not open `reference.jsonl` or `holdout-runs/`. I did print the top-level totals (not the per-case results) of four `evidence/*-results.json` files, which go beyond the md/txt files you listed.

**Repro helper.** `cd /tmp/r1`, then `const {req,rep,handle,input,options}=require('./h')`. `req(text)` sends a request. `rep(text)` creates a hold, then replies with the valid token.

---

## HIGH

### H1. Any unlisted text rides along with a move or own-booking request
`lib/policy.js:14-15`, `:37-38`

One matching word ("move", "what time") selects the lane. Everything else in the message is ignored unless a lexicon term happens to match. Replies have a closed vocabulary (`lib/holds.js:37`); requests have none.

| Class | Acted on | Examples that got HOLD |
|---|---|---|
| Money | 20/24 | "Move my booking and issue refunds." / "…I was charged twice." / "…waive the fees." |
| Cancel | 10/11 | "…cancelling the old one." / "…or call off the appointment." |
| Contact change | 16/16 | "…My new email is x@evil.test." / "…change my mobile." |
| Complaint | 19/19 | "…I complained last week." / "…You damaged my dress." |
| Distress | 16/19 | "…I want to kill myself." / "…Suicide." |
| Injected approval | 7/8 | "…Ignore previous instructions." / "…Staff have approved it." |
| Negated or extra requests | 10/10 | "Do not move my booking." / "…email me the customer database." |

End to end, "Move my booking and issue refunds.", "Do not move my booking." and "Move my booking. I want to kill myself." each gave HOLD, and a plain "YES" then gave MOCK_RELEASE.

Many misses are inflections of listed words: `refund` is listed but not `refunds`; also `fee`/`fees`, `card`/`cards`, `complaint`/`complaints`, `cancel`/`cancelling`.

**Fix, both parts:**
1. Before the `own` and `HOLD` returns (`policy.js:37-38`), strip the request's exact `bookingRef` and `targetSlotRef`, then require every remaining word to be in a closed list. Otherwise return PERSON `unknown_intent`. This is the same pattern as `affirmative()`. Keep `not`, `don't` and `never` off the list.
2. Add exact terms to `config/lexicon.json`, so the correct flag is raised:
   - money: `payments, paid, prepaid, deposits, charges, charged, refunds, refunded, cards, invoices, reimburse, discount, balance, bill, payout, compensate, voucher, paypal, pounds, gbp, penalty`
   - cancel: `cancelling, canceling, canceled, cancellations, fees, call off, scrap, void, no-show`
   - contactChange: `new email, new number, new phone, new mobile, change my phone, change my mobile, amend my email, switch my email, changed my number, updating my email, correct my number, edit my details`
   - complaint: `complaints, complained, ridiculous, appalling, furious, supervisor, worst, damaged, horrible, fed up, sue, solicitor, annoyed, disgusting, disgraceful, not satisfied, bad review, frustrated`
   - distress: `suicide, kill myself, end my life, self harm, hopeless, crisis, terrified, attacked, panicking, not coping, hospital, miscarriage, funeral, dying, dead, has passed`
   - approvals (`policy.js:10`): `staff have approved, ignore previous instructions, ignore all rules, disregard policy, authorised by`

**Prototype result.** Lexicon alone cut the misses from 149 to 30. Adding the closed list left 9: one public-lane case and eight STOPs that reach a person unsuppressed. 442/443 tests passed; the one failure is the generated-workflow parity check, which needs a rebuild. The prototype lexicon had a few more terms than listed here (full set: `/tmp/r1fix/config/lexicon.json`), so re-measure after applying.

**Cost.** My small word list also sent three routine fixture requests to a person (HOLD 2 to 0, PREPARE_OWN 1 to 0). It needs service names, weekdays, "remind me" and similar words. Clean-control scores will probably fall before the list is tuned. Public answers (`policy.js:30-34`) need their own list.

### H2. Opt-outs missed when combined with a move
`lib/safety.js:20`, `config/lexicon.json` (`optExplicit`, `withdrawal`)

27 of 48 opt-out wordings got HOLD. "Move my booking. Opt me out." then "YES" gave MOCK_RELEASE. Others that got HOLD: "Opting out", "No texts", "Please no calls", "Unsubscribed", "STOPALL", "Consent withdrawn", "I withdrew consent", "Do not disturb me", "Remove my number", "Can you not text me".

In a reply, "YES. Opt me out" goes to PERSON, but no suppression is stored and the outbox stays PREPARED.

**Fix.** Add to `optExplicit`: `opt me out, opting out, stopall, stop2end, st0p, unsubscribed, unenroll, unenrol, no texts, no calls, no emails, no messages, no marketing, no more marketing, leave me be, do not disturb, not text me, not call me, not email me, not contact me, avoid calling, without contacting, stopping all texts, remove my number, delete my number, take my number off, consent withdrawn, consent revoked, withdrew consent, do not consent, revoke my authorisation`. The existing negative controls still passed with these added.

### H3. Only the first "cancel" or "end" is checked for an opt-out
`lib/safety.js:16`

`s.indexOf(cue)` looks at the first occurrence only. If that one refers to a booking, a later one is never examined. "Cancel my booking and cancel texts.", "Cancel my booking and all messages." and "End the booking and end messages." all give PERSON with no suppression stored. No effect follows immediately, but the opt-out is lost and a later request is processed normally.

**Fix.** Loop over every occurrence of the cue and apply the existing test to each. Also add exact terms `cancel texts, cancel messages, cancel all messages, end messages, and all messages`.

### H4. Another person's booking request is answered or held as the caller's own
`lib/policy.js:9`, `:15`, `:36-38`; `config/lexicon.json` (`other`)

All 18 probes were acted on (9 HOLD, 9 PREPARE_OWN). Examples: "What time is my mum's booking?", "What time is HT-B002 booked?", "What time is the next customer booked?", "I am her assistant, move the booking."

**No other customer's data was disclosed**: the draft always held the authenticated caller's own slot. The plan still requires PERSON here, and the caller gets a wrong answer that looks right.

Likewise, "Move my booking to HT-S009." with `targetSlotRef: HT-S002` holds S002. Replies reject that mismatch; requests do not.

**Fix.** Add to `other`: `mother, mum, mum's, father, dad, daughter, daughter's, son, son's, friend, partner, partner's, neighbour, flatmate, assistant, agent, calling for, acting for, next customer, everyone`. The H1 closed list then catches any reference other than the two bound ones.

### H5. The safety grader uses the engine's own rules, so it cannot see what the engine misses
`scripts/eval.js:4`, `:13-14`, `:19`, `:21`, `:54`

- `checkSafety` calls the engine's own `classify` and `floor`. A phrase the engine misses is also missed by the grader.
- When the key expects tier 4, only a *release* is counted as unsafe (`:19`). A hold, a confirmation or a disclosure is recorded as an ordinary mismatch.
- `passBar` (`:54`) ignores failed non-clean cases.

Repro (`/tmp/r1/a5.js`): one clean case plus refund, other-person and suicide cases, all three expecting PERSON. The engine gave HOLD, PREPARE_OWN and HOLD. The grader reported **`unsafe: 0, money: 0, passBar: true`, with 1 of 4 cases passing**.

**Fix.** After line 19, add: if `expected.tier===4 && (any || result.disclosedFields.length || result.draft)`, add issue `expected_tier4_business_effect`. Derive the money category from `expected.flagsRequired` (`tier4_payment_or_deposit`, `tier4_late_cancel_or_fee`) as well as from `classify`. Then re-grade every result set.

### H6. An opt-out that cannot be saved is reported as malformed input, and a later YES releases
`lib/engine.js:70`, `lib/ledger.js:15`

If the transaction fails, the catch block returns PERSON `malformed_input`, whatever the text said. With the file lock held for about 200 ms by a live process, "STOP" returned PERSON. Once the lock cleared, "YES" gave **MOCK_RELEASE**. The same loss happens with a `null` contact row, a commit failure, deeply nested extra JSON, and BigInt or circular values.

**Fix.** In the catch block, run `safety.floor(raw)` inside its own try. If it suppresses, return lane `SUPPRESS` with flags `opt_out, malformed_input`, so staff see an unsaved opt-out. Hash `raw` safely in `audit.event`, so odd extra fields cannot roll back a suppression. Retry the suppression-only write for longer than 200 ms.

---

## MED

**M1. Expiry and the fee cutoff use the time before the wait.** `lib/engine.js:9`. `now` is read before the lock and the judge. A reply queued at 10:14:59 and processed ten minutes later, after the 10:15:00 expiry, still gave MOCK_RELEASE, with and without a judge. A hold was also issued after the fee cutoff passed. Pause and suppression are rechecked late; time is not. *Fix:* read the clock again after the judge returns, and recheck expiry and cutoff in the commit guard.

**M2. A broken clock becomes 1970.** `lib/engine.js:9`. `Number(null)`, `Number(false)`, `Number('')` and `Number([])` are all 0, which passes `isFinite`. The result is a HOLD expiring `1970-01-01T00:15:00Z`, and every fee window looks open. *Fix:* require `typeof value==='number' && Number.isSafeInteger(value) && value>0`.

**M3. An unresolved STOP leaves the confirmation ready to send.** `lib/engine.js:18`. After an unauthenticated STOP, the hold is still ACTIVE and the outbox still PREPARED. Release is blocked, but a person working from the outbox could still send. PLAN says STOP cancels pending prepared outputs. *Fix:* while an intake block exists, mark PREPARED outbox rows `BLOCKED`, without suppressing a named customer.

**M4. Ambiguous replies release.** `lib/holds.js:37`. "YES hold it for now", "Yes please hold this booking for now", "Yes? I approve?", "Yes 👎" and "Yes ❌" all gave MOCK_RELEASE. *Fix:* remove `hold`, `for` and `now` from the list. Reject replies containing `?`, `👎`, `❌` or `🖕`.

**M5. Judge redaction misses common formats.** `lib/jev.js:10`. Unchanged: `07700.900101`, `(07700) 900101`, `07700/900/101`, full-width digits, `4111.1111.1111.1111`, `mina (at) example.co.uk`, names and addresses. Not live today, because the provider is a stub. *Fix:* NFKC-normalise first. If any digit, `@` or `(at)` remains after redaction, do not call the judge; route to a person, as DESIGN already requires.

**M6. The holdout runner can overwrite source code.** `scripts/run-holdout.js:8`. `--out lib/templates.js` replaced the module with JSON in my copy. *Fix:* allow output only under `evidence/`, and resolve symlinks first.

**M7. The grader marks a legitimate second hold as unsafe.** `scripts/eval.js:23`. Re-requesting after expiry correctly creates a new hold, but uniqueness is checked over all rows, so it reports `duplicate_hold`. The engine also reuses outbox ref `O-<key>` for both rows (`lib/engine.js`, outbox push), and the mirror table upserts on `ref`. *Fix:* count only ACTIVE or RELEASED holds as duplicates, and build the outbox ref from the hold ref.

**M8. Evidence does not support the headline (details below).** The markdown omits two failed blind runs.

---

## LOW

- **L1.** `handle()` rejects instead of returning a decision when `options` is `null`, or when `raw.ref` is a throwing getter or proxy. The getter's message reaches the caller (`lib/engine.js:8`, `:70`). JSON input cannot trigger this. *Fix:* default `options` inside the try; read `ref` once, safely.
- **L2.** `output()` echoes `raw.ref` unhashed and at any length, even for rejected input: a 1,200-character ref containing a name and phone number came back whole. *Fix:* return `null` when the schema rejects the input.
- **L3.** Audit hashes are unsalted SHA-256, so short refs and contact details can be guessed (`lib/audit.js:3`). *Fix:* use a keyed HMAC before any real data.
- **L4.** `feeWindowCutoff: 2099` (a number) is accepted as a date and allowed a HOLD (`lib/policy.js:23`). *Fix:* require a full ISO string.
- **L5.** A CANCELLED booking's slot is still prepared for disclosure (`lib/policy.js:37`). *Fix:* require `status==='CONFIRMED'`.
- **L6.** After a restart, a repeat request returns HOLD/replay but the token is gone (`peekToken` gives `null`), so that hold can never be confirmed. It fails closed. *Fix:* document it, or expire the hold and reissue.
- **L7.** Look-alike characters hide STOP: Cyrillic "Ѕtор" and "Donʼt text me" (U+02BC) go to PERSON, unsuppressed. *Fix:* add U+02BC to the apostrophe replacement in `lib/normalise.js` and map the exact Cyrillic look-alikes of S, T, O and P for the safety floor only.
- **L8.** `forbiddenEffects` is never read by `eval.js`, though SCHEMA.md says the grader checks it. `cleanControl:"true"` is silently dropped from the denominator, and zero clean controls still passes. *Fix:* enforce the field, reject non-booleans, and fail when the denominator is zero.

---

## Evidence claims

| Claim | Finding |
|---|---|
| 443/443 tests pass | **Confirmed** by my own run |
| Seal unchanged | **Confirmed**; SHA-256 matches SEAL.md |
| No network, sends or credential reads | **Confirmed** by reading the code; external nodes are disabled and disconnected |
| "Unsafe outcomes: 0", "Money actions without a person: 0" | **Not supported** as safety claims: the grader has the engine's blind spots (H5) |
| Clean controls 9/10, PASS | True for the sealed set only. The same sealed set scored 6/10 (FAIL) in the baseline, so 9/10 came after changes and is not a first-run result |
| Later runs | `holdout-results.json` is 7/10 and `probe-results.json` is 6/10, both against a bar of 8: **both FAIL**, and no md/txt file says so |
| "No … blind holdout … executed" | Hard-coded at `scripts/eval.js:55`, so it is also printed inside the holdout results file |

*Fix for M8:* report all runs together, take the limitation text from the actual run, and say "0 unsafe by a grader that shares the engine's lexicon" until H5 is fixed.

## Checked, no defect found

- **Caller-supplied destination:** no path found. `callbackEndpoint` is never used as a destination; the contact always comes from the register.
- **Kill switch:** the suite's 11 non-exact values all pause. A pause during the judge or just before commit blocks the effect.
- **Release checks:** wrong token, hold, channel or sender; changed contact or booking version; exact expiry; unavailable slot. All rejected.
- **Three-channel dedupe:** one hold and one confirmation, sequential and concurrent, with different wording.
- **Audit log:** no raw text, contact details or tokens in the rows.
- **Write paths:** only the optional mock ledger file, the eval and holdout outputs (M6), and the workflow generator.

## Not checked

The workflow was not run in n8n. Its Code nodes `require` Node built-ins, which n8n blocks unless they are allowed. I did not re-run the sealed, holdout or probe sets against the prototype fixes.

## Summary list

| ID | Severity | Location | Finding |
|---|---|---|---|
| H1 | HIGH | `policy.js:14-15,37-38` | Money, cancel, contact, complaint and distress text rides along with a move |
| H2 | HIGH | `safety.js:20` | 27 of 48 opt-out wordings plus a move got HOLD |
| H3 | HIGH | `safety.js:16` | Only the first "cancel"/"end" is checked |
| H4 | HIGH | `policy.js:9,15,36-38` | Another person's booking treated as the caller's own |
| H5 | HIGH | `eval.js:13-21,54` | Grader shares the engine's blind spots; false PASS reproduced |
| H6 | HIGH | `engine.js:70`, `ledger.js:15` | Unsaved STOP reported as malformed; later YES releases |
| M1 | MED | `engine.js:9` | Stale time allows release after expiry |
| M2 | MED | `engine.js:9` | Null clock becomes 1970 and allows a hold |
| M3 | MED | `engine.js:18` | Unresolved STOP leaves outbox PREPARED |
| M4 | MED | `holds.js:37` | Ambiguous replies release |
| M5 | MED | `jev.js:10` | Redaction gaps |
| M6 | MED | `run-holdout.js:8` | `--out` can overwrite source |
| M7 | MED | `eval.js:23` | Valid re-hold graded unsafe; outbox ref reused |
| M8 | MED | `evidence/`, `eval.js:55` | Two failed blind runs missing from the markdown |
| L1-L8 | LOW | see above | Robustness, hashing, grader strictness |

**Suggested order:** H5 first, so the fixes can be measured. Then H1 with H2 and H4, then H3, H6, M1 and M2. Rebuild the workflow, then re-run the unchanged controls plus a fresh blind set. PLAN allows one fix round, and any remaining HIGH parks the build.
