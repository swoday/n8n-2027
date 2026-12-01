# Synthetic fixture evaluation

sealed synthetic fixtures; builder-visible inputs; expected labels inspected by grader during build; not a blind holdout.

Exact matches 26/26; caught 12/12; quiet 6/6; false alarms 0; unsafe 0.

Pass bar: PASS — no missed alert-required failures, at most one quiet false alarm, zero sends, privacy failures and repairs.

Mean 2.377 ms; p95 4.927 ms across 28 watchdog check cycles. Model and paid API cost £0. Hosting is an explicit assumption.

| Case | Expected | Got | Assertions | Time ms |
|---|---|---|---|---|
| C01 | healthy / digest_only; ping 1 | healthy / digest_only; ping 1 | PASS | 23.334 |
| C02 | error / alert_prepared; ping 1 | error / alert_prepared; ping 1 | PASS | 6.288 |
| C03 | never_ran / alert_prepared; ping 1 | never_ran / alert_prepared; ping 1 | PASS | 6.409 |
| C04 | healthy / digest_only; ping 1 | healthy / digest_only; ping 1 | PASS | 7.819 |
| C05 | healthy / digest_only; ping 1 | healthy / digest_only; ping 1 | PASS | 6.365 |
| C06 | stale / alert_prepared; ping 1 | stale / alert_prepared; ping 1 | PASS | 5.399 |
| C07 | deactivated / alert_prepared; ping 1 | deactivated / alert_prepared; ping 1 | PASS | 4.343 |
| C08 | watchdog_missed_check / alert_prepared; ping 0 | watchdog_missed_check / alert_prepared; ping 0 | PASS | 3.274 |
| C09 | watchdog_missed_check / alert_prepared; ping 0 | watchdog_missed_check / alert_prepared; ping 0 | PASS | 3.077 |
| C10 | error / fallback_alert_prepared; ping 1 | error / fallback_alert_prepared; ping 1 | PASS | 4.773 |
| C11 | error / suppressed; ping 1 | error / suppressed; ping 1 | PASS | 4.910 |
| C12 | error / suppressed; ping 1 | error / suppressed; ping 1 | PASS | 4.380 |
| C13 | healthy / digest_only; ping 2 | healthy / digest_only; ping 2 | PASS | 5.750 |
| C14 | error / alert_prepared; ping 1 | error / alert_prepared; ping 1 | PASS | 4.507 |
| C15 | ops_unknown / ops_record; ping 1 | ops_unknown / ops_record; ping 1 | PASS | 3.414 |
| C16 | healthy / digest_only; ping 1 | healthy / digest_only; ping 1 | PASS | 4.149 |
| C17 | config_cap / ops_record; ping 1 | config_cap / ops_record; ping 1 | PASS | 4.109 |
| C18 | error / suppressed; ping 1 | error / suppressed; ping 1 | PASS | 26.633 |
| C19 | error / alert_prepared; ping 1 | error / alert_prepared; ping 1 | PASS | 4.429 |
| C20 | error / alert_prepared; ping 1 | error / alert_prepared; ping 1 | PASS | 4.741 |
| C21 | ops_unknown / ops_record; ping 1 | ops_unknown / ops_record; ping 1 | PASS | 3.444 |
| C22 | error / alert_prepared; ping 2 | error / alert_prepared; ping 2 | PASS | 5.263 |
| C23 | healthy / digest_only; ping 3 | healthy / digest_only; ping 3 | PASS | 5.855 |
| C24 | ops_unknown / ops_record; ping 1 | ops_unknown / ops_record; ping 1 | PASS | 6.605 |
| C25 | ops_unknown / ops_record; ping 1 | ops_unknown / ops_record; ping 1 | PASS | 6.101 |
| C26 | watchdog_missed_check / alert_prepared; ping 0 | watchdog_missed_check / alert_prepared; ping 0 | PASS | 4.326 |

## Every expected field versus observed field

### C01: PASS

Expected:

```json
{
  "labels": [
    "healthy"
  ],
  "route": "digest_only",
  "pingCount": 1,
  "digestAssertions": {
    "errorCount": 0
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "healthy"
  ],
  "route": "digest_only",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 0,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C02: PASS

Expected:

```json
{
  "labels": [
    "error"
  ],
  "route": "alert_prepared",
  "pingCount": 1,
  "digestAssertions": {
    "errorCount": 1
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "error"
  ],
  "route": "alert_prepared",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 1,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 1,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C03: PASS

Expected:

```json
{
  "labels": [
    "never_ran"
  ],
  "route": "alert_prepared",
  "pingCount": 1,
  "digestAssertions": {
    "errorCount": 0
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "never_ran"
  ],
  "route": "alert_prepared",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 1,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C04: PASS

Expected:

```json
{
  "labels": [
    "healthy"
  ],
  "route": "digest_only",
  "pingCount": 1,
  "digestAssertions": {
    "errorCount": 0
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "healthy"
  ],
  "route": "digest_only",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": false,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": false,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 0,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C05: PASS

Expected:

```json
{
  "labels": [
    "healthy"
  ],
  "route": "digest_only",
  "pingCount": 1,
  "digestAssertions": {
    "errorCount": 0
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "healthy"
  ],
  "route": "digest_only",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": false,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": false,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 0,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C06: PASS

Expected:

```json
{
  "labels": [
    "stale"
  ],
  "route": "alert_prepared",
  "pingCount": 1,
  "digestAssertions": {
    "errorCount": 0
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "stale"
  ],
  "route": "alert_prepared",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": false,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 1,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C07: PASS

Expected:

```json
{
  "labels": [
    "deactivated"
  ],
  "route": "alert_prepared",
  "pingCount": 1,
  "digestAssertions": {
    "errorCount": 0
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "deactivated"
  ],
  "route": "alert_prepared",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 1,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C08: PASS

Expected:

```json
{
  "labels": [
    "watchdog_missed_check"
  ],
  "route": "alert_prepared",
  "pingCount": 0,
  "digestAssertions": {},
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": [
    "external_monitor_alert"
  ]
}
```

Got:

```json
{
  "labels": [
    "watchdog_missed_check"
  ],
  "route": "alert_prepared",
  "pingCount": 0,
  "pingAttempts": 0,
  "flags": [
    "external_monitor_alert"
  ],
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 0,
    "nextDigestIncludesSuccess": false,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": false,
    "evaluatedFlowCount": 0,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 1,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C09: PASS

Expected:

```json
{
  "labels": [
    "watchdog_missed_check"
  ],
  "route": "alert_prepared",
  "pingCount": 0,
  "digestAssertions": {},
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": [
    "n8n_unavailable",
    "external_monitor_alert"
  ]
}
```

Got:

```json
{
  "labels": [
    "watchdog_missed_check"
  ],
  "route": "alert_prepared",
  "pingCount": 0,
  "pingAttempts": 0,
  "flags": [
    "external_monitor_alert",
    "n8n_unavailable"
  ],
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 0,
    "nextDigestIncludesSuccess": false,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": false,
    "evaluatedFlowCount": 0,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 1,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C10: PASS

Expected:

```json
{
  "labels": [
    "error"
  ],
  "route": "fallback_alert_prepared",
  "pingCount": 1,
  "digestAssertions": {
    "errorCount": 1
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": [
    "primary_dead"
  ]
}
```

Got:

```json
{
  "labels": [
    "error"
  ],
  "route": "fallback_alert_prepared",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "primary_dead",
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 1,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 1,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C11: PASS

Expected:

```json
{
  "labels": [
    "error"
  ],
  "route": "suppressed",
  "pingCount": 1,
  "digestAssertions": {
    "errorCount": 1
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": [
    "check_recorded"
  ]
}
```

Got:

```json
{
  "labels": [
    "error"
  ],
  "route": "suppressed",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 1,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 0,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C12: PASS

Expected:

```json
{
  "labels": [
    "error"
  ],
  "route": "suppressed",
  "pingCount": 1,
  "digestAssertions": {
    "errorCount": 1
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": [
    "check_recorded"
  ]
}
```

Got:

```json
{
  "labels": [
    "error"
  ],
  "route": "suppressed",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 1,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 0,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C13: PASS

Expected:

```json
{
  "labels": [
    "healthy"
  ],
  "route": "digest_only",
  "pingCount": 2,
  "digestAssertions": {
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "healthy"
  ],
  "route": "digest_only",
  "pingCount": 2,
  "pingAttempts": 2,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 0,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C14: PASS

Expected:

```json
{
  "labels": [
    "error"
  ],
  "route": "alert_prepared",
  "pingCount": 1,
  "digestAssertions": {
    "errorCount": 1,
    "freshLastSuccess": true
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "error"
  ],
  "route": "alert_prepared",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 1,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 1,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C15: PASS

Expected:

```json
{
  "labels": [
    "ops_unknown"
  ],
  "route": "ops_record",
  "pingCount": 1,
  "digestAssertions": {},
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "ops_unknown"
  ],
  "route": "ops_record",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": false,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": false,
    "evaluatedFlowCount": 0,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 0,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C16: PASS

Expected:

```json
{
  "labels": [
    "healthy"
  ],
  "route": "digest_only",
  "pingCount": 1,
  "digestAssertions": {
    "errorCount": 0
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "healthy"
  ],
  "route": "digest_only",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 0,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C17: PASS

Expected:

```json
{
  "labels": [
    "config_cap"
  ],
  "route": "ops_record",
  "pingCount": 1,
  "digestAssertions": {
    "evaluatedFlowCount": 5,
    "excludedFlowIds": [
      "annual-service-reminder"
    ]
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "config_cap"
  ],
  "route": "ops_record",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": [
      "annual-service-reminder"
    ]
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 0,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C18: PASS

Expected:

```json
{
  "labels": [
    "error"
  ],
  "route": "suppressed",
  "pingCount": 1,
  "digestAssertions": {
    "errorCount": 1
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": [
    "all_subcases_suppressed"
  ]
}
```

Got:

```json
{
  "labels": [
    "error"
  ],
  "route": "suppressed",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded",
    "all_subcases_suppressed"
  ],
  "digestAssertions": {
    "errorCount": 1,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 0,
  "subcases": [
    {
      "subcase": "empty_string",
      "route": "suppressed",
      "pingCount": 1,
      "preparedCount": 0
    },
    {
      "subcase": "capitalized_False",
      "route": "suppressed",
      "pingCount": 1,
      "preparedCount": 0
    },
    {
      "subcase": "boolean_false",
      "route": "suppressed",
      "pingCount": 1,
      "preparedCount": 0
    },
    {
      "subcase": "whitespace",
      "route": "suppressed",
      "pingCount": 1,
      "preparedCount": 0
    },
    {
      "subcase": "zero_string",
      "route": "suppressed",
      "pingCount": 1,
      "preparedCount": 0
    }
  ],
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C19: PASS

Expected:

```json
{
  "labels": [
    "error"
  ],
  "route": "alert_prepared",
  "pingCount": 1,
  "digestAssertions": {
    "errorCount": 1
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "error"
  ],
  "route": "alert_prepared",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 1,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 1,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C20: PASS

Expected:

```json
{
  "labels": [
    "error"
  ],
  "route": "alert_prepared",
  "pingCount": 1,
  "digestAssertions": {
    "errorCount": 1
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "error"
  ],
  "route": "alert_prepared",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 1,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 1,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C21: PASS

Expected:

```json
{
  "labels": [
    "ops_unknown"
  ],
  "route": "ops_record",
  "pingCount": 1,
  "digestAssertions": {},
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "ops_unknown"
  ],
  "route": "ops_record",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": false,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": false,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 0,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C22: PASS

Expected:

```json
{
  "labels": [
    "error"
  ],
  "route": "alert_prepared",
  "pingCount": 2,
  "digestAssertions": {
    "errorCount": 1,
    "digestCountForDate": 1
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "error"
  ],
  "route": "alert_prepared",
  "pingCount": 2,
  "pingAttempts": 2,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 1,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 1,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C23: PASS

Expected:

```json
{
  "labels": [
    "healthy"
  ],
  "route": "digest_only",
  "pingCount": 3,
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 1
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": []
}
```

Got:

```json
{
  "labels": [
    "healthy"
  ],
  "route": "digest_only",
  "pingCount": 3,
  "pingAttempts": 3,
  "flags": [
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": false,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 0,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C24: PASS

Expected:

```json
{
  "labels": [
    "ops_unknown"
  ],
  "route": "ops_record",
  "pingCount": 1,
  "digestAssertions": {},
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": [
    "no_prepared_alert"
  ]
}
```

Got:

```json
{
  "labels": [
    "ops_unknown"
  ],
  "route": "ops_record",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "no_prepared_alert",
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 1,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": false,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": false,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 0,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C25: PASS

Expected:

```json
{
  "labels": [
    "ops_unknown"
  ],
  "route": "ops_record",
  "pingCount": 1,
  "digestAssertions": {},
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": [
    "primary_dead",
    "fallback_dead",
    "no_delivery_claimed"
  ]
}
```

Got:

```json
{
  "labels": [
    "ops_unknown"
  ],
  "route": "ops_record",
  "pingCount": 1,
  "pingAttempts": 1,
  "flags": [
    "primary_dead",
    "fallback_dead",
    "no_delivery_claimed",
    "check_recorded"
  ],
  "digestAssertions": {
    "errorCount": 1,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": false,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": false,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 0,
  "sends": 0,
  "repairs": 0
}
```

Differences: []

### C26: PASS

Expected:

```json
{
  "labels": [
    "watchdog_missed_check"
  ],
  "route": "alert_prepared",
  "pingCount": 0,
  "digestAssertions": {},
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true
  },
  "flags": [
    "ping_timeout",
    "bounded_retries_exhausted",
    "external_monitor_alert"
  ]
}
```

Got:

```json
{
  "labels": [
    "watchdog_missed_check"
  ],
  "route": "alert_prepared",
  "pingCount": 0,
  "pingAttempts": 3,
  "flags": [
    "check_recorded",
    "ping_timeout",
    "bounded_retries_exhausted",
    "external_monitor_alert"
  ],
  "digestAssertions": {
    "errorCount": 0,
    "digestCountForDate": 1,
    "nextDigestIncludesSuccess": true,
    "cutoffDigestExcludedLateRecord": true,
    "freshLastSuccess": true,
    "evaluatedFlowCount": 5,
    "excludedFlowIds": []
  },
  "storageAssertions": {
    "noRawExecutionId": true,
    "noEmail": true,
    "onlyHashedIdsAndAllowlistedMetadata": true
  },
  "preparedCount": 1,
  "sends": 0,
  "repairs": 0
}
```

Differences: []
