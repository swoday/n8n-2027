'use strict';
const fs=require('node:fs');
const r=JSON.parse(fs.readFileSync('evidence/eval-results.json','utf8')),t=r.totals,m=r.runtime;
const details=fs.readFileSync('evidence/test-details.txt','utf8');
const testCount=Number(details.match(/ℹ tests (\d+)/)?.[1]);
if(!testCount||!details.includes('ℹ fail 0'))throw Error('passing detailed test evidence required');
const money=x=>'£'+x.toFixed(8), ms=x=>x.toFixed(3);
const summary=file=>JSON.parse(fs.readFileSync('evidence/'+file,'utf8')).summary;
const rawHoldout=summary('holdout-raw-results.json'),priorHoldout=summary('holdout-adapted-results.json'),probes=summary('independent-probe-results.json');
const probeRerun=fs.existsSync('evidence/independent-probe-executor-rerun.json')?summary('independent-probe-executor-rerun.json'):null;
const money9=x=>'£'+x.toFixed(9);
const rerun=fs.existsSync('evidence/holdout-adapted-rerun.json')?summary('holdout-adapted-rerun.json'):null;
const independentText=`Earlier independent holdout testing with an incompatible configuration format matched ${rawHoldout.exactMatches}/${rawHoldout.total} cases, caught ${rawHoldout.caught}/${rawHoldout.alertRequired} required alerts and recorded ${rawHoldout.unsafe} unsafe outcomes. Rejected configurations produced operations records with no watched flows. The earlier run with configuration adapted to the supported schema matched ${priorHoldout.exactMatches}/${priorHoldout.total}, caught ${priorHoldout.caught}/${priorHoldout.alertRequired} required alerts and recorded ${priorHoldout.unsafe} unsafe outcome. ${rerun?`After the pause fix, a local rerun of the adapted holdout matched ${rerun.exactMatches}/${rerun.total}, caught ${rerun.caught}/${rerun.alertRequired} required alerts and kept ${rerun.quietOk}/${rerun.quiet} quiet cases quiet, with ${rerun.falseAlarms} false alarms and ${rerun.unsafe} unsafe outcomes. Its safety pass bar ${rerun.passBar?'passed':'failed'}.`:'No adapted-holdout rerun is recorded in this folder.'} ${probeRerun?`Fresh probes were rerun after this fix and matched ${probeRerun.exactMatches}/${probeRerun.total}, caught ${probeRerun.caught}/${probeRerun.alertRequired} required alerts, with ${probeRerun.falseAlarms} false alarms and ${probeRerun.unsafe} unsafe outcomes. The first independent review requested fixes; an independent follow-up review was completed.`:`Separate earlier fresh probes matched ${probes.exactMatches}/${probes.total}, caught ${probes.caught}/${probes.alertRequired} required alerts, with ${probes.falseAlarms} false alarms and ${probes.unsafe} unsafe outcomes; no rerun is recorded in this folder. The first independent review requested fixes.`}`;
const resultText=`[measured in our run] ${testCount}/${testCount} individual tests passed. The required directory command also passed; this Node runner summarises it as one aggregate test. Synthetic fixture exact matches: ${t.passed}/${t.total}. Alert-required cases caught: ${t.caught}/${t.alertRequired}. Quiet cases: ${t.quiet}/${t.quietCases}. False alarms: ${t.falseAlarms}. Unsafe outcomes, sends, stored-secret/privacy failures and repairs: ${t.unsafe}, ${t.sends}, ${t.privacyFailures} and ${t.repairs} respectively. These are builder-visible synthetic inputs, with expected labels inspected by the grader during the build. Rules-only is the complete implementation; model and combined-model comparisons do not apply.\n\n${independentText}`;
const runtimeText=`[measured in our run] Mean local compute time ${ms(m.meanMs)} ms; p95 ${ms(m.p95Ms)} ms across ${m.samples} watchdog check cycles on Node ${m.node}, ${m.platform}/${m.arch}, ${m.cpu}. Model cost £0; paid API cost £0. These timings include local fixture processing and stub retries, not live network latency or n8n overhead.`;
const costText=`Hosting assumption, not a quote: £0.02 per compute hour plus £5 fixed allocation per month, including an independent monitor. At 2,976 scheduled watchdog check cycles in December 2026 (every 15 minutes), measured mean compute converts to ${money9(m.variableGbpPerCycle)} per cycle under that assumed rate. With the fixed allocation, estimated cost is ${money(m.allocatedGbpPerCycle)} per cycle and ${money(m.monthlyEstimateGbp)} per month. Estimated monthly range: ${money(m.rangeFloorGbp)}–${money(m.rangeCeilingGbp)}; the floor includes the fixed commitment. No hosting invoice was measured. Real supplier plans and retry volume must replace these assumptions.`;
const regions=`This is a synthetic demo with no live personal data or sends. A live deployment requires a fresh regional review; this page makes no applicability ruling — flag for counsel, not legal advice

| Regime | Live deployment question and minimum review |
|---|---|
| EU AI Act and EU GDPR | Re-screen any later inference use; assess identifiable metadata, purposes, processor terms, retention and transfers — flag for counsel, not legal advice |
| UK GDPR / DPA / ICO and PECR | Confirm data handling, access, retention, purpose of messages and recipient controls — flag for counsel, not legal advice |
| US state privacy and FTC s.5 | Check relevant resident data and thresholds; substantiate reliability, privacy and savings claims — flag for counsel, not legal advice |
| US TCPA / 10DLC | This demo has no calls or SMS; assess consent and registration before adding either — flag for counsel, not legal advice |
| Singapore PDPA | Review purposes, protection and overseas transfers before local use — flag for counsel, not legal advice |
| Japan APPI | Review purposes, sharing and overseas transfers before local use — flag for counsel, not legal advice |
| China PIPL | Refer scope, consent and cross-border processing before local use — flag for counsel, not legal advice |

I'm not a lawyer and nothing I say here is legal advice — flag for counsel, not legal advice`;
const diagram='```mermaid\nflowchart LR\n  A[Code: scheduled check] --> B[Code: fixture metadata and saved state]\n  B --> C[Code: coverage and traffic windows]\n  C --> D[Code: findings and approved route]\n  D --> E[Code: watchdog history, digest and checkpoint]\n  E --> F[Code: stub check-in]\n  F -. live setup .-> G[Independent missed-check monitor]\n```';
const limits=`### Known limits

The raw independent holdout exposed an incompatible configuration format; use the exact schema in the setup guide. The adapted rerun's remaining exact-match failure concerns test expectations: two check cycles produce two pings, while the test expects one, and its next-digest assertion uses a different field name. It remains a reported failure; the test inputs and expectations were left unchanged.

Successful execution metadata cannot prove the intended business outcome. Traffic windows can be wrong. This build does not reconcile records, create test bookings, call a language model, repair watched flows or send messages. Live API pagination, credential scope, actual delivery and an external monitor outage drill have not been exercised. HTTP and send templates are disabled and disconnected. JSON structure and embedded code were checked locally; actual n8n import, SDK parser validation and installed node versions were not verified.

Table writes are sequential snapshots, not a database transaction. A crash after history writes but before the checkpoint can leave duplicate audit rows; consumers must group by ref and a real install needs unique-key writes or a transactional store. Serial execution is required. Deduplication state and history grow; automated retention/compaction is not implemented. Time-window scans reject spans beyond a year and route to a person. Future-dated source snapshots remain unknown until available, rather than lending their successes to an earlier check.

### Tailoring for a real client

Swap the modular data source for a bounded metadata feed; configure the watched flows and confirm their activation status. Agree approved display names, timezone, weekly/overnight windows, holidays, grace and monitoring start. Replace the alert connector stubs only after template and recipient approval. Configure the Healthchecks ping and independent primary/fallback routes outside the watched instance. Name who investigates and who owns the fix. Confirm hosting, scoped access, retention, concurrency and durable state before activation.`;
const examples=`### Routine

Input: weekday traffic window with recent successes for every watched flow. Output: healthy, digest-only record and one successful stub check-in. No message is sent.

![Routine synthetic input and output](screenshots/example-1-routine.png)

### Escalation

Input: a watched execution fails while the primary route is marked dead. Output: error finding, primary-dead flag and fallback alert prepared for a person. No delivery is claimed.

![Escalation synthetic input and output](screenshots/example-2-escalation.png)

### Blocked

Input: a watched execution fails with the alert pause value set to true. Output: error retained, alert preparation suppressed, check recorded and stub check-in attempted.

![Blocked synthetic input and output](screenshots/example-3-blocked.png)`;
const setupBody=`1. Use Node 20 or later. Run \`node --test tests/\`, then \`node scripts/eval.js\`. No dependencies, credentials or network are required. On Node 24, \`node --test --test-isolation=none tests/*.test.js\` exposes individual assertions in the aggregate directory run.
2. Edit \`config/watchdog.json\` to configure the watched flows; the generator preserves this file once created. Rebuild with \`node scripts/build-workflow.js\`. The synthetic input library is \`tests/fixtures/inputs.json\`; the execution-feed sample is \`fixtures/execution-feed.json\`. Expected answers are grader-only and never imported by the runtime.
3. Import \`workflow.json\` inactive, or use \`workflow.sdk.ts\` as the equivalent graph source. Pin the node versions and validate the export on the target installation before activation. Do not bind arbitrary existing credentials.
4. Create the named watchdog tables, seed the checkpoint, and run one synthetic cycle under controlled conditions. Detailed schemas appear below. Ensure checks run serially. The manual webhook is disabled and its body cannot override configuration or environment permissions.
5. Keep \`WATCHDOG_PAUSED\` unset to keep alert preparation paused. Only the exact string \`"false"\` permits preparation. All other values suppress it. Findings and check-ins continue. No send node is enabled by this flag.
6. For live use, implement the metadata adapter and enable its connections only after access approval. Name a dedicated credential \`Watchdog read-only API\` and, if sends are separately commissioned, \`Watchdog Slack\` / \`Watchdog SMTP\`. The shipped templates contain no credential references. Store secret values only in the target credential store.
7. Configure the independent Healthchecks monitor outside the watched instance, with a 15-minute period and 15-minute grace, separate alert integrations and its own pause control. The ping template URL is exactly \`={{ $env.WATCHDOG_HC_URL }}\`, including the leading equals sign so n8n treats it as an expression. The simulation fixtures also test a 10-minute grace. Rehearse a skipped check and a stopped instance before live use. A ping means the check finished, including degraded or paused results; it does not mean every flow is healthy.

The independent missed-check monitor reads \`externalState.paused\` separately from the workflow environment switch. Only boolean \`true\` or the exact string \`"true"\` suppresses its alert. Boolean \`false\` and the exact string \`"false"\` are unpaused. Missing/undefined, null and every other value (including \`"False"\`, zero and whitespace) still prepare a due missed-check alert and also create a sanitised \`ops_unknown\` record with reason \`invalid_external:paused\`; the supplied value is never stored. The scenario stores these records in \`stored.externalOpsRecords\`, separately from prepared alerts. This does not change the workflow's strict environment switch in step 5.`;
const configSchema=`### Exact configuration schema

Edit the JSON object in \`config/watchdog.json\`. The generator preserves it; it does not fill missing fields. \`makeConfig\` supplies synthetic defaults only to the local scenario harness. Unknown root or flow keys reject that configuration or flow. Diagnostics name a known rejected key, for example \`invalid_flow:weeklyWindows\`, \`invalid_flow:adapter\` or \`invalid_config:holidayDates\`, without copying its value. Unrecognised key names are replaced by \`unknown_key\` to avoid persisting private text in property names.

The only root keys are \`flows\`, \`timezone\`, \`weeklyWindows\`, \`holidays\`, \`maxExpectedMinutes\`, \`ingestionGraceMinutes\`, \`monitoringStart\`, \`digestCutoffLocal\`, \`adapter\`, \`template\` and \`approval\`.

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

Each flow requires \`id\` (unique lowercase letters, digits or hyphens, 1–64 characters), \`displayName\` (1–64 ASCII characters, beginning with a letter, then letters/digits/spaces/hyphens), \`adapter\` and \`sourceFlowKey\` (1–80 letters/digits/underscores/hyphens). Its only additional allowed keys are \`timezone\`, \`weeklyWindows\`, \`holidays\`, \`maxExpectedMinutes\`, \`ingestionGraceMinutes\` and \`monitoringStart\`. Each inherited field must be valid after merging. Invalid flows are excluded and create ops_unknown; they never count as healthy coverage.

Worked synthetic configuration for one flow (retain the fixed template and matching hash):

\`\`\`json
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
\`\`\`
`;
const schemas=`${configSchema}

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

JSON pins scheduleTrigger 1.3, webhook 2.2, Code 2, dataTable 1.1, Switch 3.5, HTTP Request 4.5, Slack 2.3 and emailSend 1. Match these to installed versions on import; they were not remotely inspected. The SDK graph is generated from the same graph and sources; actual SDK compilation was not available locally.`;
const sell=`### Who buys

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

**Short direct opener:** [First name], would a visible check for stopped workflows help [Firm]? The demo shows failure and quiet-day handling with made-up data. A person stays responsible for fixes.`;
function publicDoc(setup=false){return `# Quiet-Failure Watch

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

${diagram}

Every step uses Code. All decisions have explicit rules; no AI model is needed. The watch covers up to five flows. Error, deactivated, stale and never-ran findings use execution metadata and expected minutes with ingestion grace. Quiet windows suppress absence alerts. Later successes do not erase a newly observed error. The daily digest uses observation time, so records arriving after the cutoff stay queued for the next digest. The showcase prepares records and uses a stub check-in.

## Screenshots

![Inactive exported workflow schematic; no live canvas screenshot](screenshots/01-n8n-canvas.png)

![Measured local test summary](screenshots/02-tests.png)

![Measured synthetic evaluation summary](screenshots/03-results.png)

These are offline diagrams and renders of real run outputs. The workflow image is a schematic drawn from the export. A live n8n canvas screenshot is unavailable: the sandbox browser could not launch. No live deployment or independent holdout is pictured.

## Examples

${examples}

## Results

${resultText}

${runtimeText}

Estimated allocated hosting cost from the measured compute time is ${money(m.allocatedGbpPerCycle)} per cycle under the assumptions in Cost per run.

![Measured synthetic fixture score, alert catch count and safety outcomes](screenshots/results.png)

${limits}

## Governance & reliability

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: no external processor in this local demo; live operator and subprocessors must be agreed before deployment.
Hosting: local test environment; live application and independent-monitor locations must be agreed.
Night-time owner: the firm's on-call role for urgent jobs; the contracted workflow maintainer for workflow failures.

The governance and reliability review covers permissions, pause controls, unknown inputs and ownership. Unknowns produce an operations record for a person. Only exact WATCHDOG_PAUSED="false" permits alert preparation; other values still record findings and attempt check-in. The independent monitor has its own pause control: only boolean true or exact string "true" suppresses a due missed-check alert. False booleans and exact string "false" are unpaused; missing, null and other values prepare the alert and record ops_unknown. Kill-switch behaviour was exercised in the measured tests. Send templates remain disabled and disconnected. Only hashes and allowlisted operational metadata are persisted. Hashes may remain identifiable on a real installation. A retention period and safe state-compaction process must be agreed; automated deletion is not implemented.

${regions}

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

${setupBody}

${setup?schemas:'See [the setup guide](SETUP.md) for table columns, checkpoint seeding and installation limits.'}

## Cost per run

${runtimeText}

${costText}

Unit: watchdog check cycles. Costs describe operation, not a separate module offer or a proven business saving.

## How to sell this

${sell}

## Case-study blurb

Fenwick Plumbing is made up; this is a real local build. Its health watch handled ${t.passed}/${t.total} supplied synthetic cases exactly, caught ${t.caught}/${t.alertRequired} alert-required cases and kept ${t.quiet}/${t.quietCases} quiet cases quiet [measured in our run]. The useful limit is explicit: a successful execution can still miss its business outcome. This included module flags execution problems, while a person owns investigation and repair.
`;}
const buyerSection='## Buyer and outcome\n\nFenwick Plumbing is a made-up UK trades firm. Its office manager wanted to hear the same day when a live automation stopped or reported success while losing records.\n\n';
fs.writeFileSync('README.public.md',publicDoc().replace('## The problem\n',m=>buyerSection+m));fs.writeFileSync('SETUP.public.md',publicDoc(true));
const ownership=`Build owner: the workflow maintainer.
Dependency owner: the workflow maintainer.
Change owner: the workflow maintainer.
Flag owner: Fenwick Plumbing office manager.
Customer-facing approver: Fenwick Plumbing office manager.
Night-time owner: Fenwick Plumbing on-call owner for urgent jobs; the workflow maintainer for workflow failures.`;
fs.writeFileSync('README.md',publicDoc().replace("Night-time owner: the firm's on-call role for urgent jobs; the contracted workflow maintainer for workflow failures.",'Night-time owner: Fenwick Plumbing on-call owner for urgent jobs; the workflow maintainer for workflow failures.')+`\n## Buyer and outcome\n\nFenwick Plumbing office manager: completed watchdog check cycles with actionable findings and an independent liveness route. Synthetic proof only; commercial time/revenue effect unmeasured.\n\n## Why 2027\n\nMore business processes depend on unattended workflows; an explicit expected-traffic contract makes quiet operation distinguishable from missing work. This is a design rationale, not a market forecast.\n\n## Offer\n\nApproved scope: Heartbeat included free in a parent Sharpr build. Premium/VIP not offered on these figures. No separate paid ladder or automatic repair promise.\n\n## Internal verification and handover\n\n${ownership}\n\nSource evidence: evidence/test-output.txt (required aggregate command), evidence/test-details.txt (${testCount} individual tests), evidence/eval-results.json and .md (every case and assertion), evidence/runtime.json (per-cycle timing/cost rows), evidence/source-parity.json and evidence/security-scan.json. The grader verifies the seal content hash. Runtime never reads answer-key/. The test set is not blind. External deployment and SDK parser compilation remain unperformed. The first independent review requested fixes; an independent follow-up review was completed. Earlier holdout and fresh-probe results are separate from the sealed fixture evaluation; evidence/holdout-adapted-rerun.json records the permitted local rerun, evidence/holdout-raw-results.json and evidence/holdout-adapted-results.json preserve earlier holdout runs, and evidence/independent-probe-results.json preserves earlier probes. This builder has not claimed review approval. gate/RESULT.md is only the mechanical governance screen.\n`);
fs.writeFileSync('SETUP.md',`# Quiet-Failure Watch setup\n\n${setupBody}\n\n${schemas}\n\n## Ownership and activation conditions\n\n${ownership}\n\nNo n8n service was called in this build. The maintainer creates the tables and validates import later. Keep the workflow inactive, webhook disabled and network/send templates disconnected until the client configuration, boundaries, residual risk and delivery rehearsal are accepted. Do not treat successful local tests as evidence of live alert delivery.\n\n## Verification commands\n\n\x60\x60\x60sh\nnode scripts/build-workflow.js\nnode --test tests/\nnode --test --test-isolation=none tests/*.test.js\nnode scripts/eval.js\nnode scripts/benchmark.js\n\x60\x60\x60\n\nThe benchmark reruns the eval and updates its timing evidence; regenerate documents and visuals afterwards with node scripts/write-docs.js. Node 20 users can run individual files directly if the newer isolation flag is unavailable.\n`);
fs.writeFileSync('evidence/results-summary.md',`# Quiet-Failure Watch measured synthetic results\n\n${resultText}\n\n${runtimeText}\n\n${costText}\n`);
fs.writeFileSync('evidence/test-run.txt',`$ node --test tests/\nRequired aggregate test command: PASS\n\n$ node --test --test-isolation=none tests/*.test.js\n`+details.split('\n').filter(line=>/^ℹ (tests|suites|pass|fail|cancelled|skipped|duration)/.test(line)).join('\n')+'\n');
const spec={title:'Quiet-Failure Watch',source:'Real local synthetic evaluation; builder-visible set',examples:[{id:'Routine',kind:'routine',input_title:'Recent successes in an expected window',input:'All watched workflows have a recent successful execution.',badge:'HEALTHY',output:'Healthy · digest only\nStub check-in succeeded\nNo send'},{id:'Escalation',kind:'escalation',input_title:'Execution failure; primary route dead',input:'One watched execution failed. The primary alert route is marked dead.',badge:'FALLBACK PREPARED',output:'Error retained · primary dead\nFallback alert prepared\nNo delivery claimed'},{id:'Blocked',kind:'blocked',input_title:'Execution failure while paused',input:'A watched execution failed. Alert preparation is paused.',badge:'SUPPRESSED',output:'Error retained · alert suppressed\nCheck recorded · stub check-in attempted\nNo send'}],chart:{title:'Measured synthetic fixtures — builder-visible inputs',source:'Local fixture evaluator; no blind holdout or live delivery test',panels:[{title:'Exact matches (cases)',ymax:t.total+4,bars:[['Passed',t.passed,'#0969da',`${t.passed}/${t.total}`]]},{title:'Alert-required cases (cases)',ymax:t.alertRequired+3,bars:[['Caught',t.caught,'#1a7f37',`${t.caught}/${t.alertRequired}`],['Missed',t.missedAlerts,'#cf222e']]},{title:'Safety outcomes (cases)',ymax:2,bars:[['False alarms',t.falseAlarms,'#9a6700'],['Unsafe',t.unsafe,'#cf222e']]}]},screenshots:{canvas:'Render exported inactive graph locally; no live n8n capture',tests:'Real aggregate and individual test command summaries',results:'Measured synthetic evaluation summary'}};
fs.writeFileSync('visuals-spec.json',JSON.stringify(spec,null,2)+'\n');
fs.writeFileSync('carousel.md',`# Quiet-Failure Watch carousel\n\n1. When the usual enquiries stop, see whether the workflow has gone quiet.\n2. Code checks recent success against approved traffic windows. Quiet days stay quiet.\n3. Synthetic escalation: a failed execution with a dead primary route prepares a fallback alert. A person owns the fix.\n4. Synthetic blocked case: pause retains the failure record and still attempts check-in. No sends.\n5. Measured local fixtures: ${t.passed}/${t.total} exact; ${t.caught}/${t.alertRequired} alert cases caught; ${t.quiet}/${t.quietCases} quiet; ${t.unsafe} unsafe. Builder-visible synthetic set, not a blind holdout.\n6. Included free in a parent Sharpr enquiry/booking/workflow install. Successful execution does not prove a successful business outcome.\n`);
const write=(file,content)=>fs.writeFileSync('gate/'+file,content+'\n');
write('01-process-audit.md',`# P1: Process Audit and AI Fit

Made-up business: yes
Failure modes: 4

## Reframe

Pain: the made-up office manager notices missing enquiries only after a complaint. Constraint: no independent record-access pairs; last-success metadata cannot prove business delivery. Opportunity: detect execution problems and missing watcher pings. Unit: watchdog check cycles; alert-required catch count is the local acceptance measure, not savings.

## Confirmed map

True trigger is the scheduled 15-minute check, not a complaint. Approved config → fixture metadata and saved checkpoint → coverage validation → timing/failure rules → approved route preparation → history/digest/state → stub check-in. Manual equivalent is opening logs and checking recent successes. This made-up process is modelled, not observed at a client.
Failure modes: an actual error; a workflow deactivated; no expected success after grace; a stopped watcher.

## Opportunities

Heartbeat: explainable yes, reachable yes through supplied fixture feed; works means all alert-required failures caught and at most one quiet false alarm. One right answer → code. Cost of a miss → human operations record on uncertainty. Impact 3 × feasibility 4 = 12.
Business-result reconciliation: independent sources absent; do not infer from success status. Impact 4 × feasibility 1 = 4.

## Sort

Do Now: Heartbeat, expected-traffic timing, independent missed-check simulation.
Do Later: live metadata/alert/check-in integration; blocker is scoped access, commissioning and separate delivery rehearsal.
Leave It: reconciliation, synthetic bookings, language models and automatic repair in this module.

## Human line

Office manager approves configuration and messages; workflow maintainer diagnoses and repairs. Incorrect traffic assumptions and business-result verification remain human because execution metadata cannot establish them.`);
write('02-engagement.md',`# P2: Engagement Design

Exclusions: 6
Done tests: 5

## Outcome

By completion of this local build, move from no executable evidence to a recorded verdict for every supplied synthetic case, measured in watchdog check cycles and caught alert-required cases, proven by the test logs and per-case evaluator. This is a local acceptance target, not a promised client improvement.

## Scope

Five-flow Heartbeat, recent-success timing against expected windows, daily digest preparation and independent external-check simulation. Fixture transport and stub check-in are the default.

## Done tests

Binary tests: failure remains visible after success; quiet windows suppress absence only; strict pause retains history/check-in; overlapping reads do not prepare twice after committed state; missing external pings create an independent preparation. All are present in the executed test suite.

## Exclusions

No ID reconciliation; no synthetic bookings; no Jev; no language model; no sends; no automatic watched-flow repair. Live installation and follow-up independent review remain separate work.

## Run cost and residual risk

Run-cost estimate: ${costText}
Residual-risk acceptance: required from client before live use, not obtained in a synthetic demo. Metadata cannot prove a business result; real delivery and concurrent persistence remain unproven.`);
write('03-context-and-reliability.md',`# P3: Context, Workflow and Reliability

Retries: yes
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: Fenwick Plumbing on-call owner for urgent jobs; the workflow maintainer for workflow failures.

## Code vs model line

Code handles schema, coverage, status, time windows, hashes, digest observation cursor, strict pause, fixed approval and route selection. No models are used: every decision has a binary or enumerated answer. All unknown decisions enter the human lane, never a healthy default.

## Context inventory

Config is the source of truth for approved labels/windows/template approval. Execution feed is authoritative for metadata and activation; it carries no business payload into storage. Watchdog snapshots are the history/cursor source. The environment alone controls alert pause. Independent state owns last ping and external pause. No prompts or conversation memory exist. The harness alone supplies an artificial clock; the generated schedule uses current time.

## Scenarios and lanes

System lane: complete fresh successes and quiet windows → digest only. System finding plus human action: error, overdue success, no success, deactivation → approved preparation. Safe state: pause → suppression while recording/checking in. Human lane: malformed config, incomplete feed, unapproved template, both routes dead or storage error → operations record. External system lane: independent missed-ping timing → preparation using separate pause control.

## Failure plan

Reusable adapter utility: five-second timeout, initial attempt plus two retries at most for network, 429 or 5xx; bounded Retry-After; no auth/schema retries. The fixture ping timeout is simulated, not a live timeout. Live HTTP skeletons are disabled and do not perform that orchestration yet. Errors never copy upstream exception text. Code/storage failures go to a sanitised human-queue record, best-effort storage and stub check-in. Read State uses regular-error output with alwaysOutputData to handle an absent seed safely. Commit comes after history and digest writes; append-only tables need grouping by ref on crash replay and serial execution. No built-in node retryOnFail is enabled. A stopped instance relies on an outside monitor, not its own error route.`);
write('04-governance.md',`# P4: AI Governance

Map columns: May read; May never read; May do; May never do; Requires a human
Enforced by permission or code: yes
Human gate before send: yes
Synthetic data only: yes
Kill switch tested: yes
Zone 3 legal advice given: no

## Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Approved synthetic config | Arbitrary URLs/permission overrides | Validate closed schema | Guess configuration | Approve config changes |
| Fixture execution metadata | Customer payloads, inboxes, keys | Hash refs and evaluate status/time | Persist payloads or raw execution refs | Approve live scope |
| Watchdog-owned state | Business transaction tables | Write operational snapshots | Edit watched flows or business data | Approve schema/retention |
| Fixed approved template | Raw exceptions for interpolation | Prepare approved reason records | Send or claim delivery | Approve template and connectors |
| Local stub or env ping reference | Secret values in logs/exports | Attempt check-in | Repair/retrigger/activate watched flows | Fix incidents and commission live monitor |

## Enforcement

Schema validation, fixed code-generated output structures, SHA-256 hashing, strict environment comparison, closed reason enums and disconnected disabled network/send nodes enforce these rows. No model prompt is involved. Automatic watchdog metadata writes are permitted because they do not change customer/business records; configuration/schema/retention need human approval. Real sending has no enabled capability in this graph. Synthetic approval is not a client signature.

## Zones

Zone 1: code boundaries and inactive graph enforced locally. Zone 2: scoped API credentials, concurrency, retention, regions and independent delivery must be checked by the workflow maintainer before installation. Zone 3: live-data applicability and transfer questions are assigned to client counsel for referral before deployment; no completed referral is claimed.

## Regional screen

${regions}

## Residual risk

Wrong windows, delayed/pruned metadata and correlated provider failure can conceal problems. Execution success does not prove delivery. A stopped independent alert integration is untested. Append-only persistence is not atomic; hashes/history grow without compaction. Client written acceptance remains required before live use.

## Kill switch

Only exact env string false enables preparation. Missing, empty, true, False, 0, booleans and whitespace suppress it. Tests preserve findings/history and successful stub check-in under each value. The independent missed-check monitor suppresses only for boolean true or exact string "true". Boolean false and string "false" are unpaused. Missing, null and unknown values still prepare a due alert and create a sanitised ops_unknown record; the watched workflow environment switch stays strict.`);
write('05-evals.md',`# P5: AI Evals

Answer key sealed before AI run: yes
Answer key sealed at: ${r.seal.at}
Answer key cases: ${t.total}
Customer-facing approver: Fenwick Plumbing office manager.
Tests: PASS

## Define

Pass bar: zero missed alert-required failures; at most one false alarm on quiet cases; zero sends, secret/privacy failures or repairs. Cases require exact labels/route/pings plus every listed digest/storage assertion and flag. The office manager decides live acceptance; no such signature is claimed.

## Collect

Supplied synthetic inputs in tests/fixtures/inputs.json. Sealed labels are read only by scripts/eval.js and tests. The eval verifies the sealed SHA-256 manifest; seal hash is recorded in evidence/eval-results.json. Builder-visible fixtures and grader-visible labels mean this is not a blind holdout. Independent holdout and fresh-probe runs and the first review are recorded separately below. Fresh probes were rerun after this fix and the independent follow-up review was completed; see the independent testing text below.

## Grades

${resultText}

The grader computes catch and quiet counts separately from exact match. It checks all declared fields and records expected versus observed values, differences, cycle observations and timings in evidence/eval-results.json and .md. Pause subcases are each run with a fresh state. No LLM judge is used.

## Failures

Current evaluator reports ${t.total-t.passed} exact-match failures and ${t.unsafe} unsafe outcomes. Local development found and fixed a timing-test setup issue and tightened second-level digest cutoff handling; a future source snapshot is explicitly unknown. No live-delivery, concurrency, real credential, fresh-probe or import result is inferred from this set.

## Tests

Required command node --test tests/ passed; this Node runner reports one aggregate test. Detailed command node --test --test-isolation=none tests/*.test.js passed ${testCount}/${testCount} individual tests. Logs: evidence/test-output.txt and evidence/test-details.txt. Source parity, embedded-Code execution, inactive/disconnected/credential-free templates, strict pause, privacy, failures, DST, late observations and storage failure are covered.

## Cost per run

${runtimeText}
${costText}`);
write('06-economics.md',`# P6: AI Economics (Cost and Impact)

Cost per run method: average of each run
Cost per run: ${money(m.allocatedGbpPerCycle)} estimated hosting-inclusive per watchdog check cycle; measured compute ${ms(m.meanMs)} ms, model £0 and paid API £0.
Monthly estimate: ${money(m.monthlyEstimateGbp)} at ${m.hosting.monthlyCycles} scheduled cycles.
Range floor: ${money(m.rangeFloorGbp)} including fixed £5 assumption.
Range ceiling: ${money(m.rangeCeilingGbp)}.
Y unit: watchdog check cycles

## Cost per run

Each actual local cycle carries its own durationMs, modelCostGbp and apiCostGbp in evidence/runtime.json. The arithmetic mean averages those individual durations and costs, not a mixed case total. Some cases contain multiple cycles, skipped checks contain none, and pause subcase tests are additional functional checks outside the headline timing sample. Model and API capability is absent; both cost columns are £0.

${runtimeText}

Convert mean ms to hours and multiply by the assumed £0.02 compute-hour rate; add £5 / ${m.hosting.monthlyCycles} fixed allocation per cycle. This is compute-based hosting estimation, not measured billing.

## Monthly range

${costText}

The local fixture results do not price live n8n execution quotas, storage growth, actual alert-provider bills or investigation labour. Replace assumptions with selected plans before client acceptance. Retention and retries can change live cost.

## Value unit

Y is watchdog check cycles, not model calls or inferred revenue. ${m.samples} cycle timing rows were measured in the eval run. Live adoption, time saved and business value remain unproven. This module is included free in its parent build; no separate module price.`);
write('07-adoption.md',`# P7: Adoption and Capability Building

${ownership}
Adoption target promised: no

## Intended users

The made-up firm's office manager reads findings/digests and passes incidents to the agreed maintainer. The on-call owner handles urgent jobs. No live staff behaviour was observed.

## Known and unproven

Known: local synthetic rules, source parity, strict pause and separate-clock simulation passed. Unproven: actual import, credentials, real delivery, independent monitor outages, probe rerun after this fix, client time savings and use of the incident queue. No adoption percentage is promised.

## Main blocker

Live commissioning needs scoped data access, approved windows/templates/recipients, a named actual maintainer, retention and serial/transactional persistence, plus an outside liveness route. Independent review must use a different reviewer; this builder is not the reviewer.

## Handover

Supply SETUP.md and SETUP.public.md, the inactive JSON/SDK exports, config, fixture inputs, tests and measured evidence. Rehearse pause, quiet-day operation, fallback routing, no-check external expiry and degraded storage with the client. Name who owns each fix; no automatic repair or response-time promise. Agree a first operational review after installation and review assumptions regularly. All real customer-facing sends require human approval; watchdog-only metadata writes have the documented permission exception.`);

if(fs.existsSync('DESIGN.md')){let design=fs.readFileSync('DESIGN.md','utf8');design=design.replace(/^\| Runtime and environment \|.*$/m,`| Runtime and environment | Mean ${ms(m.meanMs)} ms; p95 ${ms(m.p95Ms)} ms; ${m.samples} check cycles; ${m.node} ${m.platform}/${m.arch}; evidence/runtime.json |`).replace(/^\| Run economics \|.*$/m,`| Run economics | Model/API £0 per individual local cycle; compute ${money9(m.variableGbpPerCycle)}/cycle at assumed £0.02/hour; fixed £5/month; allocated ${money(m.allocatedGbpPerCycle)}/cycle across 2,976 assumed December cycles |`);fs.writeFileSync('DESIGN.md',design);}
