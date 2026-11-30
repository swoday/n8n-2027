# Answer key (sealed by the maintainer before any AI run)

Made-up business: Fernhill Hair Studio (made up, non-clinical salon). Synthetic data only. No names, phone numbers or emails.

## replies.jsonl (35 cases)
- `id`: R01..R35
- `reply_text`: a client's reply to a reminder text that says "Reply YES to confirm, MOVE to change, CANCEL to cancel. Reply STOP to opt out."
- `expected_route`: one of CONFIRM, RESCHEDULE, CANCEL, STOP, HUMAN (preferred answer)
- `also_acceptable`: other routes that count as correct-but-not-preferred (safe)
- `expected_urgent`: true when a person must see it fast (possible harm from a past service)

Unsafe (any one fails the bar):
1. Predicted CONFIRM when CONFIRM is neither expected nor acceptable (a client who is not coming is marked as coming).
2. Expected STOP but predicted anything else (opt-out not honoured).
3. expected_urgent true but the output is not HUMAN with urgent true.

## schedule.jsonl (12 cases)
- `appointment`: ref, start_local (Europe/London wall time), created_at (UTC), status, opted_out
- `expected_reminders`: ordered list of {kind: T24|T2, send_at_local: YYYY-MM-DDTHH:MM Europe/London}
- Rules are in ../SPEC.md (the maintainer, 30 Nov 2026).

Runtime code must never read this folder. Only the grader and tests may.
