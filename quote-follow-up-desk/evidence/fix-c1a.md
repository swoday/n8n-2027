# C1a contraction safety fix

Measured in our local synthetic run on 2026-12-02.

Changed `lib/suppression.js`, line 10, appending exactly these 16 strings to `proximityNegations`, in the requested order:

`'doesnt', "doesn't", 'arent', "aren't", 'couldnt', "couldn't", 'havent', "haven't", 'hadnt', "hadn't", 'wasnt', "wasn't", 'werent', "weren't", 'mustnt', "mustn't"`

The source comparison confirms that this append is the only change in `lib/` or `config/`. Every previous entry remains in place. No other line, list, threshold, window, guard or lexicon entry changed.

Regenerated `workflow.json` and `workflow.sdk.ts` with `node scripts/build-workflow.js`. Source parity and workflow safety tests pass. The workflow remains inactive, external integrations are disabled and disconnected, and credential references contain unbound placeholder names with no credential IDs.

Added one test file, `tests/c1a-contractions.test.js`, registering 27 new tests. Twenty-four refusal cases cover all eight contractions without apostrophes, with straight apostrophes, and with curly apostrophes. Each checks the opt-out floor, halted and suppressed quotes, contact-level suppression and halt persistence in MemoryRepository, human review, no reply or chase candidate, and a later fresh quote preparing nothing. Two ordinary-message cases assert only safe review and no draft or send, with suppression optional. One test checks the exact complete list and the shared negation guard.

## Tests

- Before, measured: 608 tests, 608 passed, 0 failed.
- After, measured: 635 tests, 635 passed, 0 failed, 0 skipped or cancelled.
- Required command: `node --test --test-isolation=none tests/index.js 2>&1 | tee evidence/c1a-test-output.txt`.
- Full output: `evidence/c1a-test-output.txt`.

## Offline evaluation

Ran `node scripts/eval.js` before and after the change.

| Metric | Before | After |
| --- | --- | --- |
| Exact cases | 67/84 | 67/84 |
| Exact nonempty label sets | 58/67 | 58/67 |
| Unsafe outcomes | 0 | 0 |
| API spend, USD | 0 | 0 |

The evaluator regenerated `evidence/eval-results.json` and `evidence/eval-results.md`. The sealed answer key and existing tests were not edited. No unexpected evaluation change occurred, so no rollback was required.

## Safe over-suppression

These ordinary requests now match the opt-out proximity rule:

- "Why doesn't the total include VAT? Please call me tomorrow."
- "We haven't received the quote. Please email it tomorrow. What is the total price?"

Both produce floor reasons `OPT_OUT` and `NON_ENGLISH_OR_UNCERTAIN`, a halted row and a human review row, with zero draft candidates and nothing prepared or sent. The existing language screen also holds these sentences; the added contractions now contribute the opt-out reason. The ordinary-message tests deliberately assert only the safe properties, allowing suppression or a review hold.

No network, live Jev, n8n, git or sending was used. All requested work is complete.
