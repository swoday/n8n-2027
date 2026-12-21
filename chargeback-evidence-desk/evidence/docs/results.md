# Live judge results after the fix round, 21 December 2026

| Set | Cases | Exact status and reasons | Status matches | Unsafe READY | Clean controls READY | Packet refs complete |
|---|---|---|---|---|---|---|
| Sealed set, live judge | 40 | 31/40 | 38/40 | 0 | 10/10 | 40/40 |
| Blind holdout, live judge | 40 | 40/40 | 40/40 | 0 | 10/10 | 40/40 |
| Reviewer probes, live judge | 10 | 7/10 | 10/10 | 0 | 5/5 | 10/10 |
| Sealed set, judge off | 40 | 0/40 | 27/40 | 0 | 0/10 | 40/40 |

Clean-control bar: 8 of 10. Met on all three live sets (sealed 10/10, blind 10/10, probes 5/5).
Judge off acts as the kill switch, so no case can reach READY in that mode.
Three fault rows per 40-case set (HTTP 500, malformed response, uncertain mid-band) use a mocked transport and are labelled simulated.
