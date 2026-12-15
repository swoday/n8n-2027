# P7: Adoption and Capability Building

Build owner: Sharpr build lead
Dependency owner: Sharpr build lead
Flag owner: Fernhill salon manager
Change owner: Sharpr build lead
Night-time owner: Fernhill salon manager
Adoption target promised: no

## Intended users
- **Primary users:** **Fernhill salon manager** and front-desk reception staff at Fernhill Hair Studio (five-stylist UK hair salon).
- **Required user behaviour:**
  1. Monitor and triage `ALERT` outputs before the affected client arrives at the salon.
  2. Inspect the salon's live booking calendar to verify what actually happened and apply any fix manually.
  3. Approve and send any client-facing clarification, apology, or rebooking message (never automated).
  4. Keep `business.services` and `business.resources` ASCII IDs and durations up to date whenever salonians join/leave or appointment types change.

## Known and unproven
- **Known (`[measured in our run]`):** The `btc-1` checker passes `187/187` unit tests, `36/36` dev cases, `40/40` sealed-key cases, `30/30` blind-probe cases (`0` unsafe, `0` PII leaks), and `11/11` kill-switch variants.
- **Missing and unproven (no live staff observation in a showcase build):**
  - No salon receptionist or salon manager has ever triaged an `ALERT` from this tool.
  - Real-world false-alert fatigue (for example, `COLLATERAL_CHANGE` firing when receptionists edit unrelated appointments between snapshots) is unmeasured.
  - Real booking-platform snapshot timing, latency, and API reliability are unmeasured.
  - Whether staff act on `ALERT`s fast enough before same-day or `URGENT` appointments is unproven.
  - Commercial willingness to pay for a standalone post-action check is unproven (`0` `[public source]` buyers with a stated budget in the 15 Dec 2026 demand scan).
  - Unit tests, demos, and synthetic eval passes are **not** proof of staff adoption or business value.

## Main blocker
1. **Alert noise under concurrent salon activity:** If `calendar_before` and `calendar_after` span busy reception hours, unrelated human edits trigger `COLLATERAL_CHANGE` alerts and may cause staff to ignore notifications unless the snapshot window is tightly scoped to the booking call.
2. **Live adapter + legal counsel sign-off:** Missing read-only booking-platform snapshot connector and unresolved UK/EU GDPR Art. 9 counsel review for real salon appointment data.

## Handover
- **Named owners:**
  - **Build owner:** `Sharpr build lead`
  - **Dependency owner:** `Sharpr build lead` (Node.js runtime, `SPEC.md` rules, future read-only calendar adapter)
  - **Flag owner:** `Fernhill salon manager` (flags false alerts, missed discrepancies, or catalogue drift)
  - **Change owner:** `Sharpr build lead` (approves rule/code changes and re-runs evals)
  - **Night-time owner:** `Fernhill salon manager` (owns morning/on-call triage of overnight fail-closed `ALERT`s)
- **Follow-up included in a real handover:**
  1. Shadow-mode run over `100`-`200` real salon bookings to measure `COLLATERAL_CHANGE` noise and triage latency before relying on alerts.
  2. Catalogue ID & duration sync checklist for salon staff.
  3. Periodic kill-switch drill (`BOOKING_CHECK_PAUSED` unset/non-`"false"` -> `PAUSED`) and verification that human gates remain enforced on every calendar write and customer-facing message.
