# n8n run: three-way-match-gate (28 Dec 2026, phase runner, before the fix round)

Inactive, unpublished copy: workflow id removed, 11 nodes, no credentials. Created from workflow.sdk.ts. Left inactive and not published.

After the three runs the loader was restored to CLEAN. All 7 Code nodes read back identical to workflow.json (sha256 882127737a55d99988e09fdb60736fd35fab5a009fa27a31b7e515e15a426562), and the connections match.

3 manual runs with synthetic data, sends disabled (Slack stub, accounting stub and data table stay disabled and disconnected). For RISKY and FORCED_FAILURE the runner changed only the loader fixture name on the instance copy, then restored it.

| Case | Final result | Final node |
|---|---|---|
| Clean fixture CLEAN | READY_FOR_AP_APPROVAL | Output |
| Risky fixture RISKY (memo present) | HOLD_AP_REVIEW, FREE_TEXT_PRESENT | Output |
| FORCED_FAILURE fixture (engine throws) | HOLD_AP_REVIEW, ENGINE_ERROR | Output |

READY: 1 of 3, the clean fixture. The risky fixture and the forced engine failure both held, and the forced failure ended in a visible hold at Output with a review card.

Fix round not spent. This import ran before review and before the fix round, as the 22 Dec retro requires.

## Changes on the instance copy only
1. The loader fixture name was switched to RISKY, then FORCED_FAILURE, then restored to CLEAN.
2. The settings that stop execution data being saved did not carry over on import (instance settings are executionOrder v1 and availableInMCP). Results could be read back. The source workflow.json still has saveDataSuccessExecution none, saveDataErrorExecution none and saveManualExecutions false.

## Not tested here
Node throw, pass-through and forged READY paths inside n8n. Those stay for review if needed.
