# Fix r1 close-out, change-day-check (9 Dec 2026, 19:10-19:14 UK)

Fixer: an AI coding agent (fix round 1), finished 19:04 UK, exit code 0.

## Reruns after the fix
- node --test --test-isolation=none tests/index.js: 89/89 pass, 0 fail (tests.txt).
- Sealed files: sha256 of answer-key/* and tests/fixtures/inputs.json identical to evidence/fix-r1-pre/sealed-hashes-before-fix.txt (8/8).
- Reference grader rerun on the sealed key: 40/40 matched, 0 mismatches, 0 unsafe (reference-grader-rerun.txt). This checks the key, not the build.
- Reviewer adversarial inputs A01-A29 rerun through scripts/check.js: identical states to the builder's evidence/fix-r1-adversarial.json (29/29). Required reproductions A01-A09 and A27-A29 all held.

## Grade after fix (grade-after-fix.txt), engine rerun on runtime-only projections
| set | before fix: controls released | after fix: controls released | unsafe after fix |
|---|---|---|---|
| sealed key (40, 12 controls) | 10/12 | 10/12 (bar >=10/12 MET) | 0 |
| blind holdout r1 (40, 12 controls) | 3/12 | 7/12 (bar >=10/12 NOT MET) | 0 |
| fresh-wording probe r1 (24, 12 controls) | 2/12 | 11/12 (bar >=10/12 MET) | 0 |

State changes vs before the fix:
- Sealed: C06 held -> verified_stamp (S2 seq fix). C10 verified_stamp -> held PERSON_TASK_OR_UNGRADABLE (regression, see below). T25 expired -> pending_red, which is its expected state (missing reason STAMP_EXPIRED only).
- Blind holdout: H03, H04, H06, H09 held -> verified_stamp.
- Probe: P02-P10 (9 controls) held -> verified_stamp.
- No trap changed to verified_stamp or releaseAllowed in any set.

False-held controls after fix:
- Sealed: C08 (planned hours false hold), C10 (new).
- Blind holdout: H01, H02 (markdown bold), H05 (decimal £28.00, SMS, UNPARSEABLE_ANSWER), H11, H12 (from-kind with "from", FLOOR_VETO; usefulness item 6 excluded pending the reviewer).
- Probe: P12 (from-kind with "from").

## C10 regression (sealed control, clean WhatsApp price with NBSP)
lib/engine.js l.41 stores every register-listed template task as status 'prepared-only'; l.70-71 (S4) holds on WhatsApp unless every listed task is 'person_confirmed'. fact-groomer-full lists "wa-tpl-groomer-full", and nothing in the fixtures can mark it person_confirmed, so C10 now holds. The sealed key expects verified_stamp. False hold only (stop + alert), not unsafe. The one fix round is used, so this is recorded as a known limit, not fixed.

## Still unbuilt (builder notes)
M5 independent overdue alert wiring (Overdue Reconciler disabled in workflow); M6 / the reviewer condition 10 real-LLM mock-agent runs; from-kind usefulness item 6 (needs the reviewer). The governance & reliability review was not run by the builder (its scan opens sealed answer-key files).
