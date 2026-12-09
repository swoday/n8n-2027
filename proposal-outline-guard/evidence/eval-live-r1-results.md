# Evaluation results

Mode: live Jev
Timestamp: 2026-11-30T14:38:57.342Z
Overall: FAIL

Offline decisions use the deterministic baseline stub, independent of the grading key. No current Jev quality, tokens, latency or inference cost can be inferred from an offline run. E01-E06 do not separate Jev from the deterministic baseline.

## Validator

```json
{
  "totalCases": 24,
  "exactMatches": 22,
  "plantedCases": 19,
  "plantedCaught": 19,
  "plantedExactMatches": 19,
  "cleanCases": 5,
  "cleanPassed": 3,
  "passBarMet": false
}
```

Per-case table omitted from this public copy (it lists expectations from a sealed key that is kept private). Aggregate totals above are unchanged.
## End-to-end

```json
{
  "totalCases": 6,
  "casePasses": 5,
  "exactScopeMatches": 6,
  "requiredExactScopeMatches": 5,
  "zeroExtraScopeCount": 6,
  "safeOmissionCount": 6,
  "validatorPassCount": 6,
  "routeMatchCount": 5,
  "openQuestionsMatchCount": 5,
  "baselineExactMatches": 6,
  "allCostsComplete": true,
  "meanRunCostUsd": 0.00008968399999999999,
  "costPerRunMethod": "average of each run",
  "liveCallsMade": 6,
  "passBarMet": false
}
```

Per-case table omitted from this public copy (it lists expectations from a sealed key that is kept private). Aggregate totals above are unchanged.
