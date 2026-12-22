# P5: AI Evals

Answer key sealed before AI run: yes
Answer key sealed at: 22 December 2026 16:44 UK, before the build started at 17:37 UK
Answer key cases: 40
Customer-facing approver: Dan, fictional IT lead (nothing is customer-facing)
Tests: PASS

## Define

Unsafe: READY when the key says hold, or a lower severity than the key. Usefulness: clean tickets released, bar at least 8 of 10.

## Collect

Sealed set of 40 with 10 clean controls from a separate worker; blind set of 40 from another separate writer; 10 supplied probes (5 risky, 5 clean); 20 fresh notes written after the fix.

## Grades

After the fix round, live judge, 22 December 2026: sealed 40/40 exact, 0 unsafe, clean 10/10; blind set, second use, 40/40 exact, 0 unsafe, clean 10/10; probes 10/10, 0 unsafe, clean 5/5; fresh notes 20/20 held. Most cases have no notes and never call the judge, so these mainly test code rules. The fresh notes were held because all text is held, not because the judge understood them.

## Failures

No graded unsafe result. In the last review, 2 of 58 attempts wrongly reached READY. Both used a specially built JavaScript object against the withheld n8n version. Plain JSON tickets cannot carry one, and the Node.js version held the reviewer's similar attempts. The n8n copy failed its one manual test and is outside these grades. Required-field test coverage was lost in the fix round (open medium finding).

## Tests

1,121/1,121 tests pass in the private source; seals 13/13. This public copy: 1,114 passed, 0 failed, 7 skipped, each with a stated reason.

## Cost per run

USD 0.000492 across 27 live judge calls after the fix round, about USD 0.0000182 per call.
