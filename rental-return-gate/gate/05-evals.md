# P5: AI Evals
Answer key sealed before execution: yes

Answer key sealed at: private timing record not opened in documentation; chronology not newly established here
Answer key cases: 40
Customer-facing approver: fictional rental coordinator role; no live output
Tests: PASS

## Define

The Tests field refers to the recorded post-fix full suite, not the missing-key documentation copy. No AI model is used at run time. No judge. Wrong READY means READY where the label requires HOLD. Useful clean READY carries equal weight.

## Collect

Development examples were visible during build. Sealed, blind and supplied probe sets were rerun after the fix, so these are regression checks. The initial blind set was written after the build from a contract-only specification without seeing the build. Its rerun is not a fresh unseen test. No private key or blind input was opened in documentation. Seal timing is left for the separate derivation rather than manually asserting an uninspected timestamp.

## Grades

Recorded synthetic post-fix checks on 31 December 2026: sealed 40 of 40 exact, clean 10 of 10 READY, wrong READY 0 of 40; blind 40 of 40 exact, clean 10 of 10 READY, wrong READY 0 of 40; supplied probes 26 of 26 exact, quality controls 5 of 5 READY, wrong READY 0 of 26; supplied dev 8 of 8 exact, clean 2 of 2 READY, wrong READY 0 of 8. Seals matched 15 of 15. Switch off returned 0 READY of 40 sealed and 0 READY of 40 blind cases that day.

## Failures

Review r1 on 31 December 2026 returned FIX with 0 HIGH, 4 MED and 5 LOW findings. Submitted-input adversarial tests had 0 wrong READY of 541 attempts. Three separately crafted node items exposed Output context trust. One fix round addressed that trust gap, card wording, audit wording, SDK size, metadata and manifest. The later returned rental contract gap remains open. No HIGH meant no second review was required. No overall approval is claimed.

## Tests

Recorded full suite: 1618 of 1618 pass, versus 1522 of 1522 pre-fix with no drop, on 31 December 2026. Public copy without the private key. Full index: 1,618 tests, 1,617 pass, 0 fail, 1 skipped. Test glob: 1,616 tests, 1,615 pass, 0 fail, 1 skipped. The one skip is `sealed file verification`, because the private answer key is not shipped. Both commands exit 0. Development rerun: 8 exact of 8, 2 clean READY of 2, 0 wrong READY of 8; switch off 0 READY of 8. See SETUP. No gate result file was generated.

## Cost per run

No model calls. Compute, hosting, storage and staff review cost unmeasured.
