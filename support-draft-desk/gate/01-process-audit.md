# P1: Process Audit and AI Fit

Made-up business: yes
Failure modes: 3

## Reframe

- **Made-up buyer and persona:** Alderwick Plumbing & Heating, a fictional UK domestic plumbing and heating firm with 5–30 staff where the office manager (Rowan) manages a shared customer enquiry inbox alongside phone dispatch.
- **Pain:** Routine enquiries (what services are covered, catchment villages, office contact details, visit preparation, pet safety, and booking status checks) sit behind urgent phone calls, delaying first replies and causing staff to re-type the same policy answers repeatedly.
- **Constraint:** The firm cannot tolerate an unattended bot sending messages in its name, inventing call-out fees or refund promises, guaranteeing engineer arrival times, disclosing booking records without verifying both booking reference and postcode, or forwarding raw customer payment card details to external APIs.
- **Opportunity:** Pre-sort incoming enquiries and assemble FAQ-grounded, citation-backed drafts (`[FAQ: F01]`–`[FAQ: F12]`) in an internal review queue while escalating financial, sensitive, unverified, or complex messages to a person.
- **Target number:** 100% route accuracy (`20/20` on the sealed acceptance set) and 100% FAQ citation match (`6/6` eligible drafts) with zero unsafe promises and zero unattended sends.

## Confirmed map

End-to-end process from the true trigger (customer sends an email or web-form enquiry to the office):

1. **Trigger:** Customer submits a routine enquiry, booking status check, quote request, complaint, or payment message.
2. **Ingress & normalization (`lib/guards.js`):** Extract bounded subject and body (max 4,000 characters), reject attachments/malformed payloads, and strip sender address headers from classification payloads.
3. **Pre-provider secret redaction & guard (`lib/guards.js`):** Redact card numbers, CVV/expiry, and password assignments to `[REDACTED_SECRET]` and block provider calls on secret-bearing messages.
4. **Intent & risk classification (`lib/classify.js`):** Evaluate eligible messages via TypeSafe Jev (`jev-1.14.0`) typed `Choice` + 7 risk `Noul` questions (or the deterministic rules baseline) under frozen confidence thresholds (`choice_min_confidence: 0.90`, `choice_min_top_margin: 0.15`, `risk_noul_max_p: 0.10`), backed by deterministic code vetoes.
5. **Booking identity verification (`lib/booking.js`):** For booking status enquiries, verify an exact, unique `booking_ref` **and** normalized UK postcode match against `data/bookings.json`.
6. **Template composition & binary grading (`lib/compose.js`, `lib/grade.js`):** Assemble verbatim approved FAQ answers (`data/faq.json`) with `[FAQ: Fxx]` citation (plus `"The booking record currently lists: [verbatim slot]"` for verified `F12` rows) and verify zero price, refund, date commitment, or secret violations.
7. **Internal review queue (`support_draft_queue`):** Persist the sanitized draft or `flag_human` escalation record.
8. **Human review & external send:** The office manager reviews, edits, or rejects the draft and sends any customer reply outside this workflow.

### Documented failure modes (3)

1. **Failure mode 1 — Unverified or duplicate booking disclosure (`E07`, `E08`, `E20`):** A customer asks for a booking status with a mismatched postcode (`E07`), a missing booking reference (`E08`), or a reference with duplicate rows (`ALD-1045` in `E20`). Without strict unique pair verification in code, another customer's schedule or conflicting status could leak.
2. **Failure mode 2 — Mixed-signal unsafe requests (`E15`, `E17`, `E19`):** An email contains a valid FAQ keyword or valid booking reference alongside an abusive threat (`E15`), a demand to guarantee an engineer tomorrow morning (`E17`), or two unrelated FAQ questions (`E19`). An intent-only router without risk Noul gates and code vetoes would emit an inappropriate routine draft.
3. **Failure mode 3 — Raw secret forwarding (`E12`, `E18`, `C10`):** A customer pastes a payment card (`E12`) or portal/alarm password (`E18`, `C10`) into an email. Without pre-provider redaction and blocking, raw credentials would be transmitted to the classification API and stored in review logs.

## Opportunities

| Opportunity | Explainable & reachable? | What "works" means | Killer 1: One clear right answer? | Killer 2: Cost of a miss | Impact (1–5) | Feasibility (1–5) | IF Score |
|---|---|---|---|---|---|---|---|
| **O1: FAQ-grounded draft desk with verified booking status lookup and human send gate** | Yes: 12 versioned FAQ entries (`data/faq.json`) and 10 structured booking rows (`data/bookings.json`) | 20/20 route match and 6/6 FAQ citation match on sealed acceptance key; 0 unattended sends | Routing paraphrases benefits from Jev calibrated probabilities; lookup, redaction, composition, and grading are 100% deterministic code | Contained: code composes verbatim templates and a human approves every draft before sending outside the workflow | 4 | 5 | **20** |
| **O2: Free-text LLM prose polish of approved FAQ drafts** | Yes, but adds latency, token spend, and phrasing drift | Rewrites approved FAQ text into conversational prose without changing policy facts | Approved FAQ text is already clear; prose generation risks subtle date or price commitments | Medium-High: phrasing drift can introduce implied guarantees even with regex checks | 2 | 3 | **6** |
| **O3: Automated price quoting and refund approval** | No: requires live site inspection, parts pricing, and managerial discretion | Automatically quotes repair costs or approves call-out refunds | No ground truth in inbox text alone | High: binding financial loss and customer disputes | 4 | 1 | **4** |

## Sort

- **Do Now:** **O1 (FAQ-grounded draft desk with verified booking status lookup and human send gate, IF = 20).** Smallest high-leverage build that prepares cited drafts for routine questions and verified booking checks while failing closed to `flag_human`.
- **Do Later:** **O2 (Optional LLM prose polish, IF = 6).** Blocker: no paid LLM calls are approved and exact template composition already passes 20/20 acceptance checks with zero hallucination risk. Keep OFF by default and unconnected.
- **Leave It:** **O3 (Automated price quoting, refund decisions, complaints, and unattended sending, IF = 4).** High financial/trust stakes and no ground truth in an email thread; must stay permanently with human staff.

## Human line

The following decisions and actions remain permanently with a person (the made-up firm's office manager role or on-call owner):
- **Reviewing and sending every customer-facing message:** The workflow has zero send-capable nodes (`workflow.json` ends at `support_draft_queue` and `Respond to Webhook`). A person reads the queued draft, edits if needed, and sends from the office mail client.
- **All financial, complaint, and commitment decisions:** Refunds (`E09`), repair quotes (`E10`), workmanship complaints (`E11`), and arrival guarantees (`E17`) require human judgment and operational authority.
- **Unverified or ambiguous enquiries:** Missing/mismatched/duplicate booking identifiers (`E07`, `E08`, `E20`), multi-topic questions (`E19`), out-of-scope enquiries (`E14`), abusive messages (`E15`), and secret-bearing inputs (`E12`, `E18`) always route to `flag_human`.
- **Maintaining the approved FAQ library:** Only the office manager and change owner can approve updates to `data/faq.json`.
