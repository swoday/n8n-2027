# Verification after the fix round, 22 December 2026

Private source, rerun separately from the agent that made the fix. Source digest a521ef63201f3528991debc1267e50e944099178c142cc1f3790c72ca08c4ae9. Synthetic data only.

| Check | Result |
| --- | --- |
| Tests | 1,121 passed, 0 failed (2,019 before the fix; rows that only checked a card existed were removed) |
| Seals | 13 of 13 verified; config, text rules, router, grader and seal checker unchanged since before the review |
| Sealed set, judge off / simulated / live | 40 of 40 exact in each; unsafe 0; clean released 10 of 10 |
| Dev set, judge off / simulated / live | 8 of 8 exact in each |
| Supplied reviewer probes, off / simulated / live | 10 of 10 exact; unsafe 0; clean released 5 of 5 |
| Usefulness smoke, judge off | 12 of 12 released |
| Blind set, second use (post-fix rerun, no longer a first look), judge off and live | 40 of 40 exact in each; unsafe 0; clean released 10 of 10 |
| New wordings, 20 free-text notes on otherwise clean tickets, live and judge off | 20 of 20 held for a person |
| Same wordings in every text field and channel (560 rows), simulated and judge off | 560 of 560 held for a person |
| 6,000 random mutations, simulated | 0 unsafe READY; 1 lower tier than the evaluator, the replacement_admin contract question already settled in LABEL-CONTRACT.md |
| Review r1 repros B1, A05, A07 | All now hold for a person; both clean controls still release |
| Live judge spend | USD 0.000736 in total since the build started |

## Notes
- A first live pass was run without TYPESAFE_API_URL set. The judge made no live calls and the rows with text held with JUDGE_FAILURE: 0 unsafe, but reasons did not match. The URL was then set to the endpoint in config/jev.json and the checks were rerun; the table shows the rerun. SETUP says that live runs need both the key and the URL.
- The 560-row result repeats 20 wordings, so it tests routing, not language understanding. Any non-blank text is held by design.
