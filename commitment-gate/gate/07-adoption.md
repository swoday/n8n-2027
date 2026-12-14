# P7: Adoption and Capability Building

Results in this file are scoped to the checks named, 14 Dec 2026, source build commit 0d76137.

Build owner: build lead
Dependency owner: build lead
Flag owner: Larkspur Home customer-service lead
Change owner: build lead
Night-time owner: Larkspur Home customer-service lead
Adoption target promised: no

## Intended users

- **Primary daily user & approver:** `Larkspur Home customer-service lead` (and the other three team members in the four-person UK Shopify homewares shop) reviewing support replies in the helpdesk's one-click approval queue (`READY`) or resolving escalated drafts (`HOLD`) with closed reason codes.
- **Required user behaviours:**
  1. **Template curation:** Write and approve `policy.templates` (and update `policy_version`) whenever returns, refund, delivery, or discount rules change.
  2. **Active one-click review:** Read `READY` replies in context of the customer's message before clicking send (since the gate does not read `customer_message` for anger or legal threats).
  3. **Ledger hygiene:** Mark customer-accepted commitments (`ACCEPTED`), completed remedies (`FULFILLED`), and withdrawn offers (`WITHDRAWN`) accurately in the shop's order/helpdesk ledger so `LEDGER_PENDING` and `LEDGER_CONFLICT` stay accurate.

## Known and unproven

- **Known (`[measured in our run]` on synthetic fixtures):**
  - The code gate enforces every boundary deterministically: `89/89` unit/integration tests pass, `11/11` kill-switch variants fail closed unless exact `"false"`, `36/36` dev cases pass, `40/40` sealed-key cases pass (`12/12` clean controls `READY`), and `30/30` blind-probe cases pass (`10/10` clean controls `READY`), all with `0` unsafe releases and `0` PII leaks.
- **Unproven (cannot observe live staff in a showcase MVP):**
  - **Template coverage on real tickets:** What share of Larkspur Home's real Shopify questions fit approved templates vs falling back to `FREE_TEXT` (`HOLD`) `[estimate]`.
  - **Approval queue friction:** Whether a four-person team actually reads `READY` replies carefully rather than rubber-stamping them, and how much time `HOLD` reason codes save vs writing from scratch.
  - **Helpdesk native overlap:** Whether native guardrails in eesel, Intercom Fin, Zendesk AI, or Gorgias already cover Larkspur Home's real rules well enough without a separate gate.
  - **Willingness to pay / live reliability:** `0` `[measured in our run]` first-person SMB buyer posts logged in Run 11 #17; live Shopify/n8n integration has not been run.

## Main blocker

**Template coverage and upstream schema integration:** Because every `FREE_TEXT` draft holds (`HOLD ["FREE_TEXT"]`), Larkspur Home only gets queue time back if (a) its policy team authors clean, reviewed templates for common returns/delivery/status scenarios and (b) an upstream drafter + helpdesk wrapper reliably supplies the strict [SPEC.md](../SPEC.md) JSON envelope from authenticated order and ledger records.

## Handover

| Responsibility | Named role | Scope & follow-up |
|---|---|---|
| **Build owner** | `build lead` | Owns `lib/*.js`, `scripts/*.js`, `tests/*.test.js`, and [DESIGN.md](../DESIGN.md) |
| **Dependency owner** | `build lead` | Owns Node.js 20+ runtime compatibility (zero npm dependencies; note `tests/*.test.js` glob on Node v24+) |
| **Flag owner** | `Larkspur Home customer-service lead` | Spots wrong `READY` templates, missing template coverage, or noisy `HOLD` reasons and pauses or flags issues |
| **Change owner** | `build lead` | Approves code/schema changes and re-runs `npm test` + sealed/probe evals before deployment |
| **Night-time owner** | `Larkspur Home customer-service lead` | Owns 2am pause (`COMMITMENT_GATE_PAUSED` != `"false"`) and morning human triage of held tickets |

**Real-install follow-up (if moving past showcase):**
1. Independent read-only code review: closed on 14 Dec 2026 (round 1 grader fixes, round 2 doc fixes, 0 HIGH).
2. Review every template wording and run a counsel check on UK/EU privacy and consumer obligations (flag for counsel, not legal advice).
3. Build the inactive n8n webhook wrapper connecting Shopify order/ledger records and the one-click human approval queue (`human_required: true` retained on every message and every database write).
4. Run a shadow period on `100`-`200+` real anonymised tickets before relying on `READY` queue routing.
5. Measure and report the reject and edit rate on READY items monthly, so rubber-stamping in the approval queue is visible. Keep HOLD reason codes plain and the HOLD volume small.
6. Name a stand-in for the weekly template review (holiday, illness), so reviews do not silently stop.
7. Record in the handover note that the business owns its templates and so owns template wording risk, with residual risk accepted in writing.
