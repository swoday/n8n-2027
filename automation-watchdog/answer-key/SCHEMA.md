# Answer Key Schema — Quiet-Failure Watch (Item 1 S)

## Allowed Label Vocabulary (`expected.labels`)

Every label in `expected.labels` (a non-empty array representing a set of labels) MUST be one of:

- `healthy`: All watched flows met their obligations (or were in a quiet/holiday window) with no errors, deactivations, or operational unknowns.
- `error`: At least one watched flow had a failed execution (`status: "error"`).
- `never_ran`: A watched flow had a due interval and ingestion grace expire with zero successes since `monitoringStart`.
- `stale`: A watched flow had a prior success, but the expected-minutes age since that success exceeded `maxExpectedMinutes + ingestionGraceMinutes` inside active windows.
- `deactivated`: A watched flow is marked `active: false` in `workflowStates`.
- `watchdog_missed_check`: The independent external monitor detected that no check-in ping arrived within `expectedIntervalMinutes + graceMinutes`.
- `ops_unknown`: Malformed/unknown config, truncated/unavailable feed, unknown active status, missing/altered template approval, or all delivery routes dead; routed to a human operator rather than claiming healthy.
- `config_cap`: More than the maximum 5 watched flows were configured; the first 5 are evaluated and the 6th+ are excluded.

## Allowed Route Vocabulary (`expected.route`)

`expected.route` MUST be exactly one of:

- `digest_only`: No immediate alert prepared; outcome recorded for the daily 08:00 Europe/London digest.
- `alert_prepared`: Immediate alert payload prepared on the primary route (or by the independent external monitor for `watchdog_missed_check`).
- `fallback_alert_prepared`: Primary alert route is dead; immediate alert payload prepared on the fallback route.
- `suppressed`: An alert-worthy condition occurred, but `GROK_WATCHDOG_PAUSED` is not the exact string `"false"` (so alerting is suppressed while the check and stub ping still run).
- `ops_record`: Operational anomaly (`ops_unknown` or `config_cap`) recorded for human review; no healthy claim and no standard alert sent.

> Note: `primary_dead` is an audit flag recorded in `expected.flags`, **not** a route.

## Case Object Shape

Each element in `answer-key/cases.json` has the following structure:

```json
{
  "id": "C01",
  "why": "Short human-readable rationale for the test case (omitted from tests/fixtures/inputs.json)",
  "clockSteps": [
    {
      "at": "2026-12-01T09:00:00+00:00",
      "note": "Description of the simulated clock step"
    }
  ],
  "initialState": {},
  "env": {
    "GROK_WATCHDOG_PAUSED": "false"
  },
  "fixture": {
    "configOverrides": {},
    "feed": {
      "observedAt": "2026-12-01T09:00:00+00:00",
      "completeThrough": "2026-12-01T09:00:00+00:00",
      "paginationComplete": true,
      "executions": [
        {
          "rawId": "exec-C01-1",
          "flowId": "boiler-lead-form",
          "status": "success",
          "startedAt": "2026-12-01T08:50:00+00:00",
          "stoppedAt": "2026-12-01T08:50:05+00:00"
        }
      ],
      "workflowStates": [
        {
          "flowId": "boiler-lead-form",
          "active": true
        }
      ],
      "routeHealth": {
        "primary": "ok",
        "fallback": "ok"
      }
    },
    "externalState": null,
    "skipCheck": false
  },
  "expected": {
    "labels": ["healthy"],
    "route": "digest_only",
    "pingCount": 1,
    "digestAssertions": {},
    "storageAssertions": {
      "noRawExecutionId": true,
      "noEmail": true
    },
    "flags": []
  }
}
```

### Field Notes

- `clockSteps`: Ordered array of ISO-8601 timestamps with explicit `Europe/London` offsets (`+00:00` in GMT, `+01:00` in BST).
- `env`: Environment variables for the run. May omit `GROK_WATCHDOG_PAUSED` (e.g. C12) or set non-string/non-`"false"` values. For C18, `fixture.pauseSubcases` lists all 5 required pause subcases (`""`, `"False"`, `false`, `"   "`, `"0"`).
- `fixture.feed`: May be `null` when n8n is unavailable (C09), or include `pages` for paginated feed tests (C20).
- `fixture.externalState`: `null` unless testing external monitor missed-check timing (C08, C09, C26).
- `fixture.templateApproval`: Optional object `{ "approved": boolean, "version": string, "hashMatch": boolean }` (C19, C24).
- `fixture.pingBehavior`: Optional object `{ "simulateTimeout": boolean, "maxRetries": number }` (C26).
- `expected`: Present only in `answer-key/cases.json`; stripped from `tests/fixtures/inputs.json` along with `why`.
