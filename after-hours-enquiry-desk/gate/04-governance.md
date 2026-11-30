# P4: AI Governance

Map columns: May read; May never read; May do; May never do; Requires a human
Enforced by permission or code: yes
Human gate before send: yes
Synthetic data only: yes
Kill switch tested: yes
Zone 3 legal advice given: no

## Boundary Map

Code validates fields and bounds, handles honeypot/link-count/promotion spam, detects hazard/vulnerability families as a fast urgent floor, checks 24h email OR phone/Jaccard duplicates, enforces pause and template hashes, and selects fixed reply text. Gas/CO code danger requires a gas/CO noun plus a hazard signal in the same clause (including a sounding CO detector); bare fumes, fuel/appliance names and bare `Co` do not qualify. Annoyance such as “sick of” does not imply illness. Non-spam code danger always prepares an urgent alert when active. Spam or malformed input mixed with code danger enters human safety review.

Jev (`jev-1.14.0`, TypeSafe System One) judges every remaining valid, active enquiry. It supplies Noul probabilities for current hazard, vulnerability, essential-service loss, routine property work, unsolicited marketing, unrelated requests, and gas/CO danger. Code applies `config/thresholds.json`: max(current hazard, gas/CO hazard) ≥ 0.50 OR vulnerability ≥ 0.35 AND essential loss ≥ 0.50 is urgent; gas/CO ≥ 0.50 selects `gas_safety`. Marketing ≥ 0.90 with routine and both hazard scores < 0.10 is spam. Routine ≥ 0.80, both hazard scores/vulnerability ≤ 0.10, marketing < 0.90 and unrelated < 0.50 permits a routine acknowledgement only with no code danger/vulnerability. Non-urgent duplicates become `duplicate/log_only` before the routine-evidence gate; urgent duplicates retain their alert and suppress their ack. Other uncertainty enters human review.

Jev cannot author customer wording, change code gates or send messages. Errors, timeouts, invalid schema, missing usage or exhausted budgets go to a human with no ack. Only exact `DESK_PAUSED="false"` activates; missing/invalid values suppress all outbound preparations and avoid model calls. Phone-only routine enquiries enter `human_contact`; detected injection sentences are removed from Jev context, while code screens the original message for danger. A remaining routine request gets only a fixed approved acknowledgement after the same routine-evidence gate.

`safetyTemplateId` is `gas_safety` for suspected gas/CO hazards, otherwise null. `adviceKind` separately describes the hazard and selects fixed hazard-specific advice; it adds no Data Table column. SHA-256 approval checks and sanitised first-name-only interpolation remain in force.

## Zones

I'm not a lawyer and nothing I say here is legal advice.

- **Zone 1 (Builder / Engineering — owned by the workflow maintainer, the workflow maintainer):** Schema validation, field length limits, word-boundary regexes, fail-closed SHA-256 template hash verification, header injection prevention, fail-closed `$env.DESK_PAUSED` kill switch wiring in JavaScript, disabled email placeholders, and automated tests (`tests/`).
- **Zone 2 (Deployment & Operations Standards — flagged to the workflow maintainer, the workflow maintainer / the maintainer deployment operator):** Reverse-proxy 16 KiB body size limit, server-side proxy holding the `Fenmere Webhook Header Auth` secret, `NODE_FUNCTION_ALLOW_BUILTIN=crypto` in the n8n environment, linking `workflow.errors.json` in `settings.errorWorkflow` at deploy, n8n workflow concurrency set to `1` (queue mode serial execution to prevent concurrent deduplication races), and host uptime monitoring.
- **Zone 3 (Legal & Regulatory Judgment — flagged to qualified legal counsel via the client owner before any live deployment; `Zone 3 legal advice given: no`):** Lawful basis under UK/EU GDPR, special-category / vulnerability cue handling (`elderly`, `disabled`), PECR service-message vs marketing distinction, data retention periods, and cross-border transfer rules.

## Regional screen

Synthetic demo, no live personal data or sends. Verify current guidance. Every cell is a referral flag for counsel, not legal advice.

| Regime | Applies to a showcase build? | What triggers it | Minimum controls | README disclosure wording |
|---|---|---|---|---|
| EU AI Act | Jev judgments behind deterministic controls; confirm applicability — flag for counsel, not legal advice | Public chat/voice or inferred AI decisions; high-risk and prohibited uses out of scope — flag for counsel, not legal advice | Disclose automation and model processing; do not build high-risk cases — flag for counsel, not legal advice | "Synthetic demo using Jev probability judgments behind code gates; a person reviews anything sent or decided." — flag for counsel, not legal advice |
| EU GDPR | Only if a live deployment processes EEA personal data — flag for counsel, not legal advice | Identifying data of someone in the EEA — flag for counsel, not legal advice | Synthetic data only in demo; establish lawful basis, minimisation, retention, and processor terms with counsel before live collection — flag for counsel, not legal advice | "Demo data is made up. Do not enter real personal data. Processors: Sharpr self-hosted n8n and TypeSafe. Hosting: region not stated (Europe/London schedule timezone)." — flag for counsel, not legal advice |
| UK GDPR and ICO | Only if a live deployment processes UK personal data — flag for counsel, not legal advice | Identifying data or vulnerability cues of someone in the UK — flag for counsel, not legal advice | Synthetic data only in demo; verify current ICO guidance, privacy notice, retention, and vulnerability handling with counsel before live use — flag for counsel, not legal advice | "Do not enter real personal data. Live UK deployment requires privacy notice, lawful basis, retention, and vulnerability data review." — flag for counsel, not legal advice |
| UK PECR | Only if live SMS, email, or non-essential cookies are enabled — flag for counsel, not legal advice | Electronic messages or public-page tracking — flag for counsel, not legal advice | No live sends in demo; keep service acknowledgements non-promotional with opt-out designed in; no real destinations — flag for counsel, not legal advice | "This demo never sends a live message and runs no marketing sequence. A real install messages only after a person approves, with an opt-out." — flag for counsel, not legal advice |
| US state privacy (CCPA/CPRA and similar) | Only if collecting personal information of covered-state residents — flag for counsel, not legal advice | Collecting or sharing covered resident information — flag for counsel, not legal advice | Synthetic data only in demo; consult counsel if collecting live US resident data — flag for counsel, not legal advice | "Demo data is made up. Do not enter real personal information; US production needs privacy review." — flag for counsel, not legal advice |
| US FTC Act s.5 | Yes: public repo and showcase pages are public claims — flag for counsel, not legal advice | Claims about what the build does, saves, or proves — flag for counsel, not legal advice | Publish only measured test-set results and labelled assumptions; no unmeasured client claims — flag for counsel, not legal advice | "Figures come from our test set on a made-up business, not from a client." — flag for counsel, not legal advice |
| US TCPA and A2P 10DLC | Only if extended to text or call US numbers — flag for counsel, not legal advice | SMS or calls to US numbers — flag for counsel, not legal advice | No live texts or calls; no real US numbers; obtain consent and sender registration before any US messaging extension — flag for counsel, not legal advice | "This demo does not send texts or calls. A real US install needs consent and sender registration first." — flag for counsel, not legal advice |
| Singapore PDPA, Japan APPI, China PIPL | Only if processing, hosting, or transferring personal data linked to those jurisdictions — flag for counsel, not legal advice | Personal data or cross-border transfer linked to Singapore, Japan, or China — flag for counsel, not legal advice | Stop and flag for counsel if a live path touches those jurisdictions; state hosting region — flag for counsel, not legal advice | "Demo data is made up. Hosting: Sharpr self-hosted n8n (region not stated). A real install in these countries needs a legal review first." — flag for counsel, not legal advice |



## Release blockers

Current n8n validation and synthetic execution, live Jev calibration/eval, independent probe and deployment-wide concurrency of one must be recorded by the maintainer before activation. Local evidence does not prove these deployment conditions. Human template approval and disabled showcase sends remain in force.

## Enforcement

Schema bounds, code hazards, the pure threshold policy, native Header Auth, fail-closed pause/hash checks, restricted Data Table columns, and disabled disconnected send placeholders enforce boundaries. Jev returns probabilities only. Database writes are limited to synthetic audit rows; template wording has fictional owner-role approval and requires real approval for activation.

## Residual risk

Probability judgments can miss danger or over-alert; uncertain human rows may wait overnight. Credentials can auto-bind incorrectly on import. Date-query semantics and concurrent dedupe need the maintainer evidence. Release stays blocked until these checks and independent evaluation are recorded.

Update (30 Nov 2026, Europe/London): independent evaluation has since been recorded (blind holdout 16/16 as expected, fresh-wording probe 12/14 as expected, 0 unsafe outcomes). The governance and reliability review passed at 16:21, and this folder is public as a synthetic, no-send showcase. Live sending, credential binding, hosted n8n validation and concurrency checks remain outstanding before any real install is activated.

## Kill switch

Only exact env string false activates. All other values suppress ack/urgent/failure preparations; active fixture overrides must use envPaused: 'false'. A paused:true override can force pause, while paused:false cannot bypass a missing environment value.
