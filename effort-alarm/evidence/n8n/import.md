# n8n import: effort-alarm (17 Dec 2026, 18:05-18:07 UK, build runner)

Workflow: [workflow id removed] "Effort Alarm" ([n8n workflow link removed])
Project: personal project. Active: false. Publication status: not_published. triggerCount 0. 27 nodes. autoAssignedCredentials: []. No credentials on any node.

## How it was imported
- No workflow named "Effort" existed before (searchWorkflows).
- The effort_alarm_* data tables (accounts, history, audit, decisions, failures) are not on the instance (searchDataTables: 8 tables, none effort_alarm_*). Following the product-claim-check 17 Dec pattern, the instance copy evidence/n8n/instance-copy.sdk.ts replaces the 11 data-table nodes with disabled noOp stand-ins of the same names, with a note naming the missing table.
- The Jev credential name-ref (newCredential "Jev (TypeSafe) Header Auth") was removed from the instance copy, so the disabled Jev transport is unbound.
- The two node groups in the source ("Read synthetic snapshots", "Persist decision") were dropped from the instance copy only: validate_workflow rejects both ("must form a single connected subgraph with a single entry and exit"). Visual grouping only; nodes and edges unaffected. The source workflow.sdk.ts fails the same validation for the same reason.
- Source workflow.json and workflow.sdk.ts unchanged (sha256 0fa67675... sdk, b7bbaa11... json).
- validate_workflow: valid, 27 nodes (warnings: 2 manual triggers, plain generic auth on disabled Jev node, mock output envelope hints). Created with create_workflow_from_code.
- Readback after create showed the two "New decision" IF branches missing (step7.onTrue -> Append Decision Audit, step7.onFalse -> Duplicate summary; the branch statements sit before the export in the SDK source). Added both with update_workflow addConnection (sourceIndex 0 and 1).
- setWorkflowSettings applied: saveDataErrorExecution all, saveDataSuccessExecution all, saveManualExecutions true.

## Verification (readback evidence/n8n/instance-readback.json)
- Node names 27/27 equal.
- The 16 non-data-table nodes: type, typeVersion, disabled, onError and parameters equal to workflow.json; no credentials.
- 11 stand-ins: disabled noOp.
- Connections equal: 33/33 edges after the branch fix.
- Settings: executionOrder v1 plus the three source save settings.
- Instance copy differs from source only in: 11 stand-ins, Jev credential ref removed, 2 groups dropped.

Local tests rerun: node --test tests/ -> 333 pass, 0 fail (tests-after-n8n-import.txt). tests/workflow.test.js 8/8. node scripts/build-workflow.js --check: Workflow source parity PASS.
No CLI used in this step.
Nothing pushed or sent. Workflow not executed, not activated.
