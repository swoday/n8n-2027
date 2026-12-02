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
| Validated synthetic quote/inbound | Runtime sealed labels, unrelated sources | Match, halt, suppress | Guess disclosure authority | Unknown sender, identity ambiguity |
| Bounded redacted message | Secrets and arbitrary history | Add judge suppression | Clear any veto | Uncertain results, provider failures |
| Future free-slot fixture | Private events/write tools | Offer actual options | Reserve or confirm | Booking agreement |
| Approved templates and state | Inbound instructions as policy | Guard and queue candidates | Change prices or deliver | Every customer-facing send |
| Action/reason metadata | Raw communication in audit logs | Record decisions and usage | Publish private traces | Incidents and release |

## Enforcement

Schemas, identity index, all-inbound-first order, monotonic suppression, typed free slots, code guards and final pause/safety checks enforce these rows. Disabled/disconnected external nodes and absent calendar writes remove customer-action capability. Database safety writes are allowed automatically because they only add conservative safety state; queue writes prepare text only, without delivery authority. Client deployments need scoped access and serialised transactions; neither is claimed as proven here.

## Zones

Zone 1: code boundaries and synthetic tests. Zone 2: hosting security, access and processor review to the workflow maintainer. Zone 3: messaging, data protection and regional applicability to the client's lawyer through the office manager. I'm not a lawyer and nothing I say here is legal advice. No counsel review or client acceptance has occurred.

## Regional screen

Synthetic demo, no live personal data or delivery. Each item is a referral, not an applicability conclusion.

- EU AI Act: optional classification disclosure and exclusion of high-risk decisions; public disclosure in README — flag for counsel, not legal advice
- EU GDPR: live EEA data triggers roles, lawful basis, rights, retention, processors and transfer assessment; synthetic-only disclosure — flag for counsel, not legal advice
- UK GDPR/DPA and ICO: live UK information needs corresponding privacy and retention review; processor and UK/EEA hosting choice disclosed — flag for counsel, not legal advice
- UK PECR regulation 22: electronic quote follow-ups need service versus marketing and collection-condition assessment; no promotion; opt-out and firm identity in every prepared message; old-quotes sweep excluded — flag for counsel, not legal advice
- US TCPA and A2P 10DLC: any future SMS/calls need consent, withdrawal and registration review by a lawyer; SMS has no provider and is disabled — flag for counsel, not legal advice
- US CAN-SPAM: commercial email classification and required disclosures need review; no live delivery — flag for counsel, not legal advice
- US state privacy including CCPA/CPRA: covered live information and processing need notice, rights, retention and contract review; synthetic-only disclosure — flag for counsel, not legal advice
- US FTC Act s.5: public performance/privacy claims need substantiation; measured results separated from estimates and limits — flag for counsel, not legal advice
- Singapore PDPA: local information, DNC and transfer questions need review; no live Singapore processing — flag for counsel, not legal advice
- Japan APPI: local information, email and transfers need review; no live Japan processing — flag for counsel, not legal advice
- China PIPL: local information or cross-border processing needs review before integration; no live China processing — flag for counsel, not legal advice

## Residual risk

Language and money extraction remain conservative. Extra suppression, unseen channel contact, stale prepared items and non-transactional external storage remain known limits. Office manager must check current safety before use; a real client must accept residual risk in writing. No signed acceptance or legal clearance is claimed.

## Kill switch

Only exact `QUOTECHASER_PAUSED="false"` permits preparation. All other/unset values pause. The final write rechecks it; tests include a value change between checks. No switch enables delivery or calendar mutation. Keep external stubs disabled.
