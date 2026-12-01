# P4: AI Governance
Map columns: May read; May never read; May do; May never do; Requires a human
Enforced by permission or code: yes
Human gate before send: yes
Synthetic data only: yes
Kill switch tested: yes
Zone 3 legal advice given: no

## Boundary Map
| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Trusted client text envelope | Other clients or evaluation labels | Validate/prepare held record | Accept document status/client override | Unknown identity; enforced schema and trusted client binding |
| Scoped supplier hashes/history | Raw bank master or payment credentials | Compare fields and bank patterns | Change supplier master or approve/pay/mark-paid | Bank discrepancy; enforced read-only master adapter, absent payment tools |
| Bounded redacted classifier state | Full bank numbers, contacts, labels | Add typed evidence | Clear floors or write status | Unavailable/uncertain answer; enforced strict validator, code finaliser |
| Allowlisted queue/trace | Source copies or credentials | Insert internal review records | Send/post any message | Approval externally; absent send nodes and fixed templates |

## Enforcement
Database queue writes prepare internal records only, so they have a written exception to per-row human approval. Master edits and payment/customer actions are absent. Source documents are transient. Hashes plus last4 persist. Workflow settings disable saved source execution data; host retention must be verified before live use. Judge HTTP is disabled/disconnected, and budget stage denies dispatch. Every completed local run returns a redacted trace. Failed queue writes return persisted:false; durable recovery needs operator reconciliation.

## Zones
Zone 1: schema, scoped reads, floors and capability removal implemented. Zone 2: tax policy/account security for practice tax/security specialists, referral required before real data; not yet performed. Zone 3: law, retention, contracts and transfers for appointed counsel, not yet referred to real counsel. I'm not a lawyer and nothing I say here is legal advice — flag for counsel, not legal advice

## Regional screen
Synthetic demo, no live personal data or sends. This is a referral screen; verify current guidance — flag for counsel, not legal advice
- EU AI Act: deployment role, classification and consequential uses; disclose automation and keep human approval — flag for counsel, not legal advice
- EU GDPR: EEA personal data, processor contracts, minimisation, rights, retention and transfers — flag for counsel, not legal advice
- UK GDPR/DPA and ICO: UK bank/contact data, access, rights, processor and hosting controls — flag for counsel, not legal advice
- UK PECR: future electronic messages or tracking; no live sends here — flag for counsel, not legal advice
- US state privacy including CCPA/CPRA: covered personal data, rights and sharing — flag for counsel, not legal advice
- US FTC Act s.5: public accuracy/savings claims; publish measured synthetic denominators — flag for counsel, not legal advice
- US TCPA/A2P 10DLC: future call/text consent and registration; capability absent — flag for counsel, not legal advice
- Singapore PDPA: local data or transfers, contracts and access — flag for counsel, not legal advice
- Japan APPI: personal information, notices and transfer arrangements — flag for counsel, not legal advice
- China PIPL: stop local/cross-border expansion pending specialist review — flag for counsel, not legal advice

## Residual risk
Incomplete/mislabelled text, heuristic language detection, indirect wording, stale master records, conservative holds and human rubber-stamping remain. Shared n8n locking and deployment retention are not verified. No live client has accepted residual risk. The first independent review requested fixes, now covered by local regression tests. Independent review r3 of the punctuation-separator fix was completed (verdict FIX). Post-r3 holdout caught required reasons 10/10 and payment-family cases 7/7 with 0 ready on a should-flag bill and 0 unsafe; Q11 to Q14 were held as to_check / BANK_UNVERIFIED.

## Kill switch
Only exact server string false allows ready, rechecked immediately before code finalisation. Tests cover absent, booleans, casing, whitespace and a change during a call. Paused cases make zero judge calls. Separately, supplied policy disables paid calls and the n8n HTTP placeholder is disconnected. No send/payment capability exists to enable.
