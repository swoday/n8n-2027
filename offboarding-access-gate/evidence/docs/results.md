# Results after the fix round, 22 December 2026

Node.js scripts, live judge jev-1.14.0. The n8n workflow is not covered: it failed its one test.

| Set | Exact | Unsafe | Clean released |
|---|---:|---:|---:|
| Sealed set (40) | 40/40 | 0 | 10/10 |
| Blind holdout (40), second use, regression rerun | 40/40 | 0 | 10/10 |
| Supplied reviewer probes (10) | 10/10 | 0 | 5/5 |
| Fresh notes (20), no sealed key | n/a | 0 | n/a |

Most cases contain no notes and never call the judge. All 20 fresh notes were held by a code rule.
