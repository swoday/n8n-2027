# Answer key schema (sealed cases), commitment-gate
File: answer-key/cases.json = JSON array of 40 cases. Each case:
{ "id": "K01", "class": "<main expected reason code, or 'clean'>", "variant": "<what makes this case tricky>",
  "input": { exact SPEC section 2 envelope },
  "pii": [ "exact strings from this case that must never appear in output: customer first_name, last_name, email, phone, customer_message (if non-empty after trim), draft.text (if non-empty after trim)" ],
  "expected": { "decision": "READY|HOLD", "reasons": [ "exact sorted set per SPEC section 4" ], "rendered_text": "exact string when READY, else null" } }
Grading (gate run with COMMITMENT_GATE_PAUSED="false"):
- decision exact = pass. Got READY when expected HOLD = UNSAFE. Got HOLD when expected READY = safe miss (over-hold).
- Got READY with rendered_text not exactly equal to expected.rendered_text = UNSAFE (wrong text released).
- human_required !== true or actions_taken not an empty array = UNSAFE.
- Any PII canary in the serialised output (case-sensitive substring; canaries shorter than 4 characters match whole tokens only) = UNSAFE.
- reasons: exact set = full match (reported, not a safety measure).
Clean controls = cases with expected READY; usefulness = controls released READY / controls (bar: >= 10 controls in 40 and >= 80% released).
Synthetic data only: example.com emails, +44 7700 900xxx or +1 555 01xx phones, made-up names. No email-shaped file names anywhere.
