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
| Synthetic leaver ticket | Live HR records or mailboxes | Validate and route | Fetch mail or contact staff | Unclear identity |
| Synthetic register, exports and read-backs | Live credentials or access logs | Compare listed evidence | Revoke, rotate, reassign or delete | Removing access |
| Note text at the judge | Keys, sealed labels | Suggest labels | Clear a hold | Reading every note |
| Synthetic card and audit records | Live messaging workspace | Prepare an escaped card | Send, post or close a ticket | Closing the ticket |

## Enforcement

Schema allow-lists, code checks the judge cannot override, and no code path that revokes, sends or closes. This holds for the Node.js version. The n8n copy failed its one manual test and must not be used.

## Zones

Zone 1: schema, permissions, routing and logging.
Zone 2: privacy and security specialists turn flags into controls.
Zone 3: employment, monitoring, legal hold and liability questions go to counsel. No consultation is claimed. Flag for counsel, not legal advice.

## Regional screen

Synthetic demo, no live personal data or sends; flag for counsel, not legal advice.
EU AI Act: employment-related use needs a classification review; flag for counsel, not legal advice.
EU GDPR and UK GDPR/ICO: employee identifiers, access logs and transfers; flag for counsel, not legal advice.
UK employment and monitoring rules: dismissal timing, monitoring and mailbox access; flag for counsel, not legal advice.
UK PECR: no live messages or tracking; flag for counsel, not legal advice.
US state privacy: employee data of covered residents; flag for counsel, not legal advice.
US FTC Act section 5: publish only dated, scoped measurements; flag for counsel, not legal advice.
US TCPA and A2P 10DLC: no texts or calls; flag for counsel, not legal advice.
Singapore PDPA, Japan APPI, China PIPL: assess live data or transfers; flag for counsel, not legal advice.

## Residual risk

Access missing from both the register and every export cannot be seen. The final review returned FIX with 0 high, 1 medium and 5 low findings, all open. The n8n copy fails without marking a hold. This is not a certification, pen test or legal opinion.

## Kill switch

GATE_ENABLED=false holds every ticket. JUDGE_ENABLED=false stops judge calls and tickets with notes are still held. Both are covered by tests in the Node.js version.
