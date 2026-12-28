# P4: AI Governance

Enforced by permission or code: yes
Human gate before send: yes
Synthetic data only: yes
Kill switch tested: yes
Zone 3 legal advice given: no
Map columns: May read; May never read; May do; May never do; Requires a human

## Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Supplied synthetic envelope | Live inboxes or accounts | Compare structured fields | Fetch live records | Establish source completeness |
| Supplied roles and frozen config | Credentials or real identity directories | Check formats and role differences | Authenticate authority | Check identities and approve bills |
| Minimal synthetic decision metadata | Raw notes in audit rows | Write a synthetic receipt and render card | Pay, post, edit or send | Own retention, alerts and review |

## Enforcement

Closed schemas, single entry, code-written results, absent credentials and disabled disconnected stubs enforce the synthetic boundary. No send path exists. The human-gate field records the boundary for future integration. Host controls and live source access are untested. Replacing all guards with pass-through code is outside their protection.

## Zones

Code boundary and failure paths are the tested scope. Accounting judgement belongs to the client's accountant or auditor. Legal applicability belongs to counsel. No professional acceptance is asserted.

## Regional screen

Real invoices may contain supplier and staff data. Flag UK GDPR and DPA, EU GDPR, transfers, processor terms, access and retention for counsel. The client chooses retention and hosting region. No production processor is selected. Review EU AI Act classification if scope changes. US state privacy rules and regional rules such as Singapore PDPA need local review if relevant. Accounting, audit, VAT and HMRC questions belong with the client's accountant and counsel. This is never legal or accounting advice.

## Residual risk

A person approves every READY. READY is not approval to pay. Descriptions and identifier meanings are unread; non-blank notes, memo or Other holds. Supplied snapshots can be incomplete or fabricated. Audit receipts do not authenticate records. The final item governs if it differs from a retained row. See README for all six remaining LOW findings. The fixed workflow has offline checks only.

## Kill switch

Only literal true permits READY; other values hold. The export pins the switch at generation. Post-fix synthetic switch-off regression on 28 December 2026 returned 0 READY of 40 sealed and 0 READY of 40 blind cases. Documentation dev on the same date returned 0 READY of 8 supplied cases.
