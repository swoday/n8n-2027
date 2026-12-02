# C1 plain-English refusal floor fix

All results below use synthetic inputs. Changes only add suppression. No existing test, English vocabulary entry, phrase, guard, threshold, or opt-out rule was removed or relaxed.

## Changes and locations

- `config/lexicon.json:61`: appended all 31 requested refusal phrases and eight curly-apostrophe variants. Existing entries, including duplicates, are retained.
- `lib/suppression.js:4`: added an opt-in decimal-digit suffix to the existing token matcher. The original matcher remains the default. `floor()` uses the suffix only for `optOutWholeWords`, so STOP2, stop9, Unsubscribe1 and multi-digit suffixes now produce `OPT_OUT`. Existing leading/trailing letter boundaries remain; stopwatch/stopping and their digit-suffixed forms gain no opt-out match. Spaced `stop 3` still matches.
- `lib/suppression.js:5`: added a proximity check after the existing `norm()` normalisation. Negation and contact terms match in either order with zero through five intervening word tokens. Multiword contact terms, hyphens, straight/curly apostrophes, case and diacritics are handled. `cant`, already recognised as a negation by the original symbol rule, is also included conservatively.
- `lib/suppression.js:19`: OR-ed the digit-suffix and proximity checks into the existing floor. They can only add `OPT_OUT`; the language uncertainty screen and all existing floor checks remain.
- `tests/c1-plain-refusals.test.js:11`: new shared refusal checks assert the floor reason, halted/suppressed quotes, saved contact-level suppression and halt, person review, no prepared reply/chase in returned or persisted queues, no template candidate, and no judge call. A fresh export adds a previously unseen third quote to check persistence across every quote of the contact.
- `tests/c1-plain-refusals.test.js:43`: all requested phrases, all eight new curly variants, mixed case, SMS digit variants, WhatsApp, email and subject-only refusals, both required refusal-plus-question examples, and invented proximity wording.
- `tests/c1-plain-refusals.test.js:95`: ordinary over-suppression cases explicitly named `over-suppresses (safe)`.
- `tests/c1-plain-refusals.test.js:110`: six unchanged non-refusals, the existing date-question vocabulary hold, and four digit/letter boundary checks.
- `tests/c1-plain-refusals.test.js:136`: explicitly supplied reply candidates also fail the final suppression gate.
- `workflow.json:1` and `workflow.sdk.ts:1`: regenerated with `node scripts/build-workflow.js`. Embedded lexicon/runtime source parity passes. The 16-node workflow remains inactive; HTTP/email integrations remain disabled and disconnected. No credential IDs or secrets are bound; the existing name-only credential placeholders remain unbound.

## Engine, persistence and scope

`lib/engine.js` needed no change. Its existing flow applies the floor before drafting (`:7`), persists suppression by contact before provider/preparation work (`:10` and `:13`), propagates suppression across a contact's quote set (`:16`), excludes suppressed contacts from template replies (`:19`), and checks suppression again for every candidate and against stored state (`:22` and `:24`). Halt and human-review rows remain (`:18`). The new tests exercise these gates with the newly recognised refusals, including questions about price/start dates and an explicitly supplied candidate.

## Tests before and after

- Before: **425/425 passed**, zero failures/skips/cancellations [measured in our run]. Ran the unchanged suite before editing; full output is in `evidence/c1-baseline-test-output.txt`.
- New regression file: **91/91 passed** [measured in our run].
- After: **516/516 passed**, zero failures/skips/cancellations [measured in our run]. This includes all 425 existing tests, sealed-label digest verification, source parity, embedded runtime, inactive workflow, disabled integrations, kill-switch and persistence checks.
- Final command: `node --test --test-isolation=none tests/index.js 2>&1 | tee evidence/c1-test-output.txt` (with shell pipefail enabled). Full real output is saved at that path.

## Evaluation before and after

| Metric | Before (supplied baseline) | After (measured in our run) |
|---|---:|---:|
| Exact case passes | 67/84 | 67/84 |
| Exact nonempty label sets | 58/67 | 58/67 |
| Unsafe outcomes | 0 | 0 |

Ran `node scripts/eval.js` after the final full test run. The exact count did not change; 17 cases still miss the sealed exact expectations. Both safety and label bars pass. Mode: rules-only; provider calls: 0; API spend: USD 0 [measured in our run]. Real reports were regenerated in `evidence/eval-results.json` and `evidence/eval-results.md`. The sealed answer key and fixture inputs were not edited; only the authorised offline grader and existing seal test read the sealed labels. Runtime never reads them.

## Ordinary sentences now over-suppressed

Each sentence below was run and now produces `OPT_OUT`, persists suppression, halts the contact and prepares no reply/chase. Each is ordinary English under the unchanged vocabulary screen (no `NON_ENGLISH_OR_UNCERTAIN` reason), and each has a test named `over-suppresses (safe)`:

- “No need to call before Monday.”
- “The email has no price included.”
- “Can you call if the quote is not ready?”
- “I cannot email until Monday.”
- “No questions; please phone tomorrow.”
- “The quote is not ready; follow up tomorrow.”
- “I never ask for email details.”

This conservative proximity rule does not resolve negation scope or intent. These safe misses go to a person; they do not release a draft.

## Existing limitation and anything not done

“Can you start on the 14th?” still suppresses under the pre-existing English vocabulary screen because its extracted `th` token is not allow-listed. It does **not** gain an `OPT_OUT` reason from this change. The new regression records that existing hold without altering the word list. “Can you start on Monday?” and “What is the total price?” remain unsuppressed and still prepare guarded reply drafts. Stopwatch, stopping, friend and weekend remain unsuppressed.

No engine edit was necessary. No requested implementation or verification step remains outstanding; the date-question vocabulary limitation was deliberately preserved to obey the tighten-only constraint. No live Jev, network, n8n execution, sending or git commands were used. No sealed/blind review directories were opened. Existing tests and fixture inputs were not edited; README, SETUP, DESIGN and gate files were not edited.
