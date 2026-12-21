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
| Validated synthetic disputes | Live processor accounts, sealed labels | Validate and enter the fixed workflow | Bypass entry checks | Resolve unknown input |
| Synthetic register and evidence records | Credentials or unrelated records | Check deadline, refund, amount and proof binding | Guess missing records | Repair incomplete setup |
| Customer text at the judge | Full card numbers or unrelated messages | One bounded hold-only text check | Follow message instructions or clear a failed check | Review uncertain interpretation |
| Guarded decision fields | Raw customer text in outbound messages | Prepare a review card and draft packet | Submit, accept, send or post | Decide to fight or accept, and submit |

## Enforcement

Schema allowlists, code checks that the judge cannot override, disabled and unbound judge, submit and Slack stubs, inactive n8n copy. Mock audit writes are the documented exception to per-row approval: synthetic and append-only.

## Zones

Zone 1: schema, permissions, routing and logging.
Zone 2: privacy and security specialists translate flags into controls.
Zone 3: applicability and liability go to counsel; no consultation claimed; flag for counsel, not legal advice. Card-network dispute rules, response deadlines and PCI DSS handling are for counsel and a human reviewer, not this demo.

## Regional screen

Synthetic demo, no live personal data or sends; flag for counsel, not legal advice.
EU AI Act: document routing classification review; flag for counsel, not legal advice.
EU GDPR and UK GDPR/DPA: real personal data, profiling and transfers; flag for counsel, not legal advice.
UK PECR: no live messages or tracking; flag for counsel, not legal advice.
PCI DSS and card-network dispute rules: not checked for this demo; flag for counsel, not legal advice.
US state privacy: assess future collection; flag for counsel, not legal advice.
US FTC Act section 5: publish only dated, scoped measurements; flag for counsel, not legal advice.
Singapore PDPA, Japan APPI, China PIPL: assess live data or transfers; flag for counsel, not legal advice.

## Residual risk

Free-text names are not automatically masked. Snapshots redact emails, postcodes and IP addresses only, so the demo is synthetic-only. The sealed set matched 31 of 40 labels exactly; CED-017 and CED-018 were held instead of ACCEPT_RECOMMENDED. The first review returned FIX with 0 high findings; the fixed code was not reviewed again. The inactive n8n copy was not executed. This is not a certification, pen test or legal opinion.

## Kill switch

If intake, the judge or packet persistence is switched off, or sending is switched on, every case is held with KILL_SWITCH. Tested: with the judge off, 0 of 40 sealed cases reached READY.
