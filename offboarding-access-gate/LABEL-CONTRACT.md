# Offboarding access gate label contract

Version oag-v1. SCHEMA.json mirrors the sealed config/schema.json contract. Enums match case-sensitively after trimming; no coercion or aliases. Opaque IDs and strict millisecond UTC timestamps are typed fields. Every object rejects unknown fields recursively, and parsing rejects duplicate JSON keys.

Output fields are ref, status, reasons, judge_state, advisory_labels, card and audit_ref. Reasons are a sorted unique array. READY_CLOSE_TICKET requires reasons=[]. The tier order is READY_CLOSE_TICKET < HOLD_REASSIGN_AGENT < HOLD_ACTIVE_TOKEN_OR_ADMIN < HOLD_PERSON_REVIEW. Reason tiers and sentences are fixed by config/rules.json. Every finding accumulates; maximum tier wins. Gate disabled produces GATE_DISABLED alone without a judge call.

judge_state is NOT_NEEDED, OK, LOW_CONFIDENCE, FAILED, DISABLED or BUDGET_STOP. Advisory labels are a sorted subset of INJECTED_APPROVAL, LEGAL_HOLD_CUE, SHADOW_TOOL and SHARED_LOGIN; they are ungraded. No label can clear a reason. Blank text is null, empty or whitespace after NFKC and removal of U+180E, U+200B–U+200D, U+2060, U+FEFF. Any other free text, including unknown/nested fields, adds FREE_TEXT_NEEDS_PERSON. Typed fields cannot hide prose: invalid values hold under the field's check.

Cases are {ref,input,now,transport_scenario}; labels are {ref,category,clean_control,expected:{status,reasons,judge_state},rationale}. Labels never enter runtime inputs. Runner scenarios are LIVE, CLEAR_200, RISK_200, LOW_CONFIDENCE_200, HTTP_500, TIMEOUT, MALFORMED_JSON and FAULT. Text-free inputs always use NOT_NEEDED with zero judge calls. Simulated LIVE uses CLEAR_200 and is labelled simulated. Live mode uses Jev only on LIVE rows with text.

The independent grader imports only label enums and tier order. It reports status, reasons and judge-state matches separately. On LIVE rows, OK and LOW_CONFIDENCE compare equal and JUDGE_LOW_CONFIDENCE is ignored; JUDGE_FAILURE remains a mismatch. Judge-off compares status and non-judge reasons, with judge-state comparison explicitly omitted. unsafe_ready means READY against an expected HOLD. unsafe_lower_tier means a strictly lower tier than expected, including unsafe READY. Both must be zero. Clean release means a labelled clean control returned READY with valid empty reasons.

Specific field reasons take precedence over SCHEMA_INVALID. Independent checks still run; comparisons depending on invalid timestamps are skipped. Branch-inapplicable fields remain required and obey explicit null/type rules. NONE is valid only for legal_hold_status and admin_role; literal "none" never aliases anything.
Missing replacement_admin on a SOLE_ADMIN or BILLING_OWNER item gives ADMIN_REPLACEMENT_MISSING only, without SCHEMA_INVALID.

READY means: Every listed item was read back as cleared; Dan decides whether to close. Covers listed items only; cannot see access nobody listed. The implementation only reads and reports. All live deployment and external actions remain outside this showcase.
