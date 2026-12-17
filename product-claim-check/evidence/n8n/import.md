# n8n import: product-claim-check (17 Dec 2026, 13:19-13:20 UK, phase runner)

Workflow: "Source Check" (instance id withheld from the public copy)
Project: personal (owner address withheld from the public copy). Active: false. Publication status: not_published. triggerCount 0. 19 nodes. autoAssignedCredentials: []. No credentials on any node.

## How it was imported
- No workflow named "Source Check" existed before (searchWorkflows).
- The sourcecheck_* data tables (products, runs, queue, statements) are not on the instance (searchDataTables: 0 matches). Following the agent-caller-desk 15 Dec pattern, the instance copy evidence/n8n/instance-copy.sdk.ts replaces the 7 data-table nodes with disabled noOp stand-ins of the same names, with a note naming the missing table.
- The Jev credential name-ref (newCredential "Jev (TypeSafe) Header Auth") was removed from the instance copy, so the disabled Jev transport is unbound.
- Source workflow.json and workflow.sdk.ts unchanged.
- validate_workflow: valid, 19 nodes. Created with create_workflow_from_code. Then setWorkflowSettings to match the source save settings (saveDataErrorExecution all, saveDataSuccessExecution all, saveManualExecutions true).

## Verification (readback evidence/n8n/instance-readback.json)
- Node names 19/19 equal.
- The 12 non-data-table nodes: type, typeVersion, disabled, onError and parameters equal to workflow.json.
- 7 stand-ins: disabled noOp.
- Connections equal: 23/23 edges.
- Settings: executionOrder v1 plus the three source save settings.
- Validator warnings: static prompt on disabled LLM stub, plain generic auth on disabled Jev node, mock output envelope hints, disconnected disabled stubs. Not executed on the instance.

Local tests rerun: SOURCECHECK_PAUSED=false node --test tests/ -> 1337 pass, 0 fail (tests-after-n8n-import.txt).
No CLI used. Usage before and after: recorded privately (builder CLI 5h 52% left, weekly 74% left; unchanged).
Nothing pushed or sent. Workflow not executed, not activated.
