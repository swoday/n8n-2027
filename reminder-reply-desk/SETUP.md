# Reminder Reply Desk: setup (Google Sheet demo)

This is an unbound n8n Workflow SDK source with a locally generated JSON export. No workflow is deployed. It only appends drafts and staff records. No SMS provider, webhook or send node is present. All examples and references are synthetic.

1. Create a Google spreadsheet with the following tabs and exact first-row headers. Keep timestamp/start fields as plain text. `timestamp` and `created_at` use UTC ISO (for example `2027-02-09T15:00:00Z`); `start_local` uses London wall time (`2027-02-10T15:00`). `opted_out` is uppercase TRUE/FALSE text. References are synthetic identifiers, not phone numbers.

   | Tab | Headers, in order |
   |---|---|
   | inbound_replies | timestamp, from_ref, message |
   | outbound_drafts | to_ref, message, status, kind, route, urgent, source_row, created_at |
   | appointments | ref, from_ref, start_local, created_at, status, opted_out, service |
   | staff_queue | from_ref, message, route, urgent, reason, safety_check, source_row, created_at |

2. Run `node scripts/build-workflow.js --sheet-id YOUR_SHEET_ID` (or set build environment `SHEET_ID`). The default is the literal placeholder. The generated files are `n8n/workflow.sdk.ts` and `n8n/workflow.json`; both share the current libraries and frozen configuration. Rebuild after editing library code or safety configuration; the Code nodes contain a frozen copy of those files.
3. In an n8n environment with the Workflow SDK builder/importer, import or paste this SDK source and build the workflow named **Reminder reply desk (Sheet demo)**. The regular n8n JSON importer can use the locally generated `n8n/workflow.json`, which stays inactive with unbound credentials. The local generator supplies native IF types and expression prefixes; a real import was not attempted during this offline fix.
4. Leave the imported workflow inactive. Bind **Google Sheets OAuth2** to the trigger (`googleSheetsTriggerOAuth2Api`) and all read/append nodes (`googleSheetsOAuth2Api`). Bind **Jev Header Auth** (`httpHeaderAuth`) to both Jev HTTP nodes; configure its Authorization header using the provider's required token scheme in the credential editor. The source contains only credential types with empty references; the deploy step strips them. Do not paste credentials into Code nodes, expressions, source or cells.
5. Select the `inbound_replies` tab in the trigger. Its numeric gid defaults to 0 through `INBOUND_REPLIES_GID`; set that runtime variable if this tab has another gid. The other Sheet nodes select their tabs by name. Preserve the trigger's generated `row_number` metadata: it is needed for `row-<row_number>` identifiers and staff source references. A missing row number fails closed to staff; do not guess it from batch position.
6. Set runtime environment variables below, inspect the imported graph, and run synthetic rows while paused. Observe `staff_queue` and `outbound_drafts`. A routine YES has no draft; a cancellation produces a fixed draft; a harm reply creates an urgent staff item and only the fixed call-back draft when active. Nothing sends these rows. Enable only after the separate the maintainer calibration and release review.

| Variable | Meaning |
|---|---|
| REMINDER_DESK_PAUSED | Only the exact string `false` enables draft creation. Missing, `true` or invalid values pause both branches. Safety still screens all valid incoming replies while paused, including code STOP. |
| JEV_VERIFIED_MAX_INPUT_TOKENS | Operator-verified upper envelope bound for **both** question schemas, including provider-added tokens. Missing/invalid bounds prevent HTTP dispatch and flag safety unavailable. No guessed bound is supplied. |
| INBOUND_REPLIES_GID | Numeric gid of inbound_replies; default `0`. |
| SHEET_ID | Build-time identifier only, never a credential. Default YOUR_SHEET_ID. |

The n8n instance must allow Code nodes to access these environment variables and workflow static data. Both HTTP nodes have a 3-second timeout, no automatic retry, no redirects, and continue to code on errors. An IF skips the HTTP call for invalid rows or unavailable reservations. Code STOP also runs safety: it remains STOP with reminder suppression, while harm can add urgency, a staff item and the fixed urgent approval draft. Unavailable safety preserves STOP and adds a non-urgent “safety check unavailable” staff item. A second IF permits the intent call only after safety passes and the existing code rules leave a grey-zone reply. Every emitted outbound row has `status: draft`; the append nodes use RAW cells so incoming text is not interpreted as a formula.

The kill switch is checked at ingestion, decision/planning, reminder calculation and immediately before emitting draft rows. Paused replies stay HUMAN; urgency and suppression remain. The safety review band suppresses reminders until a person resolves consent. Staff sorting puts urgent items first within each processed batch. Separate historical Sheet rows are not reordered: staff must filter/sort the queue by urgent before handling it.

Workflow static data holds one shared demo ledger for safety and intent (USD 0.05 cap, USD 0.01 reservation per call), local suppression by `from_ref`, and local booking state proposals. Known usage settles the reservation; unknown billing disables subsequent dispatch. Budget refusal or disabled billing fails closed. Do not reset that ledger to regain budget; reconcile usage and retain spend before resuming. The CLI's locked file ledger is a separate offline/evaluation store. Set n8n production concurrency to one for this demo. Static data is not the CLI's locked, atomic file ledger: it is saved by successful automatic n8n executions and may not persist in manual tests or failed runs. A durable transactional store is required before concurrent or real operation.

The appointments tab is read by the reminder branch every 15 minutes. Reminder drafts are due in `[now, now + 15 minutes)` using `schedule()` and its London/DST/quiet-hour rules. Local suppression and the appointment's opted_out flag are both checked. Malformed appointment rows go to staff. Branch A stores booking state proposals locally against the sender reference because the incoming row has no appointment ref; an owner must match and apply them to the correct appointment. It never invents open slots or waitlist clients. A change request with no supplied availability goes to staff.

A person reviews drafts and applies booking/suppression corrections to the appointments tab. Keep opted_out TRUE until the workflow maintainer resolves a review-band case. There is no automatic opt-in reset. Replaying executions or retrying failed appends can duplicate drafts/staff rows; use source_row and kind to reconcile. Delivery is not marked complete before Sheet writes succeed. Outbound rows remain drafts in every case. This stand-in does not implement provider/carrier STOP registration or durable delivery deduplication.
