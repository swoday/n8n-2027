# n8n run: stocktake-adjustment-gate (29 Dec 2026, phase runner, before the fix round)

Inactive, unpublished copy: 13 nodes, no credentials. Created from workflow.sdk.ts. Left inactive and not published.

After the three runs the loader was restored to CLEAN. All 13 nodes' Code read back identical to workflow.json (sha256 20006988c4980afa341d7ca386f46a8c898d9505d776f024d3c6e1f14881b0dd), and the connections match.

3 manual runs with synthetic data, sends disabled (Slack Stub and Inventory Stub stay disabled and disconnected). For RISKY and FORCED_FAILURE the runner changed only the loader fixture name on the instance copy, then restored it.

| Case | Final result | Final node |
|---|---|---|
| Clean fixture CLEAN | READY_FOR_STOCK_SIGNOFF | Output |
| Risky fixture RISKY | HOLD_STOCK_REVIEW, FREE_TEXT | Output |
| FORCED_FAILURE fixture (engine throws) | HOLD_STOCK_REVIEW, ENGINE_ERROR | Output |

READY: 1 of 3, the clean fixture. The risky fixture and the forced engine failure both held, and the forced failure ended in a visible hold at Output with a review card.

Fix round not spent. This import ran before review and before the fix round, as required.

## Changes on the instance copy only
1. The loader fixture name was switched to RISKY, then FORCED_FAILURE, then restored to CLEAN.
2. The settings that stop execution data being saved did not carry over on import (instance settings are executionOrder v1 and availableInMCP). Results could be read back. The source workflow.json still has saveDataSuccessExecution none, saveDataErrorExecution none and saveManualExecutions false.

## Not tested here
Node throw, pass-through and forged READY paths inside n8n. Those stay for review if needed.
