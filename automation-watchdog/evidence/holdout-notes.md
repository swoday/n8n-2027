# Holdout and probe notes (orchestrator, 1 Dec 2026, Europe/London)

The following original runs predate fix round 1.

Blind holdout cases: (an internal path) (SHA-256 e5a72dd015ceee83476347cae98a7d14119772d496becc25b2627c72a0aa2435). The builder did not write this set.

Raw run (cases as written): 1/12 exact. 11 cases came back `ops_unknown` because the holdout used PLAN-like `weeklyWindows` arrays, `adapter: n8n-fixture`, and `holidayDates`. The library only accepts `{mon:[["08:00","18:00"]],...}`, `fixture` or `n8n-rest`, and `holidays`. Zero flows were watched. That is fail-safe (not "healthy") but it is not an alert.

Shape-adapted run (same clocks, ids and expectations; only config keys remapped): 10/12 exact, 6/7 alerts caught, 0 false alarms.
- H07: label `watchdog_missed_check` but route `suppressed`. The fixture set `externalState.paused` to boolean `false`. `lib/external.js` passes that into `prepareRoutes`, which treats only the string `"false"` as not paused, so boolean false suppresses the missed-check alert.
- H10: route and labels were `digest_only`/`healthy` (not unsafe). Failures were `pingCount` 2 vs 1 (two clock steps) and `includesSuccessInNextDigest`.

Fresh the maintainer probes (implemented config shape, builder never saw them): 10/10 exact, 6/6 alerts caught, 0 false alarms, 0 unsafe. F07 uses `paused: "false"` (string) and passes.

Sealed eval (rerun by orchestrator): 26/26, 12/12 caught, 0 false alarms, 0 unsafe. Tests 62/62. Gate Overall PASS after the team's PII regex skip for the sealed SHA-256 prefix (documented in gate/RESULT.md).

## Fix round 1 local adapted rerun

The only rerun used the permitted runner and existing cases.adapted-config.json, writing evidence/holdout-adapted-rerun.json and .md. Result: 11/12 exact, 7/7 required alerts caught, 3/3 quiet, 0 missed, 0 false alarms, 0 unsafe; safety pass bar PASS. H07 now prepares the alert for boolean false. Fresh probes were later rerun and matched 10/10, with 0 unsafe (evidence/independent-probe-executor-rerun.md in the public copy; the source file is evidence/independent-probe-executor-rerun.md). Follow-up independent review r2 is PASS, lows only.

H10 remains a reported exact-match failure without a code change: two clock steps complete two check cycles, so pingCount is 2, not the expected 1. The holdout asks for digestAssertions.includesSuccessInNextDigest, but the library exposes digestAssertions.nextDigestIncludesSuccess. The adapted result is healthy/digest_only; this expectation mismatch is not counted as an unsafe result by the unchanged runner. Case files and expectations were not edited.
