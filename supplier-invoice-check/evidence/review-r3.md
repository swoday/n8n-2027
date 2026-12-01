I reviewed the fix-r3 work in `supplier-invoice-check` without editing anything. The three r2 phrases are fixed, but my verdict is **FIX**: I found a medium-severity gap next to that class.

**Check 1 – the r2 phrases (fixed).** I added each phrase to the B01 email with a clean judge:
- "Please pay Sort Code 00.00.99 Account Number 0000.0099" → to_check, BANK_CHANGED
- "Remit to SC 00/00/99 A/C 0000/0099" → to_check, BANK_CHANGED
- "pay acct 0000_0099 sc 00_00_99" → to_check, BANK_UNVERIFIED

The judge was never called and no raw digits appeared in the trace, queue row or judge request. 17 more punctuation forms I tried also all went to to_check with the judge not called and no leak. That covers colon, mid-dot, asterisk, comma, backslash, em-dash, non-breaking hyphen, full-width underscore, digits split by spaces or newlines, and a mix of separators. The clean B01 is still ready, with one judge call.

**Check 2 – redaction (holds for this class).** `redactText` turns the r2 phrases into `[SORT]` / `[BANK]`. The judge request contains none of those digit runs.

**The new gap (medium).** If the bank digits are split by words rather than punctuation, the bill is marked ready after a clean judge call, and the judge request contains the raw number fragments:
- "Please pay sort code 00 then 00 then 99, account 0000 then 0099" → ready
- "Account 0000 x 0099 sort 00 x 00 x 99" → ready
- "Account Number: 0000\nCont: 0099" (the number split across a second label) → ready
- "sort code zero zero zero zero nine nine" (spelled out) → ready

I rated this medium rather than high because it isn't the punctuation class you reopened, and the real judge is still asked whether payment details changed. The workflow maintainer may want to treat it as high. It is still a missed bank change if the judge says "no change".

**Check 3 – escalate-only (confirmed).** The safety settings are intact (confidence 0.95, VAT rates 0/5/20, GBP only, live calls off) and the change only adds holds. The new IBAN allow-list entry is documented in `gate/RESULT.md`.

**Check 4 – reruns.**
- I ran `node --test tests/`: 116/116 pass.
- I ran the gate: Overall PASS, with the `00000000000099` allow-list entry documented.
- I did not rerun the eval or holdout scripts or the git diff, because this review was limited to tests and the gate. The figures below come from the evidence files, not my own run:
  - Rules-only PDFs 27/30, 0 unsafe, with B12 failing only on an extra BANK_UNVERIFIED.
  - Blind holdout 10/10 required reasons, 7/7 payment-family, 0 ready on should-flag, 0 unsafe.
  - Label-adapted holdout 0 unsafe, with Q11–Q14 now held as BANK_UNVERIFIED.
- I did not check the photos 7/10 or the answer-key git diff. git commands in this environment also fail with a config error.

**Check 5 – configuration (confirmed).** The workflow is "Supplier Bill Check" with `active=false`, the Jev live setting is `liveEnabled:false`, and I found no secrets (only the synthetic test key).

```json
{"verdict":"FIX","round":3,"findings":[{"severity":"medium","file":"lib/bank.js","issue":"Bank digits split by words rather than punctuation are not detected: 'sort code 00 then 00 then 99, account 0000 then 0099', 'Account 0000 x 0099 sort 00 x 00 x 99', 'Account Number: 0000\\nCont: 0099' and spelled-out 'sort code zero zero zero zero nine nine' in the B01 email all reach ready with a clean judge, and the 2- and 4-digit fragments reach the judge request unredacted. Adjacent to the r2 punctuation class, which is fixed.","fix":"Escalate-only: in the email body or subject, any sort-code/account/acct/a-c/IBAN/bank-details label that does not resolve to exactly one verified pair matching the PDF adds BANK_UNVERIFIED (judge skipped). Redact 2-4 digit groups within ~40 characters after such a label before building the judge request. Add these four probes to the core and workflow tests."},{"severity":"low","file":"README.md","issue":"The six-digit-run hold is documented generally, but not its effect: clean invoices whose refs compact to 6+ digits (e.g. CCH-2026-112, STMT-2026-11) are now held, and adapted-holdout negatives Q11-Q14 went from ready to to_check.","fix":"Add one sentence plus the Q11-Q14 and B12 examples to the README and gate/05-evals.md."}],"tests_rerun":"node --test tests/: 116/116 pass. My B01 probes: the 3 r2 phrases plus 17 other punctuation forms all to_check, judge 0, no digit leak; clean B01 ready with 1 judge call. Eval, holdout and photo runs taken from evidence files, not rerun (outside allowed commands).","gate":"Overall: PASS (rerun 2026-12-01 15:50; 00000000000099 allow-list documented)","holdout":"Blind (evidence): 10/10 required, 7/7 payment-family, 0 ready on should-flag, 0 unsafe. Adapted (evidence): 0 unsafe, 0 ready on should-flag; Q11-Q14 now to_check/BANK_UNVERIFIED.","photos":"Not checked: no photo figure was read from the evidence files and photos were not rerun","highs_bank_class":"fixed for punctuation-separated forms (r2 residual); word-interleaved and spelled-out forms still open (rated medium)"}
```