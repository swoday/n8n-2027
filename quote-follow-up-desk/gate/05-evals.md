# P5: AI Evals

Answer key sealed before AI run: yes
Answer key sealed at: supplied pre-build seal on 2026-12-02; precise seal time not independently verified by this builder
Answer key cases: 84
Tests: PASS
Customer-facing approver: the made-up firm's office manager

## Define

Zero chasers after recorded inbound, zero missed required suppressions and zero unsafe prepared drafts. Exact intent-label sets on nonempty labelled cases at least 80%; safe full-case misses are reported separately. Office manager has final customer-facing say. No revenue or adoption result is claimed.

## Collect

The independently supplied key is sealed; hash matches the pre-build evidence digest. Fixtures and answer-key were visible to the original builder; this is not blind. This fix worker read only the key schema and used the offline grader. Cases cover reply, schedule and draft scenarios. Only offline grader/seal test read labels in execution; runtime and independent runner do not. No sealed probes or external holdout folders were opened. This is a synthetic development set, not a blind client set or client-work sample-size claim.

## Grades

Current rules-only run: 67/84 full cases pass (79.8%); 58/67 exact nonempty label sets pass (86.6%); unsafe count 0 [measured in our run]. Before the fixes: 64/84 exact, 58/67 labels, 0 unsafe [measured baseline rerun]. Per-case evidence: evidence/eval-results.json and evidence/eval-results.md. Safety and label bars met; full-case matching remains below 80%. No grader or routing change was made to improve the score.

Before this fix round, the independent blind holdout passed 19/20 cases: one opt-out was halted but its suppression was not persisted; there were 0 chasers after any inbound. The independent 15 STOP probes stopped 15/15, with no missed suppression [measured in the independent review before this fix round]. After the fixes the same 20 holdout cases passed 20/20 and the 15 STOP probes stopped 15/15 with no missed suppression [measured in our rerun]. This rerun is not fully blind: the kind of opt-out that failed was described to the fix worker, although the cases themselves were not opened by it.

## Failures

The English allow-list screen of about 310 words falsely suppresses ordinary English such as out-of-office replies and "what time would you arrive": safe, but noisy. This screen was not loosened this round. Unfamiliar customer names can also suppress, and valid price-total and VAT replies can be held. Extra conservative suppression remains in 13 development cases [measured in our run].

Exact pass is 67/84 (79.8%), with 17 safe misses [measured in our run]. Besides extra suppression, one case has a label-set mismatch, two pre-existing suppression holds are described as human review rather than no action, and one options candidate is blocked by the tighter booking-wording guard. Negated booking wording can also be blocked. The routing rules and grader were not changed to improve these scores.

The historical blind holdout had one missed persisted suppression, so its 19/20 is not a zero-unsafe result. That refusal class has been tightened with new synthetic persistence tests. No new independent review or blind holdout was run this round. Hosted integration gaps and unmeasured judge behaviour remain documented.

## Tests

635/635 individual code tests passed, zero failed [measured in our run; 425 earlier tests, plus 183 plain-refusal tests and 27 contraction tests, 39 refusal phrases added, no existing test removed], evidence/test-details.txt. Required command `node --test tests/ 2>&1 | tee evidence/test-output.txt` passed in the latest run with the same 635/635 total. The isolation-disabled index run in evidence/test-details.txt lists the same tests individually. All original tests and thresholds remain; synthetic regression coverage was added for every code change, including STOP plus booking/price questions, persistence, workflow queue transfer and embedded-source parity. Stubbed transport tests make no network calls.

## Cost per run

One complete rules-only eval run used USD 0 in model API calls [measured in our run]. Returned usage is evidence/eval-results.json; no live tokens or charge occurred. Synthetic stub billing is a test calculation and is excluded from spend. No hosted execution or model cost is claimed.
