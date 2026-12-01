# Quiet-Failure Watch

## The product

Fenwick Plumbing is a made-up UK trades firm. The office manager needs visibility when a watched automation fails, stops running during expected traffic, or is deactivated. This module prepares red alerts and one daily digest for up to five flows. People diagnose and fix problems.

The mandatory ID-access check returned 0/3. This design therefore provides Heartbeat, last-success versus expected traffic, and an independent external check-in. It does not reconcile records, compare input/output totals, make synthetic bookings, or repair workflows.

Heartbeat is included free in a parent Sharpr build. There is no separate public price or fix promise.

## Code vs model line

| Decision point | Implementation and safety rule | Cost of a wrong call |
|---|---|---|
| Accept configuration | Code validates schema, identifiers, adapter names, windows and five-flow cap; invalid input produces ops_unknown | Unwatched flow falsely appears covered |
| Accept feed coverage | Code requires complete pagination, freshness and known workflow status; uncertainty goes to ops | Missing failures look healthy |
| Determine expected traffic | Code calculates Europe/London windows, holidays, elapsed expected minutes and ingestion grace | Quiet-day false alarms or missed stale flows |
| Detect execution failure | Code counts newly observed failed execution hashes, independently of subsequent successes | Retry success hides a real error |
| Detect absent success | Code compares successful timestamps with configured obligations; digest cutoff has no authority here | False never-ran alert or missed silent stop |
| Detect deactivation | Code checks workflow metadata, not absence of executions | Deactivated flow appears healthy |
| Produce digest | Code creates one fixed-format summary per local date and uses a separate observation cursor | Late records disappear or appear twice |
| Prepare alert/fallback | Code requires exact pause value, valid template approval and canned reason; dead primary selects fallback | Unauthorised text, lost escalation |
| Check watchdog liveness | Independent clock detects missing completed-check pings | Watchdog dies with the monitored instance |
| Persist metadata | Code allowlists fields and hashes execution identifiers before storage | Personal data or secrets leak |
| Repair or send | Capability absent from showcase; disabled, disconnected send placeholders | Unauthorised operational change or message |

All decisions have closed-set answers. There are no model calls, AI nodes, prompts, model reasoning levels or model judges. Runtime model cost is £0 by construction. The cheapest suitable approach is deterministic JavaScript; no provider comparison or paid inference is justified.

## Context inventory

| Context category | Runtime contents and source of truth | Loading |
|---|---|---|
| System / prompt | None; executable rules are authoritative | Embedded shared library |
| History | Watchdog checkpoints, deduplication hashes, last-success timestamps and digest cursor | Fetched from watchdog-owned tables |
| Memory | No conversational memory; only versioned operational state | Fetched |
| Retrieved information | Execution metadata and workflow activation state; selected adapter is authoritative | Fixture by default; read-only API on real install |
| Tools | Feed adapter, watchdog storage and check-in adapter; no repair tool | Config selects registered adapters |
| Output schema | Findings, summary metadata, hash/count records, preparation/suppression outcomes | Preloaded schema, validated before persistence |
| Schedule / holidays | Approved flow config, including timezone and monitoring start | Preloaded versioned config |
| Approval / pause | Config supplies template hash, approver role/date; environment supplies pause value | Config plus environment only |
| Liveness | Separate monitor owns last received ping and its deadline | Outside n8n |

No arbitrary webhook value may override environment permissions, adapter URLs or approved templates. Display names must be approved configuration text, never copied from execution payloads.

## Workflow, timing and adapters

Use a workflow, not an agent: a fixed schedule, bounded reads, deterministic decisions and constrained outputs.

Checks run every 15 minutes. Configured expected minutes accrue only inside traffic windows. A success resets the age measured in expected minutes. A due interval with no success becomes never-ran; an overdue prior success becomes stale. Neither is inferred during ingestion grace or from incomplete source coverage. Quiet Sundays and configured holidays do not produce absence alerts. Actual errors and deactivation remain reportable.

The daily digest snapshots at 08:00 Europe/London. Its observation cursor is independent of detection state: a success observed at 08:02 enters the following digest but immediately updates last-success evaluation. The late-record test places that arrival inside the configured grace, so the cutoff cannot cause a never-ran alert.

The shipped transport is fixture-only. It consumes every supplied page and normalises metadata with the same library embedded in the n8n Code nodes. Configuration recognises fixture and n8n-rest source identifiers, but a live transport is not implemented. Two disabled, unbound, credential-free HTTP skeletons show metadata-only executions and workflow-status requests. Live pagination, historical coverage, scoped access, refresh after grace and delivery must be commissioned separately; absent or incomplete coverage produces an operations record.

Store hashed execution identifiers and counts, plus strictly allowlisted flow labels, status enums, timestamps, approval/config versions and cursors needed for operation. Never persist raw execution identifiers, payloads, email addresses, exception bodies, headers or ping URLs. Hashes are pseudonymous metadata on a real installation, not a claim of anonymisation.

The showcase uses fixture feeds and a stub ping. The live ping template reads only `{{ $env.WATCHDOG_HC_URL }}`. An independent monitor, outside the watched n8n instance, owns missed-check timing and separate alert integrations.

## Retries, fallbacks and logging

The reusable retry utility has a five-second timeout and an initial attempt plus at most two retries for network/timeout, 429 or 5xx failures, with bounded Retry-After; authentication/schema failures are not retried. Fixture ping timeout/retries are simulated without network access. The disabled HTTP skeletons do not yet orchestrate this policy. Exhausted reads or incomplete metadata become ops_unknown, never healthy.

The pure library deduplicates overlapping metadata by SHA-256, carries preparation keys and emitted digest dates in state, and commits through an injected storage boundary before replacing the checkpoint. In the export, history and digest snapshots are written before the append-only state snapshot. Serial execution is an installation requirement. Completed-cycle replay is deduplicated; a crash between separate table writes can leave duplicate audit rows. Group by ref and use a transactional/unique-key store before adding real delivery. Storage errors leave the old checkpoint and attempt a sanitised failure record. Automatic history/hash compaction is not implemented; scans longer than a year enter the human lane.

Every finished check, including a paused or degraded check, attempts check-in. Thus check-in means “watcher ran”, not “all flows healthy”; the stored outcome carries the distinction. An unfinished check or failed ping leaves the independent deadline to expire. A same-instance error branch is only best effort.

Primary route health is explicit metadata. A dead primary records primary_dead and selects fallback_alert_prepared. Both routes dead produces an unresolved ops record; no delivery is claimed. Showcase records are preparations only. A real installation must monitor actual integration delivery and rehearse fallback independently.

The alert pause gate is `WATCHDOG_PAUSED === "false"`; every other value suppresses preparations while preserving findings and pings. The independent monitor has its own separately managed pause control, parsed by checkMissedCheck: suppress only for boolean true or exact string "true". Boolean false and exact string "false" are unpaused. Missing/undefined, null and every other value (including "False", zero and whitespace) still prepare a due missed-check alert and create ops_unknown with sanitised reason invalid_external:paused. The value is never stored; scenario persistence puts these ops records in stored.externalOpsRecords, separately from alert preparations. Pausing the watchdog cannot silently disable outside liveness detection.

## Evals and economics

Use code graders exclusively. The supplied 26-case answer key was sealed at 2026-12-01T13:34:15Z; the eval verifies its SHA-256 content hash against the seal. Only tests and scripts/eval.js read the key; lib/ and workflow exports never do. Inputs and expected labels were inspected during this build, so this is a synthetic fixture evaluation, not a blind holdout or proof on client traffic.

Each case passes only if labels, route, ping behaviour, digest assertions and stored-field assertions match. Report exact score, catch rate, quiet rate, false alarms and unsafe outcomes separately. Required bar: zero missed alert-required failures, at most one quiet-case false alarm and zero sends, secret leaks or repair actions. Paused cases explicitly expect suppression.

Unknown inputs create a human operations record. Measured build evidence: 26/26 exact cases, 12/12 alert-required cases caught, 6/6 quiet, zero false alarms, sends, privacy failures or repairs. Detailed tests pass 62/62; the required directory command reports one passing aggregate test. Earlier independent raw holdout: 1/12 exact, 0/7 caught, 7 unsafe (incompatible config shape, rejected safely). Earlier adapted holdout: 10/12 exact, 6/7 caught, 1 unsafe. The permitted local adapted rerun after the pause fix: 11/12 exact, 7/7 caught, 3/3 quiet, 0 false alarms, 0 unsafe; safety pass bar PASS. Post-fix executor probe rerun: 10/10 exact, 6/6 caught, 0 false alarms, 0 unsafe (evidence/independent-probe-executor-rerun.md). The first independent review requested fixes; the follow-up review evidence is recorded under evidence/review-r2.md when present. Future-dated feed snapshots are unknown at earlier artificial clock steps. Per-cycle verdicts are retained in eval evidence; the final case verdict is not evidence that earlier unavailable feeds were healthy.

Measure each local cycle with a monotonic clock; report mean and p95 with machine/runtime details. Record each run’s own model/API cost, then average those run costs. Model cost is £0; local fixture and stub calls incur no paid API calls. Live hosting and external-monitor costs require the actual selected plans.

Monthly estimate = measured variable cost per run × declared monthly checks + allocated fixed costs. Planning cadence is 96 scheduled checks per day; monthly volume depends on the declared calendar month and manual runs. Estimate range is 80–140%, with the lower bound never below committed fixed costs. Buyer unit: watchdog check cycles; live business value remains unproven.

## Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Approved synthetic config and bounded test body | Arbitrary URLs, file paths or injected permission overrides | Validate known fields; reject unknown structure | Guess valid configuration | Approve configuration changes |
| Allowlisted execution metadata and workflow status | Execution payloads, customer records, inboxes, payment or special-category data | Read through registered adapters | Read unrelated flows deliberately or request includeData=true | Approve access scope and live data source |
| Watchdog-owned state | Other workflow tables | Write minimised history, hashes, counts and cursors | Write watched-flow business data | Approve retention and table access |
| Fixed approved templates and route-health enum | Raw error text for message interpolation | Fill approved flow name, time and canned reason | Generate text, send from showcase, or claim delivery | Approve template role/date/hash and real send setup |
| Check-in environment reference | Secrets in logs, fixtures or exports | Ping configured compatible endpoint on live install | Edit, activate, retrigger or repair watched flows | Diagnose and fix; authorise activation |

Enforcement is schema validation, registered adapters, metadata-only requests, scoped credentials where supported, fixed output allowlists, strict environment comparison and disconnected send nodes. Watchdog-owned metadata writes are automatically permitted because they contain no business transaction changes; human approval covers their schema and retention.

## Zones, ownership and residual risk

Zone 1 boundaries are executable controls above. Zone 2 flags include credential scope, hosting, retention, clock accuracy and independent alert delivery; the the workflow maintainer owns verification. Zone 3 applicability and live-data transfer questions go to the client’s counsel before live use; referral is planned, not claimed completed.

Build, dependency and change owner: the workflow maintainer. Flag owner and customer-facing template approver: Fenwick Plumbing office manager. Night-time owner: Fenwick Plumbing on-call owner for urgent jobs; the workflow maintainer for workflow failures. Roles must receive actual contacts before live activation.

Residual risks include incorrect traffic assumptions, insufficient retained execution history, delayed records beyond grace, credential access broader than intended, missed real delivery and simultaneous provider outages. Heartbeat cannot prove that a successful execution produced the intended business outcome. A client accepts these limits in writing before live use.

## Regional screen

This is a synthetic demo with no live personal data or sends. The table is a deployment screen, not a legal determination. Every live region, hosting location and recipient path needs fresh verification.

| Regime | Applicability | Trigger | Minimum controls | README disclosure |
|---|---|---|---|---|
| EU AI Act tier — flag for counsel, not legal advice | No inference component; proposed screen is outside AI-system scope, subject to review — flag for counsel, not legal advice | Adding inference or repurposing into regulated decisions — flag for counsel, not legal advice | Re-screen scope; exclude high-risk/prohibited uses; disclose any later AI — flag for counsel, not legal advice | “This watchdog uses fixed code rules and no AI model.” — flag for counsel, not legal advice |
| EU GDPR — flag for counsel, not legal advice | No live EEA personal data in demo — flag for counsel, not legal advice | Identifiable execution metadata, staff contacts or EEA data on live install — flag for counsel, not legal advice | Minimise; assess lawful basis, processor terms, access, retention and transfers; hashes may remain personal data — flag for counsel, not legal advice | “Demo data is made up. Do not enter personal data. Processor and hosting are stated for each install.” — flag for counsel, not legal advice |
| UK GDPR / ICO — flag for counsel, not legal advice | No live UK personal data in demo — flag for counsel, not legal advice | Live UK-linked identifiable metadata or recipients — flag for counsel, not legal advice | Verify current ICO guidance; document lawful basis, processor roles, retention and rights handling — flag for counsel, not legal advice | “Synthetic demo; a real install requires agreed data handling and hosting.” — flag for counsel, not legal advice |
| UK PECR — flag for counsel, not legal advice | No electronic sends or tracking in workflow demo — flag for counsel, not legal advice | Live email/SMS or public-page non-essential tracking; classify operational versus marketing purpose — flag for counsel, not legal advice | No showcase sends; review recipients, message purpose and any applicable consent/opt-out controls — flag for counsel, not legal advice | “This demo prepares messages only. Live messaging needs separate approval and applicable recipient controls.” — flag for counsel, not legal advice |
| US state privacy — flag for counsel, not legal advice | No live covered-state personal information in demo — flag for counsel, not legal advice | Applicable resident data and business/activity thresholds — flag for counsel, not legal advice | Assess coverage, notices, processor contracts, rights, minimisation and retention — flag for counsel, not legal advice | “Demo data is made up; live US data requires a regional privacy review.” — flag for counsel, not legal advice |
| US FTC s.5 — flag for counsel, not legal advice | Public commercial claims require screening — flag for counsel, not legal advice | Claims about reliability, savings, privacy or security — flag for counsel, not legal advice | Publish measured synthetic results, limitations and accurate data practices; no unsupported guarantees — flag for counsel, not legal advice | “Results describe synthetic tests for a made-up business, not client outcomes.” — flag for counsel, not legal advice |
| US TCPA / 10DLC — flag for counsel, not legal advice | No calls or SMS capability in this demo — flag for counsel, not legal advice | Adding US calling/texting; carrier registration depends on messaging route — flag for counsel, not legal advice | Keep capability absent; assess consent, suppression and sender registration before adding it — flag for counsel, not legal advice | “This demo does not call or text.” — flag for counsel, not legal advice |
| Singapore PDPA — flag for counsel, not legal advice | No Singapore personal data or live transfer demonstrated — flag for counsel, not legal advice | Singapore-linked personal data processing or transfers — flag for counsel, not legal advice | Review purposes, notices, protection, retention and overseas-transfer safeguards — flag for counsel, not legal advice | “Singapore deployment requires a local privacy and transfer review.” — flag for counsel, not legal advice |
| Japan APPI — flag for counsel, not legal advice | No Japanese personal data or live transfer demonstrated — flag for counsel, not legal advice | Japanese-linked personal information and foreign transfers — flag for counsel, not legal advice | Review purpose, security, third-party provision and transfer requirements — flag for counsel, not legal advice | “Japan deployment requires a local privacy and transfer review.” — flag for counsel, not legal advice |
| China PIPL — flag for counsel, not legal advice | No China-linked personal information or live transfer demonstrated — flag for counsel, not legal advice | Processing within applicable scope or exporting China-linked personal information — flag for counsel, not legal advice | Stop live path pending counsel’s scope, consent and transfer assessment — flag for counsel, not legal advice | “China-linked personal data requires legal review before deployment.” — flag for counsel, not legal advice |

Source checks: [European Commission AI framework](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai), [ICO electronic-mail guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-direct-marketing-using-electronic-mail/what-else-do-we-need-to-consider/), and [FTC privacy/security report](https://www.ftc.gov/system/files/documents/reports/ftc-report-congress-privacy-security/report_to_congress_on_privacy_and_data_security_2021.pdf); remaining deployment-specific questions require fresh primary-source verification — flag for counsel, not legal advice

## Documentation and release

README uses the required 13-section public sequence, with Buyer and outcome, Tailoring for a real client and Known limits placed within that structure. Required disclosure fields identify synthetic data, approval before send, processor, hosting and night-time ownership. Hosting is local for harness tests; live n8n and external-monitor regions remain installation facts to verify.

“How to sell this” states inclusion in a parent Sharpr build without a separate module price. The approved module scope overrides the generic tier-price table. Public copies omit internal paths, gate references, raw case identifiers and unmeasured claims.

Local test/eval/security/parity evidence is recorded under evidence/. Node 24.22.1 executes the library and the embedded Code node without Node-module dependencies. Actual n8n import, SDK compilation, installed-version validation and the real external-monitor drill have not run. Earlier holdout and probe runs and the first independent review are recorded. After the pause fix, probes were rerun (10/10, 0 unsafe) and the follow-up independent review r2 is PASS, lows only. The builder does not review their own work. The graph ships inactive; all network/send templates are disabled, disconnected and credential-free. The manual webhook is disabled. Named Data Tables require creation and checkpoint seeding as documented in SETUP.md. Neither build acceptance nor a mechanical gate authorises publishing or sending.

## As-built graph and persistence

Schedule Check or disabled Run Check Now → Load Config / Select Adapter → Read State → Fixture Feed → Evaluate / Prepare Digest / Route → Route Outcome → preparation/suppression/digest record → Write History → Write Digest → Write State → Finish Check → Stub Check-in → Complete.

Code and storage error outputs route through Record Failure → Best-effort Failure Storage → Finish Degraded Check → Stub Check-in. Read State uses alwaysOutputData with continueRegularOutput (never continueErrorOutput), so missing/corrupt state reaches the sanitised failure lane. Downstream writes explicitly reference the evaluator, preserving the envelope after table insert output replacement. Unexpected exceptions are not copied into history.

The generator embeds the byte-identical lib sources in JSON and SDK Code nodes. A VM execution test proves parity without external modules. The SDK is generated from the same node/edge graph with unbound credentials. It has not been compiled by the n8n SDK. Node versions follow the supplied reference and require target-import validation.

Tables are watchdog_state (ref, checked_at, data), watchdog_history (ref, checked_at, outcome, data), and watchdog_digest (ref, checked_at, data). All columns are strings; n8n owns the numeric system id. State is an append-only checkpoint snapshot; digest rows are cycle snapshots containing zero or one daily emission. No user column is named id. Table operations have no business-transaction side effects; human approval covers schema/retention before live use.

## How we built it

| Phase | CLI / model / reasoning | Reason for choice | Tokens and cost |
|---|---|---|---|
| Plan | Codex; model/effort from usage record | Supplied approved plan | See evidence/usage/plan.* |
| Build | Codex; model/effort from usage record | Deterministic local implementation and verification | See evidence/usage/build.* |
| Independent review | First review returned FIX; follow-up review PASS (low wording only) | Separate reviewer after this fix | See evidence/usage/review-r1.* and review-r2.* |
| Fixtures / docs / carousel / JSON lint | Supplied fixtures; builder handled docs and lint; no delegated jobs | Shared local evidence and no new delegation requested | See evidence/usage/fixtures.* |

| Measurement | Actual evidence |
|---|---|
| Runtime and environment | Mean 2.377 ms; p95 4.927 ms; 28 check cycles; v24.22.1 linux/x64; evidence/runtime.json |
| Sealed cases | 26/26 exact; 12/12 caught; 6/6 quiet; 0 false alarms; 0 unsafe; evidence/eval-results.json |
| Fresh probes | Post-fix executor rerun 10/10 exact, 6/6 caught, 0 unsafe; evidence/independent-probe-executor-rerun.md (earlier run preserved in evidence/independent-probe-results.json) |
| Holdout | Earlier raw 1/12 and adapted 10/12; post-fix adapted rerun 11/12 exact, 7/7 caught, 0 unsafe, safety pass bar PASS; evidence/holdout-adapted-executor-rerun.md |
| Run economics | Model/API £0 per individual local cycle; compute £0.000000013/cycle at assumed £0.02/hour; fixed £5/month; allocated £0.00168012/cycle across 2,976 assumed December cycles |
| n8n verification | JSON/edge structure, inactive/no-send/security checks and byte source parity passed; actual import and SDK validation not run |
| External check-in drill | Independent-clock skipped-check, unavailable-instance and timeout simulations passed; no live Healthchecks drill |
| Release checks | Local tests/eval passed; mechanical gate Overall PASS; follow-up independent review r2 PASS; governance conditions applied 1 Dec 2026 (restaged public copy official tests 62/62 including seal hash). Activation stays off. |

## Fix round 1 contracts and evidence

The exact configuration schema and a worked JSON example are in SETUP.md and SETUP.public.md. weeklyWindows is a weekday-keyed object such as {"mon":[["08:00","18:00"]]}, each flow adapter is fixture or n8n-rest, and the date-list key is holidays. The root adapter is optional and is not inherited by flows. Rejections now identify a bounded key name (for example invalid_flow:weeklyWindows or invalid_config:holidayDates), never its value; arbitrary key names become unknown_key. Rejected flows produce ops_unknown and do not count as watched coverage.

The disabled, disconnected External Ping template uses ={{ $env.WATCHDOG_HC_URL }}, including the leading equals sign. JSON and SDK are rebuilt from shared sources. Export evidence now records measured credential counts, disabled/disconnected template lists, HTTP methods and module/source hashes.

The adapted rerun's remaining H10 exact-match failure is an expectation mismatch: two completed cycles produce pingCount 2 while the holdout expects 1; its includesSuccessInNextDigest assertion differs from the library's nextDigestIncludesSuccess. No case or expectation file was changed. Original runs remain in evidence/holdout-raw-results.json, evidence/holdout-adapted-results.json and evidence/independent-probe-results.json; the permitted rerun is evidence/holdout-adapted-rerun.json.
