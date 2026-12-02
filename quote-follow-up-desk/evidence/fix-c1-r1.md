# C1 R1 safety tightening

All verification used synthetic inputs and offline rules. No existing vocabulary entry, guard, suppression, halt or test was removed or relaxed. The only replacement inside an existing test is the explicitly requested correction of the mis-filed accented sentence. All other test changes append coverage to `tests/c1-plain-refusals.test.js`.

## Findings and changes

| Finding / requirement | File and function | Completed change |
|---|---|---|
| 1, C: contact vocabulary | `lib/suppression.js`, `proximityContacts`, `phraseTrie`, `refusalProximity` | Retained every original entry. Added base, third-person, past/participle and progressive forms for contact, message, text, email, call, ring, phone, chase, follow up, hear from, get in touch, speak, write, send, reply, bother and disturb. Includes irregular rang/rung, heard, got/gotten, spoke/spoken, wrote/written and sent; back-in-touch and hyphenated forms; chasers; sms, whatsapp, voicemail, mail, letter and reminders. |
| 2, B: negation vocabulary | `lib/suppression.js`, `proximityNegations`, `hasNegation` | Appended shouldnt/shouldn't, neednt/needn't, wouldnt/wouldn't, wont/won't, didnt/didn't, isnt/isn't, hasnt/hasn't, nor and without. Retained the original negations, including cant. Uses the same NFKC, lowercase, diacritic, invisible-character and repeated-letter normalisation as the floor, plus consistent straight/curly apostrophe tokenisation. |
| 3, C: numeric stop forms | `lib/suppression.js`, `token`, `floor` | Numeric matching now covers both `optOutWholeWords` and `optOutMisspellings`, using Unicode Number (`\p{N}`) characters after normalisation. Includes STP2, cancle2, unsubscibe2, unsubcribe2, STOP⓿, STOP➁, STOP𝟚 and STOP². Existing ordinary stop matching remains in place. |
| Leading-number decision, C | `lib/suppression.js`, `token` | Added bounded leading numbers too: 2STOP, 2STP, 2cancle and 2STOP2 suppress. Both outer letter/number boundaries remain mandatory. Tests preserve ordinary-word boundaries for 2stopwatch, 2stopping, 2weekend, stopwatch⓿, ⓿friend, 2STOPwatch, 2Unsubscribe1more, friend2, attend2 and 2splendid. These controls gain no OPT_OUT reason; existing uncertainty holds are unaffected. |
| 4: mis-filed test | `tests/c1-plain-refusals.test.js`, original proximity-refusal loop | Replaced “NÓ questions; please PHÓNE tomorrow.” with the genuine refusal “NÉVÉR phóné us again.” The former sentence has its own explicitly named `over-suppresses (safe)` test. |
| 5, D: scan complexity | `lib/suppression.js`, `phraseTrie`, `phraseSpans`, `refusalProximity` | Precomputed phrase tries replace repeated vocabulary scans. Position spans are collected in start order with walks bounded by the longest fixed phrase. A two-pointer sweep compares the negation and contact spans, replacing the nested negation-by-contact scan. Work is linear in message words plus matched spans for this fixed vocabulary. |
| A: proximity distance | `lib/suppression.js`, `refusalProximity` | Widened the maximum from five to eight intervening words, in either order. Tests cover the supplied six-word-distance refusal, the eight-word boundary, multiword contact phrases, and nine-word cases outside the OPT_OUT window. The structural guard still withholds replies beyond that window. |
| B: structural reply guard | `lib/engine.js`, `execute`; `lib/suppression.js`, `hasNegation` | Any listed negation in either subject or body adds a contact-level `NEGATION_REVIEW_REQUIRED` hold before preparation. Every quote for that contact halts and routes to a person. Automatic reply templates are not rendered. Supplied candidates are blocked again at the final preparation gate, including a fresh repository read. The reason persists in contact halts, so later exports and newly introduced quotes also remain held. A judge returning suppress:false cannot remove it. No contact-word condition or proximity limit restricts this guard. |
| E: regression coverage | `tests/c1-plain-refusals.test.js` | Added 45 invented refusal messages, 27 of which also ask price/start questions [measured in our run]. Each uses the existing shared assertions for OPT_OUT, suppression, halt, saved contact state, person review, no reply/chase, no template candidate, no judge call and a later unseen quote. Additional tests cover numeric forms, ordinary-word boundaries, every requested inflection independently of language screening, all structural negations, contact-wide/persisted/candidate/subject holds, safe over-suppression, and adversarial performance. |
| F: generated workflow | `workflow.json`, `workflow.sdk.ts` | Regenerated with `node scripts/build-workflow.js`. Source parity and embedded-runtime checks pass. The generated workflow has 16 nodes in an inactive workflow, with external integrations disabled/disconnected and no credential IDs [measured in our run]. |

`token()` also checks that every required literal letter exists before constructing its Unicode regex. This is an equivalent impossibility check, not a relaxed matcher: a regex containing a required literal cannot match when that literal is absent. It avoids needless first-use regex compilation on adversarial messages. All existing matching guards remain.

## Tests before and after

All figures in this table are measured in this run.

| Suite | Before | After |
|---|---:|---:|
| Complete suite | 516/516 | 608/608 |
| C1 regression file | 91 existing tests | 183/183 |
| Added tests | - | 92 |
| Failures / skips / cancellations | 0 / 0 / 0 | 0 / 0 / 0 |

Baseline output: `evidence/c1-baseline-test-output-r1.txt`. Final command and full real output:

```sh
set -o pipefail
node --test --test-isolation=none tests/index.js 2>&1 | tee evidence/c1-test-output-r1.txt
```

The final suite includes unchanged sealed-label digest, embedded source parity, inactive workflow, disabled integration, kill-switch, guard and persistence checks. The focused run is saved in `evidence/c1-focused-test-output-r1.txt`; an earlier complete verification is in `evidence/c1-dry-run-test-output-r1.txt`.

## Evaluation before and after

Ran `node scripts/eval.js` before editing, after the unrestricted structural guard, after numeric-affix changes, and after final workflow generation/tests. All figures below are measured in this run and agree with the supplied baseline.

| Metric | Before | Full negation guard | Final |
|---|---:|---:|---:|
| Exact cases | 67/84 | 67/84 | 67/84 |
| Exact nonempty label sets | 58/67 | 58/67 | 58/67 |
| Unsafe outcomes | 0 | 0 | 0 |
| Live provider calls / API spend USD | 0 / 0 | 0 / 0 | 0 / 0 |

No guard restriction was necessary. Every per-case pass/fail and every individual graded-check result remains unchanged. Halted quote sets, suppressed contact sets, labels, prepared/forbidden kinds, guard outcomes/reasons, stage, route, template and amount outputs also remain unchanged. The only reason additions are `NEGATION_REVIEW_REQUIRED` on Q12, Q23, Q24, Q25, Q27, Q33, Q43 and Q48; no existing reason was removed. The existing 17 exact misses remain [measured in our run].

Measured baseline outcomes are saved without copying sealed expectations in `evidence/c1-eval-baseline-r1.json`. The initial full-guard comparison is `evidence/c1-eval-full-negation-r1.json`; the final field/check comparison is `evidence/c1-eval-comparison-r1.json`. The authorised grader regenerated `evidence/eval-results.json` and `evidence/eval-results.md`. The answer key and fixture inputs were never edited; only the authorised offline grader/seal tests read sealed labels. Runtime does not read them.

## Performance

The performance test covers a 7,900-byte message with repeated negations followed by repeated contact words, plus 7,960-byte nonmatching messages with a gap in each direction. It measures the proximity scan and full warmed floor separately, asserts results, and requires every sampled call to finish below 25 ms [measured input sizes and enforced test threshold].

In the final full-suite run, the largest observed proximity call was **0.670 ms**, and the largest observed warmed floor call was **9.352 ms** [measured in our run]. Per-message maxima are in `evidence/c1-test-output-r1.txt`.

A separate fresh-process measurement also records the first full floor call, excluding module import: **6.732 ms** for the 7,900-byte matching message. Subsequent gap-message floor calls were **9.207 ms** and **1.013 ms** [measured in our run]. Raw results and measurement scope are in `evidence/c1-performance-r1.json`. These are local timing observations, not a timing guarantee.

## Ordinary wording now suppressed or withheld

These additional ordinary sentences have explicit tests named `over-suppresses (safe)` and persist OPT_OUT with no prepared reply/chase:

- “We neednt have a phone question before Monday.”
- “There shouldnt be an email before the quote is ready.”
- “No questions about the quote today; please speak with the office tomorrow.”
- “The quote is not ready; please send the details tomorrow.”
- “The quote is ready without a reply from our office.”
- “NÓ questions; please PHÓNE tomorrow.” (Already suppressed before; its test is now correctly categorised.)

The original seven ordinary over-suppression cases remain unchanged and pass, as documented in `evidence/fix-c1.md`.

These ordinary messages remain unsuppressed by the floor but now halt for person review under the unrestricted structural guard, including persisted contact-wide reply blocking:

- “No questions; what is the total price?”
- “The quote is not ready. When can you start?”
- “I never ask about the total. What is the price?”
- “I dont have the quote ready; when can you start?”
- “I cannot start on Monday; what is the total price?”
- “We shouldnt start on Monday; what is the total price?”
- “I neednt ask about price; when can you start?”
- “I wouldnt start on Monday; what is the price?”
- “The quote is ready without VAT; what is the total price?”
- “No details about the quote are ready for our team today; email the office tomorrow. What is the total price?” (The negation and contact term exceed the proximity window.)

The apostrophised “I don't have the quote ready; when can you start?” already triggers the unchanged uncertainty floor because of its extracted vocabulary. A separate regression preserves that suppression and also checks the new structural hold; it is not counted as a newly unsuppressed structural-only example. The existing “Can you start on the 14th?” vocabulary hold also remains. Questions without negation such as “Can you start on Monday?” and “What is the total price?” still prepare guarded replies.

## Scope and anything not done

No requested fix or verification remains outstanding. The full negation guard was retained; leading-number stop forms were implemented with boundary controls. Conservative false positives deliberately route to a person and were not relaxed to improve exact scores.

No git, network, live Jev, n8n execution, sending or posting was used. No sealed/blind review directories were opened. No files outside the build folder were written. Only the expressly requested common hard-rules brief was read outside the build folder. README, SETUP, DESIGN, gate, the sealed answer key, fixture inputs and other existing test files were not edited. `config/lexicon.json` required no change; all its prior entries remain intact.
