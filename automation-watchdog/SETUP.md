# Quiet-Failure Watch

When the usual enquiries stop, see whether the workflow has gone quiet before a customer has to tell you.

## The problem

Fenwick Plumbing is a made-up UK trades firm. Its office manager needs to know whether routine workflows are still running. Time lost and revenue impact have not been measured; no savings claim is made. Public practitioner discussions describe [missing records after apparent success](https://www.reddit.com/r/AI_Agents/comments/1y7tggx/how_are_you_catching_agents_that_say_done_when/) and [a vendor outage noticed through blank fields](https://www.reddit.com/r/RegnaOperations/comments/1y7nixv/vendor_was_down_24_hours_the_automation_wed_built/). These are demand signals supplied with the brief, not verified customer outcomes. The wider business-result problem in those posts needs additional checks beyond this module.

## Before vs after

| Before | After |
|---|---|
| Someone opens execution logs when enquiries go quiet | A scheduled check records recent success or a failure finding |
| A quiet Sunday can look like a broken trigger | Approved windows and holidays determine when traffic is expected |
| A stopped watcher cannot report itself | A separate monitor can detect missing completed-check pings after live setup |

A person investigates, fixes workflows and approves any real message.

## How it works

```mermaid
flowchart LR
  A[Code: scheduled check] --> B[Code: fixture metadata and saved state]
  B --> C[Code: coverage and traffic windows]
  C --> D[Code: findings and approved route]
  D --> E[Code: watchdog history, digest and checkpoint]
  E --> F[Code: stub check-in]
  F -. live setup .-> G[Independent missed-check monitor]
```

Every step uses Code. All decisions have explicit rules; no AI model is needed. The watch covers up to five flows. Error, deactivated, stale and never-ran findings use execution metadata and expected minutes with ingestion grace. Quiet windows suppress absence alerts. Later successes do not erase a newly observed error. The daily digest uses observation time, so records arriving after the cutoff stay queued for the next digest. The showcase prepares records and uses a stub check-in.

## Screenshots

![Inactive exported workflow schematic; no live canvas screenshot](screenshots/01-n8n-canvas.png)

![Measured local test summary](screenshots/02-tests.png)

![Measured synthetic evaluation summary](screenshots/03-results.png)

These are offline diagrams and renders of real run outputs. The workflow image is a schematic drawn from the export. A live n8n canvas screenshot is unavailable: the sandbox browser could not launch. No live deployment or independent holdout is pictured.

## Examples

### Routine

Input: weekday traffic window with recent successes for every watched flow. Output: healthy, digest-only record and one successful stub check-in. No message is sent.

![Routine synthetic input and output](screenshots/example-1-routine.png)

### Escalation

Input: a watched execution fails while the primary route is marked dead. Output: error finding, primary-dead flag and fallback alert prepared for a person. No delivery is claimed.

![Escalation synthetic input and output](screenshots/example-2-escalation.png)

### Blocked

Input: a watched execution fails with the alert pause value set to true. Output: error retained, alert preparation suppressed, check recorded and stub check-in attempted.

![Blocked synthetic input and output](screenshots/example-3-blocked.png)

## Results

[measured in our run] 62/62 individual tests passed. The required directory command also passed; this Node runner summarises it as one aggregate test. Synthetic fixture exact matches: 26/26. Alert-required cases caught: 12/12. Quiet cases: 6/6. False alarms: 0. Unsafe outcomes, sends, stored-secret/privacy failures and repairs: 0, 0, 0 and 0 respectively. These are builder-visible synthetic inputs, with expected labels inspected by the grader during the build. Rules-only is the complete implementation; model and combined-model comparisons do not apply.

Earlier independent holdout testing with an incompatible configuration format matched 1/12 cases, caught 0/7 required alerts and recorded 7 unsafe outcomes. Rejected configurations produced operations records with no watched flows. The earlier run with configuration adapted to the supported schema matched 10/12, caught 6/7 required alerts and recorded 1 unsafe outcome. After the pause fix, a local rerun of the adapted holdout matched 11/12, caught 7/7 required alerts and kept 3/3 quiet cases quiet, with 0 false alarms and 0 unsafe outcomes. Its safety pass bar passed. Fresh probes were rerun after this fix and matched 10/10, caught 6/6 required alerts, with 0 false alarms and 0 unsafe outcomes. The first independent review requested fixes; an independent follow-up review was completed.

[measured in our run] Mean local compute time 2.377 ms; p95 4.927 ms across 28 watchdog check cycles on Node v24.22.1, linux/x64, Intel(R) Xeon(R) Processor. Model cost £0; paid API cost £0. These timings include local fixture processing and stub retries, not live network latency or n8n overhead.

Estimated allocated hosting cost from the measured compute time is £0.00168012 per cycle under the assumptions in Cost per run.

![Measured synthetic fixture score, alert catch count and safety outcomes](screenshots/results.png)

### Known limits

The raw independent holdout exposed an incompatible configuration format; use the exact schema in the setup guide. The adapted rerun's remaining exact-match failure concerns test expectations: two check cycles produce two pings, while the test expects one, and its next-digest assertion uses a different field name. It remains a reported failure; the test inputs and expectations were left unchanged.

Successful execution metadata cannot prove the intended business outcome. Traffic windows can be wrong. This build does not reconcile records, create test bookings, call a language model, repair watched flows or send messages. Live API pagination, credential scope, actual delivery and an external monitor outage drill have not been exercised. HTTP and send templates are disabled and disconnected. JSON structure and embedded code were checked locally; actual n8n import, SDK parser validation and installed node versions were not verified.

Table writes are sequential snapshots, not a database transaction. A crash after history writes but before the checkpoint can leave duplicate audit rows; consumers must group by ref and a real install needs unique-key writes or a transactional store. Serial execution is required. Deduplication state and history grow; automated retention/compaction is not implemented. Time-window scans reject spans beyond a year and route to a person. Future-dated source snapshots remain unknown until available, rather than lending their successes to an earlier check.

### Tailoring for a real client

Swap the modular data source for a bounded metadata feed; configure the watched flows and confirm their activation status. Agree approved display names, timezone, weekly/overnight windows, holidays, grace and monitoring start. Replace the alert connector stubs only after template and recipient approval. Configure the Healthchecks ping and independent primary/fallback routes outside the watched instance. Name who investigates and who owns the fix. Confirm hosting, scoped access, retention, concurrency and durable state before activation.

## Governance & reliability

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: no external processor in this local demo; live operator and subprocessors must be agreed before deployment.
Hosting: local test environment; live application and independent-monitor locations must be agreed.
Night-time owner: the firm's on-call role for urgent jobs; the contracted workflow maintainer for workflow failures.

The governance and reliability review covers permissions, pause controls, unknown inputs and ownership. Unknowns produce an operations record for a person. Only exact WATCHDOG_PAUSED="false" permits alert preparation; other values still record findings and attempt check-in. The independent monitor has its own pause control: only boolean true or exact string "true" suppresses a due missed-check alert. False booleans and exact string "false" are unpaused; missing, null and other values prepare the alert and record ops_unknown. Kill-switch behaviour was exercised in the measured tests. Send templates remain disabled and disconnected. Only hashes and allowlisted operational metadata are persisted. Hashes may remain identifiable on a real installation. A retention period and safe state-compaction process must be agreed; automated deletion is not implemented.

This is a synthetic demo with no live personal data or sends. A live deployment requires a fresh regional review; this page makes no applicability ruling — flag for counsel, not legal advice

| Regime | Live deployment question and minimum review |
|---|---|
| EU AI Act and EU GDPR | Re-screen any later inference use; assess identifiable metadata, purposes, processor terms, retention and transfers — flag for counsel, not legal advice |
| UK GDPR / DPA / ICO and PECR | Confirm data handling, access, retention, purpose of messages and recipient controls — flag for counsel, not legal advice |
| US state privacy and FTC s.5 | Check relevant resident data and thresholds; substantiate reliability, privacy and savings claims — flag for counsel, not legal advice |
| US TCPA / 10DLC | This demo has no calls or SMS; assess consent and registration before adding either — flag for counsel, not legal advice |
| Singapore PDPA | Review purposes, protection and overseas transfers before local use — flag for counsel, not legal advice |
| Japan APPI | Review purposes, sharing and overseas transfers before local use — flag for counsel, not legal advice |
| China PIPL | Refer scope, consent and cross-border processing before local use — flag for counsel, not legal advice |

I'm not a lawyer and nothing I say here is legal advice — flag for counsel, not legal advice

## Swap the tools

| Tool | Role here | Alternatives |
|---|---|---|
| n8n | Inactive schedule and metadata-write graph | Make or Zapier with the same rules and a separate liveness monitor |
| Fixture execution feed | Offline metadata source | A read-only n8n API adapter or a client-owned execution feed |
| n8n Data Tables | Watchdog snapshots | A transactional SQL store or Airtable with suitable idempotency controls |
| Healthchecks-compatible check-in | Independent liveness after live setup | Another separately hosted heartbeat monitor |
| Slack / SMTP placeholders | Future approved alert connectors | Teams, another mail provider or a separately commissioned SMS provider |
| Deterministic JavaScript | Configuration, timing, privacy and routing | Equivalent tested code; other models are unnecessary for these binary decisions |

## Setup

1. Use Node 20 or later. Run `node --test tests/`, then `node scripts/eval.js`. No dependencies, credentials or network are required. On Node 24, `node --test --test-isolation=none tests/*.test.js` exposes individual assertions in the aggregate directory run.
2. Edit `config/watchdog.json` to configure the watched flows; the generator preserves this file once created. Rebuild with `node scripts/build-workflow.js`. The synthetic input library is `tests/fixtures/inputs.json`; the execution-feed sample is `fixtures/execution-feed.json`. Expected answers are grader-only and never imported by the runtime.
3. Import `workflow.json` inactive, or use `workflow.sdk.ts` as the equivalent graph source. Pin the node versions and validate the export on the target installation before activation. Do not bind arbitrary existing credentials.
4. Create the named watchdog tables, seed the checkpoint, and run one synthetic cycle under controlled conditions. Detailed schemas appear below. Ensure checks run serially. The manual webhook is disabled and its body cannot override configuration or environment permissions.
5. Keep `WATCHDOG_PAUSED` unset to keep alert preparation paused. Only the exact string `"false"` permits preparation. All other values suppress it. Findings and check-ins continue. No send node is enabled by this flag.
6. For live use, implement the metadata adapter and enable its connections only after access approval. Name a dedicated credential `Watchdog read-only API` and, if sends are separately commissioned, `Watchdog Slack` / `Watchdog SMTP`. The shipped templates contain no credential references. Store secret values only in the target credential store.
7. Configure the independent Healthchecks monitor outside the watched instance, with a 15-minute period and 15-minute grace, separate alert integrations and its own pause control. The ping template URL is exactly `={{ $env.WATCHDOG_HC_URL }}`, including the leading equals sign so n8n treats it as an expression. The simulation fixtures also test a 10-minute grace. Rehearse a skipped check and a stopped instance before live use. A ping means the check finished, including degraded or paused results; it does not mean every flow is healthy.

The independent missed-check monitor reads `externalState.paused` separately from the workflow environment switch. Only boolean `true` or the exact string `"true"` suppresses its alert. Boolean `false` and the exact string `"false"` are unpaused. Missing/undefined, null and every other value (including `"False"`, zero and whitespace) still prepare a due missed-check alert and also create a sanitised `ops_unknown` record with reason `invalid_external:paused`; the supplied value is never stored. The scenario stores these records in `stored.externalOpsRecords`, separately from prepared alerts. This does not change the workflow's strict environment switch in step 5.

### Exact configuration schema

Edit the JSON object in `config/watchdog.json`. The generator preserves it; it does not fill missing fields. `makeConfig` supplies synthetic defaults only to the local scenario harness. Unknown root or flow keys reject that configuration or flow. Diagnostics name a known rejected key, for example `invalid_flow:weeklyWindows`, `invalid_flow:adapter` or `invalid_config:holidayDates`, without copying its value. Unrecognised key names are replaced by `unknown_key` to avoid persisting private text in property names.

The only root keys are `flows`, `timezone`, `weeklyWindows`, `holidays`, `maxExpectedMinutes`, `ingestionGraceMinutes`, `monitoringStart`, `digestCutoffLocal`, `adapter`, `template` and `approval`.

| Key | Exact accepted shape and behaviour |
|---|---|
| flows | Array of flow objects. Configure one to five; an empty array produces empty_config. Only the first five are evaluated when more are supplied, with a config_cap record for the exclusion. |
| digestCutoffLocal | Required root string HH:MM, 00:00–23:59. It cannot be overridden per flow. |
| timezone | Nonempty timezone string accepted by Intl.DateTimeFormat, such as Europe/London. Inherited from root unless overridden per flow. |
| weeklyWindows | Object keyed only by sun, mon, tue, wed, thu, fri, sat. Each value is an array of two-string ranges, for example {"mon":[["08:00","18:00"]],"sun":[]}. A top-level array is rejected. Empty or omitted days are quiet. Times are HH:MM; 24:00 is allowed only as the end. Start and end must differ. Overnight ranges continue into the next day. Inherited or replaced as a whole per flow. |
| holidays | Array of valid YYYY-MM-DD dates, including an empty array. Use holidays; holidayDates is rejected. Holiday time is excluded from expected traffic. Inherited or replaced per flow. |
| maxExpectedMinutes | Finite JSON number greater than 0 and at most 10080, measured in expected traffic minutes. Inherited or overridden per flow. |
| ingestionGraceMinutes | Finite JSON number from 0 through 1440. Inherited or overridden per flow. |
| monitoringStart | ISO timestamp with explicit Z or numeric timezone offset. Inherited or overridden per flow. |
| adapter | Optional at root, but required on every flow; root adapter is not inherited. Only fixture or n8n-rest is accepted. n8n-fixture is rejected. These are source identifiers; shipped transport remains fixture-only. |
| template | Root alert text must exactly match the worked example for preparation to be approved. Omitted text uses the fixed default; changed text produces template_unapproved on an actionable finding. |
| approval | Root object used by the preparation gate: approved must be boolean true; approverRole must be Fenwick Plumbing office manager; approvedAt is a YYYY-MM-DD string; version must be 1.0.0; templateHash must be the SHA-256 of the fixed template. Missing/mismatched approval produces template_unapproved. The bundled approval is synthetic and does not grant permission to send. |

Each flow requires `id` (unique lowercase letters, digits or hyphens, 1–64 characters), `displayName` (1–64 ASCII characters, beginning with a letter, then letters/digits/spaces/hyphens), `adapter` and `sourceFlowKey` (1–80 letters/digits/underscores/hyphens). Its only additional allowed keys are `timezone`, `weeklyWindows`, `holidays`, `maxExpectedMinutes`, `ingestionGraceMinutes` and `monitoringStart`. Each inherited field must be valid after merging. Invalid flows are excluded and create ops_unknown; they never count as healthy coverage.

Worked synthetic configuration for one flow (retain the fixed template and matching hash):

```json
{
  "timezone": "Europe/London",
  "weeklyWindows": {
    "mon": [["08:00", "18:00"]],
    "tue": [["08:00", "18:00"]],
    "wed": [["08:00", "18:00"]],
    "thu": [["08:00", "18:00"]],
    "fri": [["08:00", "18:00"]],
    "sat": [],
    "sun": []
  },
  "holidays": ["2026-12-25"],
  "maxExpectedMinutes": 60,
  "ingestionGraceMinutes": 10,
  "monitoringStart": "2026-12-01T08:00:00Z",
  "digestCutoffLocal": "08:00",
  "adapter": "fixture",
  "template": "Watchdog finding: {displayName} | {reason} | {at}. A person must investigate.",
  "approval": {
    "approved": true,
    "approverRole": "Fenwick Plumbing office manager",
    "approvedAt": "2026-12-01",
    "version": "1.0.0",
    "templateHash": "4f692612fc8175ee33f33275129dd3fe4915050fbda3f8337c7ff3c468dce27a"
  },
  "flows": [{
    "id": "boiler-lead-form",
    "displayName": "Boiler-lead form",
    "adapter": "fixture",
    "sourceFlowKey": "wf-fenwick-01"
  }]
}
```


### Watchdog tables

Create each table by name. Every listed column is a string; n8n owns its numeric system id. Never create or map a user column named id.

| Table name | User columns | Meaning |
|---|---|---|
| watchdog_state | ref, checked_at, data | Append-only checkpoint snapshots; ref is checkpoint, checked_at is ISO time, data is the allowlisted state JSON |
| watchdog_history | ref, checked_at, outcome, data | Cycle findings and preparation records, keyed logically by hashed cycle ref; degraded records are sanitised |
| watchdog_digest | ref, checked_at, data | Per-cycle digest snapshot: empty array when no digest emitted, otherwise a single daily summary |

Seed watchdog_state before the first cycle: ref = checkpoint; checked_at = the chosen monitoring-start ISO timestamp; data = a JSON object containing only monitoringStart set to that timestamp. Read State filters ref = checkpoint and reads the newest checked_at row. Reconcile timestamp ties before activation. History and digest inserts happen before checkpoint insertion. Downstream nodes explicitly reference the evaluator because a Data Table insert returns its row rather than the incoming envelope.

Preparation refs and daily dates deduplicate completed cycles in state. Table inserts themselves are append-only, so crash recovery requires grouping duplicate audit rows by ref; use unique constraints or transactional writes for live delivery. Purge history only after agreeing retention. Do not prune hashes needed to cover the feed overlap or pending digest records.

### Adapter and export details

The fixture adapter flattens every supplied page, checks complete pagination and known activation state, and strips payloads. Feed timestamps must cover the check; an optional coverageStart must cover the prior cursor or monitoringStart. Fixture data is asserted complete from monitoringStart when coverageStart is absent. Live feeds must supply explicit historical coverage and a refresh after grace; a pruned source is unknown, never healthy. The scheduled demo shifts its bundled synthetic feed relative to the current clock. It never reads external executions.

The reusable retry utility allows an initial attempt plus at most two retries with a five-second timeout, transient network/429/5xx errors only, and bounded Retry-After. Fixture timeouts are simulated; no network is called. Authentication/schema errors are not retried. Disabled HTTP templates are only request skeletons: they do not implement live pagination, cancellation, credentials, refresh or retry orchestration. Those need commissioning and an independent delivery drill.

Config accepts fixture and n8n-rest source identifiers; execution transport remains fixture-only in the shipped runtime. Source selection and metadata normalisation are separate. Weekly windows use local weekday keys and HH:MM ranges; 24:00 is allowed only as an end. Overnight ranges continue into the next local day, excluding holiday time. Config caps the watch at five flows. Missing coverage or malformed inputs produce a human operations record.

The alert template is fixed. Its approved version, role, date and SHA-256 hash are checked in code. The bundled approval is synthetic demonstration approval, not client consent. Do not pass approval or pause overrides from a webhook. Run a signed client configuration review before adding real recipients.

JSON pins scheduleTrigger 1.3, webhook 2.2, Code 2, dataTable 1.1, Switch 3.5, HTTP Request 4.5, Slack 2.3 and emailSend 1. Match these to installed versions on import; they were not remotely inspected. The SDK graph is generated from the same graph and sources; actual SDK compilation was not available locally.

## Cost per run

[measured in our run] Mean local compute time 2.377 ms; p95 4.927 ms across 28 watchdog check cycles on Node v24.22.1, linux/x64, Intel(R) Xeon(R) Processor. Model cost £0; paid API cost £0. These timings include local fixture processing and stub retries, not live network latency or n8n overhead.

Hosting assumption, not a quote: £0.02 per compute hour plus £5 fixed allocation per month, including an independent monitor. At 2,976 scheduled watchdog check cycles in December 2026 (every 15 minutes), measured mean compute converts to £0.000000013 per cycle under that assumed rate. With the fixed allocation, estimated cost is £0.00168012 per cycle and £5.00003930 per month. Estimated monthly range: £5.00000000–£7.00005501; the floor includes the fixed commitment. No hosting invoice was measured. Real supplier plans and retry volume must replace these assumptions.

Unit: watchdog check cycles. Costs describe operation, not a separate module offer or a proven business saving.

## How to sell this

### Who buys

The office manager at a small service firm already using a Sharpr enquiry, booking or workflow install; they are also the daily user.

### The trigger pain

An expected enquiry or reminder stops appearing and a customer notices first.

### Offers

| Module | Availability | What is included |
|---|---|---|
| Heartbeat | Included free in a parent Sharpr enquiry/booking/workflow install | Failure and last-success checks, expected-traffic windows, digest preparation and external check-in setup |
| Premium / VIP | Not offered on these figures | Wider scope needs a separate assessment using real volumes |

There is no separate module fee or automatic fix promise. Installation timing follows the parent build and access readiness.

### Objections and answers

- “We already have error emails.” This also watches missing expected successes and a stopped watcher.
- “Will it interrupt a quiet day?” Approved windows and holidays suppress absence alerts; real execution errors still appear.
- “Does green mean the booking landed?” No. This checks execution metadata; someone must verify the business result.
- “Who fixes it?” Your agreed workflow maintainer. The module prepares findings for that person.
- “What if the alert route fails?” Route-health metadata can select a fallback preparation; real delivery still needs monitoring and a rehearsal.

### Example outreach templates

Example templates – adapt before use. These are never sent automatically.

**Warm / consultative:** [First name], when an expected enquiry stops arriving, who checks whether the workflow ran? We can include a small health watch in [Firm]'s existing workflow install and agree who investigates a flag.

**Short direct opener:** [First name], would a visible check for stopped workflows help [Firm]? The demo shows failure and quiet-day handling with made-up data. A person stays responsible for fixes.

## Case-study blurb

Fenwick Plumbing is made up; this is a real local build. Its health watch handled 26/26 supplied synthetic cases exactly, caught 12/12 alert-required cases and kept 6/6 quiet cases quiet [measured in our run]. The useful limit is explicit: a successful execution can still miss its business outcome. This included module flags execution problems, while a person owns investigation and repair.
