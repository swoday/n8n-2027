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
| Approved synthetic config | Arbitrary URLs/permission overrides | Validate closed schema | Guess configuration | Approve config changes |
| Fixture execution metadata | Customer payloads, inboxes, keys | Hash refs and evaluate status/time | Persist payloads or raw execution refs | Approve live scope |
| Watchdog-owned state | Business transaction tables | Write operational snapshots | Edit watched flows or business data | Approve schema/retention |
| Fixed approved template | Raw exceptions for interpolation | Prepare approved reason records | Send or claim delivery | Approve template and connectors |
| Local stub or env ping reference | Secret values in logs/exports | Attempt check-in | Repair/retrigger/activate watched flows | Fix incidents and commission live monitor |

## Enforcement

Schema validation, fixed code-generated output structures, SHA-256 hashing, strict environment comparison, closed reason enums and disconnected disabled network/send nodes enforce these rows. No model prompt is involved. Automatic watchdog metadata writes are permitted because they do not change customer/business records; configuration/schema/retention need human approval. Real sending has no enabled capability in this graph. Synthetic approval is not a client signature.

## Zones

Zone 1: code boundaries and inactive graph enforced locally. Zone 2: scoped API credentials, concurrency, retention, regions and independent delivery must be checked by the workflow maintainer before installation. Zone 3: live-data applicability and transfer questions are assigned to client counsel for referral before deployment; no completed referral is claimed.

## Regional screen

This is a synthetic demo with no live personal data or sends. A live deployment requires a fresh regional review; this page makes no applicability ruling — flag for counsel, not legal advice

| Regime | Live deployment question and minimum review |
|---|---|
| EU AI Act and EU GDPR | Re-screen any later inference use; assess identifiable metadata, purposes, processor terms, retention and transfers — flag for counsel, not legal advice |
| UK GDPR / DPA / ICO and PECR | Confirm data handling, access, retention, purpose of messages and recipient controls — flag for counsel, not legal advice |
| US state privacy and FTC s.5 | Check relevant resident data and thresholds; substantiate reliability, privacy and savings claims — flag for counsel, not legal advice |
| US TCPA / 10DLC | This demo has no calls or SMS; assess consent and registration before adding either — flag for counsel, not legal advice |
| Singapore PDPA | Review purposes, protection and overseas transfers before local use — flag for counsel, not legal advice |
| Japan APPI | Review purposes, sharing and overseas transfers before local use — flag for counsel, not legal advice |
| China PIPL | Refer scope, consent and cross-border processing before local use — flag for counsel, not legal advice |

I'm not a lawyer and nothing I say here is legal advice — flag for counsel, not legal advice

## Residual risk

Wrong windows, delayed/pruned metadata and correlated provider failure can conceal problems. Execution success does not prove delivery. A stopped independent alert integration is untested. Append-only persistence is not atomic; hashes/history grow without compaction. Client written acceptance remains required before live use.

## Kill switch

Only exact env string false enables preparation. Missing, empty, true, False, 0, booleans and whitespace suppress it. Tests preserve findings/history and successful stub check-in under each value. The independent missed-check monitor suppresses only for boolean true or exact string "true". Boolean false and string "false" are unpaused. Missing, null and unknown values still prepare a due alert and create a sanitised ops_unknown record; the watched workflow environment switch stays strict.
