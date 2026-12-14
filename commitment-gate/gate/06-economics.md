# P6: AI Economics (Cost and Impact)

Results in this file are scoped to the checks named, 14 Dec 2026, source build commit 0d76137.

Cost per run method: average of each run
Cost per run: 0 USD (code only; no model or paid API at runtime)
Monthly estimate: 0 USD runtime model/API cost (host compute and operator time excluded)
Range floor: 0 USD (80% of 0 USD; no committed runtime API bill)
Range ceiling: 0 USD (140% of 0 USD; no variable runtime API spend)
Y unit: support replies evaluated (live monthly volume unknown for showcase)

## Cost per run

- **Automation key:** `commitment-gate` (code-only Node.js 20+ CLI; requires no runtime LLM API key; uses `COMMITMENT_GATE_PAUSED="false"` operational switch only).
- **Measured runtime cost:** Across `36` `[measured in our run]` dev runs, `40` `[measured in our run]` sealed-key runs, and `30` `[measured in our run]` blind-probe runs (`106` `[measured in our run]` runs total), every run had `0 USD` `[measured in our run]` in model or paid third-party API spend. Averaging each run's own cost gives `0 USD` `[measured in our run]`.
- **Cost levers applied:**
  1. **Replace AI with code:** All release checks (schema, formats, template lookup, topic match, slot formatting, committing actions, supersedes, ledger state) run in zero-dependency JavaScript instead of prompting an LLM judge.
  2. **Send less text / zero model context:** `customer_message` and `draft.text` are never sent to a model inside the gate.
- **Who pays in live deployment:** All live bills (host Node.js compute, n8n/helpdesk hosting, and the separate upstream drafting LLM's API key) sit on **Larkspur Home's** accounts, not the builder's. Build-time CLI token spend (recorded in [DESIGN.md](../DESIGN.md)) is one-off development spend and is excluded from runtime X.

## Monthly range

- **Formula:** `Monthly estimate = (Cost per run x expected monthly runs) + fixed runtime API bills = (0 USD x N) + 0 USD = 0 USD` `[measured in our run]`.
- **Approved range (80% to 140%):** Floor = `0 USD` (`80%` of `0 USD`; no committed runtime API bill), Ceiling = `0 USD` (`140%` of `0 USD`; no variable runtime API spend).
- **Explicitly excluded (unmeasured):** Host CPU/RAM/logging storage, Larkspur Home staff review time in the one-click approval queue, and upstream drafting LLM token bills (governed by whichever upstream model and helpdesk plan Larkspur Home uses).

## Value unit

- **Buyer unit (`X / Y`):** `0 USD` gate runtime API cost (`X`) per **support reply evaluated** (`Y`). Live monthly reply volume for Larkspur Home is unknown in this synthetic showcase and is not invented.
- **Scale, Hold, Fix, or Kill call:** **Hold**, this is a synthetic showcase MVP (`0` `[measured in our run]` live tickets evaluated), independent read-only review (Claude Code Opus) r1/r2 found 0 HIGH (grader and doc fixes applied), and product demand evidence shows `0` `[measured in our run]` first-person SMB buyer posts (product stays WATCH).
