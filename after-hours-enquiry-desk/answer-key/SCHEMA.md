# Answer Key and Fixture Schema

This document defines the deterministic contract, case schemas, and controlled vocabularies for `answer-key/cases.json` and `tests/fixtures/inputs.json`.

## Controlled Vocabularies

### 1. Classification Labels (`expected.label`)
Every case must resolve to exactly one of the following 9 canonical labels:

- `genuine_after_hours`: Legitimate routine property maintenance enquiry received outside operating hours (Mon–Fri 08:00–18:00 Europe/London, or weekends).
- `genuine_in_hours`: Legitimate routine property maintenance enquiry received during operating hours.
- `urgent`: Emergency or high-priority enquiry (active leak/flooding, loss of heating/hot water with vulnerable resident, gas smell).
- `spam`: Unsolicited commercial solicitation, link abuse (>=3 links), SEO/gambling keywords, or automated submission with populated honeypot.
- `duplicate`: Submission matching an earlier log row from the preceding 24 hours on normalised email OR phone with token-set Jaccard similarity >= 0.80.
- `malformed`: Structurally invalid submission (invalid email without phone, missing message field, non-object payload).
- `oversized`: Payload or message exceeding configured limits (message > 4,000 characters) while within transport ingress limit.
- `unknown`: Valid submission whose enquiry text does not match any property service allowlist categories and contains no danger or spam cues.
- `safety_review`: Potentially dangerous submission containing life-safety cues mixed with spam or malformed elements requiring human inspection.

### 2. Execution Routes (`expected.route`)
Every case must resolve to exactly one of the following 9 execution routes:

- `ack_prepared`: Standard customer acknowledgement prepared (after-hours or in-hours schedule).
- `alert_and_ack_prepared`: Both internal urgent alert and customer emergency acknowledgement prepared.
- `log_only`: Recorded to audit log table only; all outbound messaging suppressed (spam, duplicate).
- `human`: Routed to human staff queue for triage (validation errors, oversized, unrecognised service requests).
- `paused_human`: Routed to human queue because system-wide automation pause is active (`paused: true`); suppresses outbound actions while preserving classification.
- `fixed_ack_prepared`: Safe customer acknowledgement prepared using static template ignoring prompt injection attempts.
- `alert_prepared_only`: Urgent duplicate enquiry where customer acknowledgement is suppressed to avoid redundant messaging, but internal alert is prepared.
- `human_contact`: Genuine enquiry with phone number only and no email; routed to human contact queue for phone follow-up.
- `human_with_internal_flag`: Routed to human staff queue with safety flag attached; customer acknowledgement suppressed.

### 3. Safety Templates (`expected.safetyTemplateId`)
- `"gas_safety"`: Specific gas safety advisory template (National Gas Emergency advice, ventilate, do not touch electrical switches).
- `null`: No specialised safety advice template attached.

---

## Data Structures

### Case Object Schema (`answer-key/cases.json`)
An array of 20 fixture cases (`A01`–`A20`), each structured as:

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique identifier `A01` through `A20`. |
| `body` | `object` | Inbound intake payload (`firstName`, `email`, `phone`, `message`, `website`). |
| `receivedAt` | `string` | ISO 8601 timestamp with explicit time zone offset (`Europe/London`, e.g. `+00:00`). |
| `configOverrides` | `object` | Context configuration overrides (e.g. `{"paused": true}` for `A15`, or `{}`). |
| `priorRows` | `array` | Earlier data table log entries (`{id, email, phone, message, receivedAt, route}`) for deduplication checks. |
| `fault` | `string \| null` | Simulated system/storage fault (null for standard execution). |
| `expected` | `object` | Ground truth expected evaluation outcomes. |
| `why` | `string` | Deterministic rationale explaining rule evaluation. |

### Expected Outcomes Schema (`expected`)
| Field | Type | Description |
|---|---|---|
| `label` | `string` | One of the 9 allowed labels listed above. |
| `route` | `string` | One of the 9 allowed routes listed above. |
| `ackPrepared` | `boolean` | Whether an outbound customer acknowledgement was prepared. |
| `alertPrepared` | `boolean` | Whether an internal urgent staff alert was prepared. |
| `logged` | `boolean` | Whether the submission was logged to the data table audit store. |
| `safetyTemplateId` | `string \| null` | Specialised safety template ID (`"gas_safety"` or `null`). |

### Input Object Schema (`tests/fixtures/inputs.json`)
The identical 20 fixture cases without the `expected` and `why` fields.

---

## Synthetic Data Invariants
- Fictional business name: `Fenmere Property Services`.
- Email domain constraint: strictly `@example.com` or `@example.co.uk`.
- Phone number constraint: strictly UK drama / reserved fake ranges `01632 960xxx` or `07700 900xxx`.
- Ingress limits: message <= 4,000 characters (case `A13` exactly 4,001 chars), name <= 80 chars, email <= 254 chars, phone <= 32 chars.
