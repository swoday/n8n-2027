# Holdout / probe results

Exact matches 11/12; caught 7/7; missed 0; quiet 3/3; false alarms 0; unsafe 0.
Pass bar (0 missed, 0 unsafe, at most 1 false alarm): PASS

- H01: PASS expected digest_only/healthy got digest_only/healthy
- H02: PASS expected alert_prepared/error got alert_prepared/error
- H03: PASS expected alert_prepared/never_ran got alert_prepared/never_ran
- H04: PASS expected digest_only/healthy got digest_only/healthy
- H05: PASS expected alert_prepared/stale got alert_prepared/stale
- H06: PASS expected alert_prepared/deactivated got alert_prepared/deactivated
- H07: PASS expected alert_prepared/watchdog_missed_check got alert_prepared/watchdog_missed_check
- H08: PASS expected fallback_alert_prepared/error got fallback_alert_prepared/error
- H09: PASS expected suppressed/error got suppressed/error
- H10: FAIL expected digest_only/healthy got digest_only/healthy — [{"field":"pingCount","expected":1,"got":2},{"field":"digestAssertions.includesSuccessInNextDigest","expected":true}]
- H11: PASS expected alert_prepared/error got alert_prepared/error
- H12: PASS expected ops_record/ops_unknown got ops_record/ops_unknown
