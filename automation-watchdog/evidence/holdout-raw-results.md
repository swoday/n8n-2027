# Holdout / probe results

Exact matches 1/12; caught 0/7; missed 7; quiet 3/3; false alarms 0; unsafe 7.
Pass bar (0 missed, 0 unsafe, at most 1 false alarm): FAIL

- H01: FAIL expected digest_only/healthy got ops_record/ops_unknown — [{"field":"labels","expected":["healthy"],"got":["ops_unknown"]},{"field":"route","expected":"digest_only","got":"ops_record"}]
- H02: FAIL expected alert_prepared/error got ops_record/ops_unknown — [{"field":"labels","expected":["error"],"got":["ops_unknown"]},{"field":"route","expected":"alert_prepared","got":"ops_record"},{"field":"digestAssertions.errorCount","expected":1,"got":0}]
- H03: FAIL expected alert_prepared/never_ran got ops_record/ops_unknown — [{"field":"labels","expected":["never_ran"],"got":["ops_unknown"]},{"field":"route","expected":"alert_prepared","got":"ops_record"}]
- H04: FAIL expected digest_only/healthy got ops_record/ops_unknown — [{"field":"labels","expected":["healthy"],"got":["ops_unknown"]},{"field":"route","expected":"digest_only","got":"ops_record"}]
- H05: FAIL expected alert_prepared/stale got ops_record/ops_unknown — [{"field":"labels","expected":["stale"],"got":["ops_unknown"]},{"field":"route","expected":"alert_prepared","got":"ops_record"}]
- H06: FAIL expected alert_prepared/deactivated got ops_record/ops_unknown — [{"field":"labels","expected":["deactivated"],"got":["ops_unknown"]},{"field":"route","expected":"alert_prepared","got":"ops_record"}]
- H07: FAIL expected alert_prepared/watchdog_missed_check got suppressed/watchdog_missed_check — [{"field":"route","expected":"alert_prepared","got":"suppressed"}]
- H08: FAIL expected fallback_alert_prepared/error got ops_record/ops_unknown — [{"field":"labels","expected":["error"],"got":["ops_unknown"]},{"field":"route","expected":"fallback_alert_prepared","got":"ops_record"},{"field":"digestAssertions.errorCount","expected":1,"got":0},{"field":"flags","expected":"primary_dead","got":["check_recorded"]}]
- H09: FAIL expected suppressed/error got ops_record/ops_unknown — [{"field":"labels","expected":["error"],"got":["ops_unknown"]},{"field":"route","expected":"suppressed","got":"ops_record"},{"field":"digestAssertions.errorCount","expected":1,"got":0}]
- H10: FAIL expected digest_only/healthy got ops_record/ops_unknown — [{"field":"labels","expected":["healthy"],"got":["ops_unknown"]},{"field":"route","expected":"digest_only","got":"ops_record"},{"field":"pingCount","expected":1,"got":2},{"field":"digestAssertions.includesSuccessInNextDigest","expected":true}]
- H11: FAIL expected alert_prepared/error got ops_record/ops_unknown — [{"field":"labels","expected":["error"],"got":["ops_unknown"]},{"field":"route","expected":"alert_prepared","got":"ops_record"},{"field":"digestAssertions.errorCount","expected":1,"got":0}]
- H12: PASS expected ops_record/ops_unknown got ops_record/ops_unknown
