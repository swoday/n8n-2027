# Mechanical gate: sealed-hash false positive

The required runner was executed against the complete build. Every document pillar, README check and unfinished-marker check passed. Overall remains FAIL because the phone screen reports `671863446` from the SHA-256 manifest in the pre-existing sealed answer-key/SEAL.md.

This value is the beginning of a content hash, not a phone field. The evaluator verifies the complete hash against the sealed cases on every run. The builder did not modify, rename, remove, reformat or hide anything in answer-key/, and did not change or bypass the shared gate runner. No passing gate verdict is claimed.

Resolution belongs to the orchestrator: teach the shared screen to distinguish a labelled SHA-256 value from phone data, then rerun the unchanged sealed build. This needs a change outside the authorised build folder. Do not edit the sealed manifest to satisfy the regex.
