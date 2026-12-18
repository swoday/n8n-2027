# n8n import: subcontractor-coi-gate (18 Dec 2026, 20:37-20:42 UK, phase runner)

Workflow: [workflow id removed] "Subcontractor Insurance Gate" ([n8n workflow link removed])
Project: personal project. Active: false. Publication status: not_published. triggerCount 0. 11 nodes. autoAssignedCredentials: []. No credentials on any node.

## How it was imported
- No workflow named "Insurance Gate" or "Subcontractor" existed before (searchWorkflows: 0).
- workflow.sdk.ts is 444,296 bytes; validate_workflow / create_workflow_from_code cap code at 300,000 characters. The 3 bundled code nodes (Insurance Gate · single entry point, Append Mock Decision/Audit, Safe Failure Router) embed the lib bundle (~145 KB of parameters each).
- Skeleton evidence/n8n/instance-skeleton.sdk.ts (9,512 bytes) replaces those 3 jsCode values with a placeholder, following change-day-check 9 Dec. Each node was then filled with its exact source parameters via update_workflow updateNodeParameters (replace=true), one op per call, all applied.
- The Jev credential name-ref (newCredential "Jev (TypeSafe) Header Auth") was removed from the skeleton, so the disabled Jev node is unbound.
- No data-table nodes in this workflow.
- Source workflow.json and workflow.sdk.ts unchanged (sha256 fd617917... json, 67a26a2c... sdk).
- validate_workflow on the skeleton: valid, 11 nodes. Warnings: PLAIN_GENERIC_AUTH on the disabled Jev node, MOCK_OUTPUT_JSON_ENVELOPE hints. The source group "Synthetic intake and review" was kept and is present on the instance.
- setWorkflowSettings: executionOrder v1, saveDataErrorExecution none, saveDataSuccessExecution none, saveManualExecutions false (matches source).

## Verification (readback evidence/n8n/instance-readback.json, comparison evidence/n8n/readback-compare.json)
- Node names 11/11 equal; type, typeVersion, disabled, onError, retryOnFail equal 11/11.
- Parameters equal 11/11, including the 3 bundled code nodes; no placeholder left.
- No credentials on any node.
- Connections equal 10/10 edges.
- Settings equal to source.

Local tests rerun: node --test tests/ -> 455 pass, 0 fail (tests-after-n8n-import.txt). verify-seals 17/17. build-workflow --check parity PASS.
No CLI used.
Nothing pushed or sent. Workflow not executed, not activated.

Public copy note: the instance readback (instance-readback.json) and the three code-node parameter dumps (codes/) are not included in this public copy. They repeat the synthetic subcontractor contact addresses from the sealed register, which use the made-up domain example.co.uk, and the public n8n evidence check does not count that domain as a reserved example domain. The same synthetic addresses are in workflow.json in this folder. The comparison summary readback-compare.json is kept.
