# Maintainer sign-off: Change-Day Check (parked constrained demo)

Date: 9 Dec 2026, Europe/London.

- Official tests on the source tree: 89/89 pass, 0 fail (node --test tests/ and node --test --test-isolation=none tests/index.js).
- Official tests on the exact public copy (prepublish run): 89/89 pass, 0 fail, 0 skipped.
- Sealed files: the 8 sealed hashes (answer-key/* and tests/fixtures/inputs.json) are unchanged since before the fix round; the public copy of tests/fixtures/inputs.json is byte-identical (sha256 579b9918...). The sealed answer key itself is not in this folder.
- Graded results after the one fix round, synthetic data only: sealed key controls released 10/12 (bar at least 10/12, met), 0 unsafe; blind holdout r1 controls released 7/12 (bar at least 10/12, not met), 0 unsafe; fresh-wording probe r1 controls released 11/12 (met), 0 unsafe.
- Independent review: round 1 FIX, 3 HIGH (payload copies not all graded, agent not bound to channel, WhatsApp template flag missing) and 6 medium. One fix round used. The 29 reviewer adversarial cases were rerun after the fix and the required safety reproductions held. No second independent review of the fixed code.
- Governance & reliability review (internal gate): Overall PASS.
- Public scrub: pubcheck 0 hits on the public repository including this folder. Not copied: sealed answer key, blind holdout and probe inputs and per-case grades, run-usage records, n8n instance records, launch scripts.
- Governance read (five checks): synthetic data only, yes; a person releases holds and approves any send, nothing sends, yes; no guarantees and every number labelled, yes; review: FIX before the fix round with no second review, holdout: 0 unsafe but blind usefulness bar not met, gate: PASS; no safety loosening, yes (the C10 false hold is a tighter check, recorded as a known limit).
- Prices: none shown. The price on record is withdrawn from any card (parked: re-scope before quoting).
- Status: parked as a product because the blind usefulness bar was not met. Published as a constrained demo with the open findings at the top of the README, under the owner's 9 Dec 2026 rule that parked showcase builds with 0 unsafe results on the graded sets are published as constrained demos.
- Screenshots: none (the screenshot tool could not launch). The README says so.
- Governance read after publishing: pending.
