# Setup and operations: After-hours enquiry desk

Target: n8n 2.48.x with JavaScript Code nodes. Node 20+ for the local tests (no npm dependencies). Both workflows ship **inactive** with no credentials attached.

## 1. Run the tests first

```bash
node --test tests/          # 83 tests: thresholds, failure paths, repeat check, kill switch, templates, workflow parity
node scripts/eval.js        # 20-case acceptance set, offline test double (no network)
node scripts/build-workflow.js   # regenerates workflow.json, workflow.errors.json and workflow.sdk.ts from lib/desk.js
```

The offline test double checks wiring and decision rules only. For a live evaluation, set `JEV_API_URL` and `TYPESAFE_API_KEY` privately in your shell and run `node scripts/eval.js --live` and `node scripts/calibrate.js --live`. Never commit or print the key.

## 2. Data Table

Create one n8n Data Table named **`after_hours_log`**. The workflow selects it by name. Submissions and failures share it, told apart by `kind`. Use `ref` for the reference column (n8n reserves `id`).

| Column Name | Type | Description |
|---|---|---|
| `ref` | `string` | Unique execution or submission reference (e.g. `exec-...`) |
| `kind` | `string` | Record type: `"submission"` for intake rows or `"failure"` for workflow/storage errors |
| `receivedAt` | `string` | Server-assigned UTC ISO-8601 timestamp |
| `email` | `string` | Normalised lowercase email address (empty string if phone-only or invalid) |
| `phone` | `string` | Normalised phone digits (empty string if not provided or invalid) |
| `firstName` | `string` | Sanitised customer first name (max 40 alphanumeric chars, defaults to `"Customer"`) |
| `message` | `string` | Bounded enquiry excerpt (first 500 chars) for 24h token-set Jaccard deduplication |
| `label` | `string` | Canonical classification label (`genuine_after_hours`, `genuine_in_hours`, `urgent`, `spam`, `duplicate`, `malformed`, `oversized`, `unknown`, `safety_review`) |
| `route` | `string` | Execution route (`ack_prepared`, `alert_and_ack_prepared`, `log_only`, `human`, `paused_human`, `fixed_ack_prepared`, `alert_prepared_only`, `human_contact`, `human_with_internal_flag`) |
| `ackPrepared` | `boolean` | Whether a customer acknowledgement was prepared (`true` / `false`) |
| `alertPrepared` | `boolean` | Whether an urgent on-call alert was prepared (`true` / `false`) |
| `safetyTemplateId` | `string` | Specialised safety template identifier (`gas_safety` or `null`) |
| `templateVersion` | `string` | Approved template version from `config/desk.json` (`"v1.2-2026-11-30"`) |
| `reasons` | `string` | Comma-separated deterministic rule reason codes |
| `fault` | `string` | Fault code if `kind === "failure"`, else `null` |



## 3. Credentials (create by name; enter values privately)

- **`Fenmere Webhook Header Auth`** (HTTP Header Auth): protects the webhook. Put a server-side proxy in front of your website form that adds the header, and never expose the secret in browser code. Limit request bodies to 16 KiB at the proxy.
- **`Jev (TypeSafe) Header Auth`** (HTTP Header Auth): header `Authorization`, value `Bearer <your key>`. The request URL reads `JEV_API_URL` from the environment.

Check after import that n8n has not auto-attached an unrelated credential of the same type.

## 4. Environment settings

- `NODE_FUNCTION_ALLOW_BUILTIN=crypto`: lets Code nodes verify the SHA-256 hash of each approved reply template. If `crypto` is blocked, template checks fail closed and no acknowledgement is prepared.
- `DESK_PAUSED`: the kill switch. Only the exact value `false` runs the desk. `true`, missing or anything else pauses it: no AI call, no acknowledgement, no alert, but every enquiry is still logged and routed to a person. Start with `DESK_PAUSED=true`.
- `JEV_API_URL`: the TypeSafe System One endpoint.

## 5. Import and link

1. Import `workflow.errors.json` (the error workflow). Keep it inactive.
2. Import `workflow.json`. Keep it inactive.
3. In the main workflow's settings, set the error workflow to the one you imported in step 1.
4. Set the workflow **concurrency limit to 1** (or single-concurrency queue mode). The 24-hour repeat check assumes enquiries are processed one at a time.
5. The three email nodes (customer acknowledgement, urgent alert, failure alert) are disabled placeholders with no credentials and no connections. Wire them to your own mail or SMS provider only after a person has approved the wording and the send step. SMS also needs the client's own SMS account, quiet hours of 21:00 to 08:00 Europe/London and a counsel review of PECR, TCPA and A2P 10DLC.

## 6. Failure behaviour

- Every Data Table step has an error branch that records a failure row and returns HTTP 202 "Your enquiry has been received."
- AI calls: one attempt plus at most two retries on 429/5xx, 5-second timeout, no redirects. A failed or invalid response finalises the same log row as `unknown` / `human` with reason `jev_unavailable`, and no acknowledgement.
- A per-call cost cap (USD 0.01) is checked after each response. There is no running monthly ceiling in n8n, so set a spend limit on your provider account.

## 7. Before going live

- Validate both workflows in your n8n and run one synthetic test execution.
- Test the kill switch both ways.
- Re-run the live evaluation and the threshold calibration on your own made-up examples.
- Agree retention, access and the privacy notice for real enquiries.
