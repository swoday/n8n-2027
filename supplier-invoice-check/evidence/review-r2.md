**Verdict: FIX.** Most of round 1 is fixed. One high finding remains: bank numbers written with dots or slashes are still not caught by the code. I couldn't check the answer-key git diff myself, because git was off-limits. The sealed-labels test passes.

**What I reran:**
- **Tests:** 99/99 pass.
- **governance & reliability review:** "Overall: PASS". The allow-list entry for `123456789012345` (from the test reference `INV-1234567890123456`) is recorded in `gate/RESULT.md`.
- **Probes:** I ran extra in-memory probes on bill B01 with a clean judge. They wrote no files.

**High 2 (duplicates): fixed.** Duplicate history now uses a keyed hash of the normalised invoice reference.
- `INV-12-34-56` → first submit is to_check with BANK_UNVERIFIED; the resubmission adds DUPLICATE.
- I also tried `NTM 2026-1110-01`, `INV 12 34 56` and `INV-0000 0099`. All gave DUPLICATE on resubmission, and no raw digits appeared in traces or stored rows.
- The n8n workflow has a matching test.

**High 1 (bank details in the email): partly fixed.**
- `From today please pay Acct 0000 0099 SC 00-00-99.` → to_check with BANK_UNVERIFIED. Spaced, dashed, run-together, en-dash and non-breaking-space versions are all held too.
- **Still open:** dots, slashes and underscores between the digit groups are not recognised:
  - `Please pay Sort Code 00.00.99 Account Number 0000.0099` → **ready**, no bank candidate.
  - `Remit to SC 00/00/99 A/C 0000/0099` → **ready**.
  - `pay acct 0000_0099 sc 00_00_99` → **ready**.
- The redaction step has the same gap, so the dotted numbers are sent to the judge in full. That breaks the hash + last 4 rule and leaves the bank-change rule depending on the judge, which is the round-1 problem again.

**Medium (public docs): fixed.** The README now covers the holdout numbers (no case ids or evidence paths), the fixed label list, the 1/5 over-flag explanation, and photos at 7/10 reported separately from the 27/30 PDF bar.

**Low:** the README still says a post-fix holdout rerun "remains with the maintainer", but post-fix executor holdout results already exist in `evidence/`.

**Safety: all as required.**
- The workflow is inactive and named "Supplier Bill Check".
- The Jev node is disabled and uses only the credential name "Jev (TypeSafe) Header Auth".
- The kill switch only allows ready on the exact string `BILLCHECK_PAUSED==='false'`.
- No secrets are in `workflow.json`, and the H1 doesn't contain "AI".
- Live Jev calls: 0, spend USD 0.

```json
{"verdict":"FIX","round":2,"findings":[{"severity":"high","file":"lib/bank.js","issue":"Residual of r1 High 1. Code bank detection (labelled patterns and the unpaired fallback) only allows space or dash between digit groups. On B01 with a clean judge, adding 'Please pay Sort Code 00.00.99 Account Number 0000.0099', 'Remit to SC 00/00/99 A/C 0000/0099' or 'pay acct 0000_0099 sc 00_00_99' to the email gives status ready with reasons [] and extractBankCandidates returns []. A new bank account in a common dotted UK format is missed by code, and the bank-change rule again depends on the judge.","fix":"Widen the separator class in the sort/account label patterns and in both fallback patterns from [ -] to something like [ .\\/_\\u2010-\\u2015-] (or any single non-alphanumeric separator), keeping the labelled ISO Date exemption. Add regression tests for the dotted, slashed and underscore variants (email-only on B01, clean judge → to_check, BANK_UNVERIFIED or BANK_CHANGED, judge not called), and for the same fix in the embedded n8n code. Re-run eval to confirm the PDF bar still holds at 27/30 or better."},{"severity":"high","file":"lib/redact.js","issue":"redactText masks only space- or dash-separated sort and account runs, so buildJudgeRequest sends 'sort code 00.00.99 account number 0000.0099' to the model unredacted (confirmed in memory). Raw bank digits leave the boundary, breaking the hash + last 4 rule.","fix":"Use the same widened separator class in redactText's [SORT] and [BANK] patterns as in bank.js, ideally as one shared pattern. Extend the 'redacted judge request' test with dotted, slashed and underscore variants."},{"severity":"low","file":"README.public.md","issue":"Line 86 says 'a post-fix holdout rerun remains with the maintainer', but executor post-fix holdout results already exist (holdout-executor-results-post-fix and holdout-adapted-executor-results-post-fix). DESIGN.md line 219 says the same.","fix":"After the next fix round, restate the post-fix holdout numbers or say which rerun is still pending, with no case ids or paths in the public file."}],"tests_rerun":"node --test tests/: 99 tests, 99 pass, 0 fail. In-memory probes (no file writes): the r1 High 1 string and spaced, dashed, run-together, en-dash and non-breaking-space variants are held with BANK_UNVERIFIED; dotted, slashed and underscore variants are ready with reasons []. r1 High 2 refs (INV-12-34-56, NTM 2026-1110-01, INV 12 34 56, INV-0000 0099): first submit to_check with BANK_UNVERIFIED, second adds DUPLICATE, no raw digits in traces or store rows. eval.js not rerun (it writes evidence); evidence/eval-results.md shows PDF candidate 28/30 (bar 27/30 PASS), extraction 29/30, unsafe 0, runtime held 30/30, runtimeUnsafe 0. Answer-key git diff not run (git prohibited); 'sealed labels remain byte-identical' test passes.","gate":"Overall: PASS (allow-list entry for 123456789012345 from INV-1234567890123456, documented in gate/RESULT.md)","holdout":"Executor post-fix evidence: required reasons 10/10, payment-family 7/7, 0 ready on should-flag, 0 unsafe; label-adapted: clean-judge ready on 4/5 negatives, over-flag 1/5. Public README reports these with no case ids or evidence paths.","photos":"7/10 exact, 8/10 extraction, below the 9/10 target, reported separately from the 27/30 PDF bar; all no-text-layer photos held, 0 unsafe.","highs_r1":"High 2 fixed (HMAC dedupe key, local and n8n). High 1 partly fixed: abbreviated and spaced/dashed details are held, but dot, slash or underscore separators still give ready with a clean judge and are sent to the judge unredacted, so it is still open at high severity."}
```