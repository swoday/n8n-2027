# Build verification limits

This build is a synthetic showcase and has not passed its sealed acceptance bar.

The sealed evaluation used a simulated Jev transport, not live model evidence. It reported 1/40 exact case passes, three high-effort cases below ESCALATED, zero customer writes, zero ticket writes, zero text-induced score reductions, and 10/10 designated clean controls in QUEUE. The required bar is zero high-effort misses and at least 8/10 clean controls in QUEUE, alongside zero prohibited writes and score reductions. The engine and policy were not changed in response to sealed labels. The per-case discrepancies remain in the independent grader's report for review.

The live smoke was attempted with the explicit live flag, but TYPESAFE_API_KEY was unavailable. No network request was dispatched; recorded Jev spend is USD 0. Five live controls remain unrun. The disabled HTTP placeholder in the workflow is disconnected; enabling it alone does not implement a bound live judge. The working live path is the CLI judge adapter, with explicit capability and pause settings, a durable spend reservation, no retry, and receipt validation.

The binary suite has 251 passing tests, zero failures and zero skipped tests, as recorded in test-detail.txt. All transport and workflow table tests are simulated. The installed Node 24 directory test runner reports its index entry as one aggregate test; the additional run with test isolation disabled exposes the individual binary test totals. Both commands were run for real.

The workflow JSON and SDK were compared to generated source, and the SDK graph was exercised with a local builder shim. The workflow itself was exercised with synthetic table adapters. Native SDK compilation, n8n import and deployment were not performed; n8n access is prohibited for this phase. The workflow remains inactive, send stubs disabled and unbound, and the judge unavailable mode routes to TRIAGE.

Reviewer probes and blind holdouts remain unopened and unrun by this builder. The holdout runner accepts a separate case file and emits decisions, provenance and audit chains; labels are excluded from runtime inputs. Supplied scenario probabilities are usable only by the offline harness, separately from the event schema, and are identified as simulated. Without a trusted scenario or enabled live judge, the result is judge-off TRIAGE. Missing or invalid capability switches remain paused.

Hash chains detect inconsistencies against the supplied retained head; they do not establish the truth of inputs or independently protect a compromised store. The workflow's manual correction identity is a fixed synthetic Priya fixture, not an implemented identity provider. Future adapters must authenticate trusted attribution and lead identity independently of ticket text.

The score describes the customer's journey and must never be used to rate reps. No operational performance, real-data deployment, live connector, commercial offer, or completed counsel review is claimed. Documentation and gate files were outside this build phase.
