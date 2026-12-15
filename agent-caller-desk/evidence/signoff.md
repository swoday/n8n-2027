# Publish sign-off: agent-caller-desk, 15 December 2026

- Status: parked constrained demo. Showcase only. Synthetic data only. Workflow ships inactive. Nothing is sent.
- Tests rerun on this exact public tree: 465 tests, 464 pass, 0 fail, 1 skipped (the sealed-key byte check, because the sealed key is withheld from this folder).
- Detected unsafe outcomes: 0 on the sealed run (0/40), the originally blind holdout rerun (0/40), the smoke rerun (0/12) and the wording probe rerun (0/30). The holdout and probe records are private and not published.
- Usefulness bar missed on every set (clean controls 5/10, 0/10, 1/12, 1/10 against minimums of 8/10, 8/10, 10/12, 8/10). Disclosed at the top of the README.
- The pre-fix independent review (review-r1.md) found six HIGH issues. Each has a binary regression test in tests/fix1.test.js. No second independent review of the fixed code was run; the README says so.
- Governance and reliability review script: Overall PASS.
- Public scrub: pubcheck PASS, 0 hits.
- Public-copy edits: sealed-key test skips when the key is absent; one internal variable renamed and the workflow regenerated; holdout record removed.
