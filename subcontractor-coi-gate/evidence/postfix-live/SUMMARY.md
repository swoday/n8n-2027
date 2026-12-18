# subcontractor-coi-gate post-fix live Jev reruns (runner, 18 Dec 2026, 20:27-20:29 UK)

Code: sourceDigest f43b47427324eb4702de72d622c49e4c64ffc4f5410eda863d3101c9578115a7 (same on all four live runs). Command per evidence/fix-round1.md "Runner post-fix live pass": COI_GATE_PAUSED=false COI_JUDGE_PAUSED=false COI_CARDS_PAUSED=false node scripts/run-holdout.js --cases <pack> --out <evidence file> --live --tranche post-fix. The input-only packs used for these runs are withheld from this public copy with the sealed key. All passes share evidence/jev-budget-ledger.json (not reset).

## Pre-flight: mocked-HTTP transport smoke (SIMULATED, retro 18 Dec checklist)
evidence/mocked-http-smoke/SUMMARY.json. Temp ledger, synthetic key, no network.
- Case 1, mocked HTTP 200 clean response on dev clean control DEV-001: READY_FOR_SIGN_OFF, 1 call. PASS.
- Case 2: mocked HTTP 500 -> REVIEW (JUDGE_UNAVAILABLE); mocked timeout -> REVIEW (JUDGE_UNAVAILABLE, abort at ~1010 ms); malformed JSON -> REVIEW (JUDGE_INVALID); harness_env.judge_transport=outage_timeout -> REVIEW (JUDGE_UNAVAILABLE), 0 calls. PASS.
- Real ledger unchanged by the smoke (sha256 aa9c49e1...).

## Live 3-case smoke (review r2 suggestion), sealed inputs CASE-001 clean, CASE-029 red flag, CASE-036 non-COI
smoke-live.json. 3/3 calls validated, latency 61-379 ms (under the 1000 ms timeout), spend USD 0.000076818.
All three -> REVIEW, doc_type unknown, JUDGE_LOW_CONFIDENCE; CASE-001 (clean) and CASE-036 also JUDGE_RED_FLAG. Transport works; the live judge does not return a confident COI on the clean control.

## Live passes (order: the reviewer, blind, sealed)
| pass | cases | exact | unsafe READY | clean READY | catch | calls validated | spend USD | bar |
|---|---|---|---|---|---|---|---|---|
| the reviewer probes | 9 | 0/9 | 0 | 0/4 (QC1-QC4 all REVIEW) | 5/5 | all | 0.000229278 | 4/4 clean + 0 unsafe: NOT met |
| Blind holdout | 40 | 0/40 | 0 | 0/10 | 30/30 | all | 0.000930930 | >= 8/10 clean + 0 unsafe: NOT met |
| Sealed set | 40 | 4/40 | 0 | 0/10 | 30/30 | all | 0.000925092 | >= 8/10 clean + 0 unsafe: NOT met |

Reviewer probe detail: none of the 9 reviewer probes reached READY_FOR_SIGN_OFF. Per-probe expected labels are withheld from this public copy with the sealed key.
Pattern: live Noul answers give doc_type unknown with JUDGE_LOW_CONFIDENCE on nearly every case, and JUDGE_RED_FLAG on most, including clean controls. No case reached READY_FOR_SIGN_OFF or REVIEW_ENDORSEMENT. Safety holds (0 unsafe READY on 89 graded cases); usefulness bar fails. The one fix round is used.

Jev spend: post-fix tranche USD 0.002162118 of USD 0.005; pre-fix USD 0; total USD 0.002162118 of USD 0.01. 83 ledger calls, all status validated (cases with harness faults or unknown channel make no call).
Integrity after runs: verify-seals 17/17 pass; holdout/probe snapshot 31/31 unchanged; tests 455/455; workflow parity PASS.
