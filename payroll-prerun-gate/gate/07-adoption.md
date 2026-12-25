# P7: Adoption and Capability Building

Adoption target promised: no
Build owner: demonstration maintainer role
Dependency owner: client's workflow administrator role, unassigned
Flag owner: client's finance manager role, unassigned
Change owner: client's finance manager role, unassigned
Night-time owner: client's finance manager or on-call operations role, unassigned

## Intended users

Finance managers and payroll preparers with structured intake and separate source records. Every person and company is fictional. Parked, no offer; critique only.

## Known and unproven

Synthetic results are in README. Real release rate, time saving, demand and financial benefit are unmeasured. Any non-blank note or payslip message holds; the real share is unknown. A checked bank change with no IBAN can be READY, so a person must check account details. IBAN checks cover format, length and check digits, not ownership. All values are supplied; live intake must stamp decision_at. The exported switch is fixed at generation and DEMO_RUN is a fixed reference. Unkeyed receipts are demo only. Hangs, n8n aborts and terminal pass-through were not tested in n8n. Demand for a separate gate is unproven; native payroll tools already show pre-run variances.

## Main blocker

No established buyer or process gap. Text holds may dominate. Authenticated adapters, durable duplicate handling and receipts, final-output supervision and alerts remain work before trial.

## Handover

Use SETUP for dev checks and inactive manual import. Assign technical and finance owners, choose hosting and retention and agree policy with the payroll adviser. A finance manager reviews every line and submits every pay run. Preparer, approver, overtime approver, bank checkers and employee must be different people. Pay and bank details are personal data. Retention and hosting region are the client's choice. The client's finance manager or on-call operations role must own alerts; alert delivery is not built. Flag UK GDPR, EU GDPR, EU AI Act, US payroll and privacy rules and Singapore PDPA for the client's payroll adviser and counsel. This is never legal, tax or payroll advice. No compliance claim or fraud-prevention claim is made.
