# n8n import: chargeback-evidence-desk (21 Dec 2026, 18:50-18:55 UK, phase runner)

Workflow: [workflow id removed] "Chargeback Evidence Desk" ([n8n workflow link removed])
Project: personal project. Active: false. Publication status: not_published. triggerCount 0. 10 nodes. autoAssignedCredentials: []. No credentials on any node.

## How it was imported
- No workflow named "Chargeback" existed before (searchWorkflows: 0).
- workflow.sdk.ts is 70,757 bytes in this public copy (70,773 bytes in the private source before the workflow name was renamed for publication), under the 300,000 character cap, so no skeleton was needed.
- Instance copy evidence/n8n/instance-import.sdk.ts differs from the source in two places only:
  1. The Jev credential name-ref (newCredential "Jev (TypeSafe) Header Auth") was removed, so the disabled Jev node is unbound.
  2. First create attempt failed: data table 'chargeback_synthetic_audit' not found on the instance; nothing was created (search confirmed 0 workflows). searchDataTables: 8 tables, none chargeback_synthetic_audit. Following the product-claim-check 17 Dec pattern, the disabled data table node was replaced on the instance copy by a disabled noOp stand-in of the same name, with a note naming the missing table.
- Source workflow.json and workflow.sdk.ts unchanged during the import (private source sha256 6932b224... json, 8246ee60... sdk). In this public copy the workflow name was renamed for publication, so the files here are 73,156 bytes json (sha256 c6635bcdf375...) and 70,757 bytes sdk (sha256 7b7763f9119b...).
- validate_workflow on the instance copy: valid, 10 nodes. Warnings: PLAIN_GENERIC_AUTH on the disabled Jev node, DISCONNECTED_NODE on the 5 disabled stubs (intentional), INVALID_PARAMETER on the disabled Slack stub, TOP_LEVEL_ITEMS_OVER_CEILING (no groups in source).

## Verification (readback evidence/n8n/instance-readback.json, comparison evidence/n8n/readback-compare.json)
- Node names 10/10 equal; no extra nodes.
- The 9 non-stand-in nodes: type, typeVersion, disabled, onError and parameters equal to workflow.json. retryOnFail false on the Jev stub is omitted on readback (default), not a difference.
- Disabled Data Table Stub: disabled noOp stand-in on the instance; source export keeps the disabled data table node.
- No credentials on any node.
- Connections equal 6/6 edges.
- Settings: executionOrder v1 (matches source), availableInMCP true.

Local tests rerun: node --test tests/ -> 871 pass, 0 fail, 0 skipped (tests-after-n8n-import.txt). verify-seals 18/18. build-workflow --check parity PASS.
No CLI used. Usage before/after unchanged (usage snapshot kept private).
Nothing pushed or sent. Workflow not executed, not activated.
Note for README: say the instance copy uses a disabled noOp stand-in for the missing data table chargeback_synthetic_audit.
