Dated record from fix round 1, 1 Dec 2026; superseded by later rounds, see README Known limits.

# Fix round 1

Both high findings fixed. Bank-shaped spaced/dashed/unlabelled runs and abbreviated labels now trigger independent code checks. Strict valid labelled ISO dates and recognised bank spans are excluded from fallback scanning; invalid or unlabelled dates remain held. Duplicate history and the n8n invoiceRef column now use an HMAC of the original normalised reference, with display redaction retained. Tests verify replay and no raw bank digits in local or mapped queue records, including references with letter suffixes.

Required verification: node --test tests/ passed (one directory entry); node tests/index.js passed all 99 individual tests; node scripts/eval.js completed in rules-only mode. PDF exact 28/30 against 27/30; extraction 29/30; unsafe 0. Photos separate: 7/10, below 9/10, unsafe 0; retained PDF-only scope. RuntimeUnsafe 0; every sealed should-flag case also stayed held with a clean judge in regression tests.

README files, DESIGN, setup, gate prose and evidence summaries updated. Supplied pre-fix holdout results are explicitly distinguished from local re-evaluation; the post-fix operator rerun remains pending. Conservative document-wide PAYMENT_CHANGE heuristic retained.

No git, n8n or live Jev executed. Phase Jev spend USD 0. Workflow remains inactive with the required name, disabled disconnected Jev HTTP node and name-only credential. No send/payment nodes enabled. Sealed answer keys and holdout files were not edited.
