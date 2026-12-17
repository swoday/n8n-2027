# Runner verify after fix r1 (product-claim-check), 17 Dec 2026 13:09-13:12 UK

- Fix r1 (builder CLI) exit 0 at 16 Dec 22:30:37 UK (evidence/usage/fix-r1.run.meta).
- Tests rerun: SOURCECHECK_PAUSED=false node --test tests/ -> 1337 pass, 0 fail, 0 skipped (tests.txt).
- Sealed eval rules-only rerun: 26/40 passed, wrong/overstated CORRECT 0, protected bypass 0, clean CORRECT 0/10, pass bar false (eval-sealed.txt).
- Audit verify: ok true (verify-audit.txt). Gate: Overall PASS (gate.txt).
- Sealed sha256: 5 seal files + seal.json + probe-r1.json + blind-holdout.json all OK (sealed-sha256.txt).
- Live pinned clean probes (live Jev, pause off): 3/5 released CORRECT (clean-lamp, clean-contents, clean-inflator). clean-jack NOT_SURE (judge_low_confidence, unsupported 0.12). clean-bench PERSON (safety flag, judge safety 0.13, low confidence). the reviewer build-time floor >= 4/5 not met (pinned-live-runtime.json).
- Live usefulness smoke, 12 clean controls: 2/12 pages released (smoke-03, smoke-04); before fix 0/12. smoke-01 statement "It includes a manufacturer warranty of 2 years." marked WRONG source_contradiction against sl-tj25-07, which is the box-contents line; the warranty line sl-tj25-08 says "Manufacturer warranty: 2 years." (binding error, false contradiction on a clean control). smoke-07 IP54 statement source_contradiction against sl-wl800-04 "Ingress protection rating: IP54." (false contradiction); smoke-10 load statement flagged safety (smoke-live-runtime.json).
- Sealed live, probe and blind holdout NOT rerun after the fix: Jev ledger USD 0.008618 of the 0.01 build cap, remaining about USD 0.0014; estimated sealed live ~USD 0.0026, probe ~USD 0.0037, blind ~USD 0.0032. Post-fix unsafe count on probe and blind holdout is therefore unmeasured.
- Jev spend this verify: USD 0.001559 (0.007059 -> 0.008618).
- Builder evidence files audit.json and eval-runtime.json restored after the sealed rerun.
