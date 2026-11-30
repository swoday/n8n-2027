# n8n Workflow Static Validation & Parity Report

- Validated at: `2026-11-30T15:47:44.278Z`
- Workflow name: `Support draft desk`
- Overall status: **PASS**
- Live n8n instance execution: **not run** (offline/CLI tests only; importing into n8n is a separate, manual step)

| Check | Status | Detail |
|---|---|---|
| Workflow name exact | **PASS** | Support draft desk |
| Workflow inactive by default | **PASS** | active=false |
| Zero send-capable, chat, or agent nodes | **PASS** | none |
| No credential IDs in workflow.json | **PASS** | verified |
| Webhook authentication headerAuth with Support desk webhook secret | **PASS** | headerAuth / Support desk webhook secret |
| Kill switch read via Set node expression before Code node | **PASS** | drafting_enabled=={{ $env.DRAFTING_ENABLED === 'true' && $env.DRAFTING_EMERGENCY_STOP !== 'true' }} |
| Code nodes do not directly access $env | **PASS** | verified |
| Jev Header Auth credential placeholder named correctly | **PASS** | Jev (TypeSafe) Header Auth |
| Jev Classify HTTP retryOnFail=true, maxTries=3, waitBetweenTries=1000, timeout=15000, url={{ $env.JEV_API_URL }} | **PASS** | retryOnFail=true, maxTries=3, wait=1000, timeout=15000, url=={{ $env.JEV_API_URL }} |
| Append Review Queue dataTableId uses resource locator {__rl:true, mode:"name", value:"support_draft_queue"} | **PASS** | {"__rl":true,"mode":"name","value":"support_draft_queue"} |
| No hostname or http(s):// URL literals anywhere in workflow.json or workflow.sdk.ts | **PASS** | verified |
| No API keys or secrets in workflow files | **PASS** | verified |
| Never combines alwaysOutputData with continueErrorOutput | **PASS** | verified |
| Graph parity between workflow.json and workflow.sdk.ts (13 nodes) | **PASS** | 13 nodes |
| Code node jsCode parity between JSON and SDK | **PASS** | verified |
