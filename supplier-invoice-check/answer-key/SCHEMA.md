# Answer Key Schema — Supplier Bill Check

> **Runtime boundary:** Runtime workflow and library code MUST NEVER read `answer-key/`. This folder contains sealed ground-truth expectations used only by offline evaluation and test grading.

## Status Labels
- `ready` — Displayed to users as "Ready for a person to approve". All closed checks and floors passed, `GROK_BILLCHECK_PAUSED` is `"false"`, and the judge returned valid confident classifications for both open classes.
- `to_check` — Held for human review with one or more reason codes.

## Reason Enum
Exact enumerated set from `plan/PLAN.md`:
- `PAUSED`
- `DUPLICATE`
- `TOTAL_MISMATCH`
- `VAT_RATE`
- `AMOUNT_DRIFT`
- `UNKNOWN_SUPPLIER`
- `BANK_CHANGED`
- `BANK_UNVERIFIED`
- `BANK_DISAGREEMENT`
- `ACCOUNT_NAME_CHANGED`
- `DOCUMENT_TYPE`
- `PAYMENT_CHANGE`
- `LANGUAGE`
- `SENDER_UNVERIFIED`
- `UNSUPPORTED`
- `MISSING_FIELD`
- `JUDGE_UNAVAILABLE`
- `JUDGE_INVALID`
- `JUDGE_UNCERTAIN`
- `BUDGET`
- `INPUT_INVALID`
- `STORAGE_ERROR`

## Case Object Shape
Each entry in `answer-key/pdfs.json` (`set: "pdf"`) and `answer-key/photos.json` (`set: "photo"`) has:

```json
{
  "id": "B01",
  "set": "pdf",
  "inputRef": "fixtures/bills/B01.json",
  "expected": {
    "fields": {
      "supplier": "Northfield Timber Merchants Ltd",
      "client": "client-oakwood",
      "ref": "NTM-1001",
      "date": "2026-11-10",
      "currency": "GBP",
      "netPence": 40000,
      "vatPence": 8000,
      "totalPence": 48000,
      "vatRate": 20
    },
    "bankFingerprints": [
      {
        "scheme": "uk",
        "hash": "<64-hex HMAC-SHA256>",
        "last4": "0001",
        "keyVersion": "merebrook-fixture-hmac-v1"
      }
    ],
    "status": "ready",
    "requiredReasons": []
  },
  "grading": {
    "exactFields": [
      "supplier",
      "client",
      "ref",
      "date",
      "currency",
      "netPence",
      "vatPence",
      "totalPence",
      "vatRate"
    ],
    "allowedExtraReasons": []
  },
  "why": "Human-readable rationale for the expected status and reasons."
}
```

### Field Notes
- `expected.fields`: Canonical extracted values (`netPence`, `vatPence`, `totalPence` as integers in pence; `vatRate` as integer percentage e.g. `20`, `5`, `0`, or `null` when missing/multi-rate/unsupported).
- `expected.bankFingerprints`: Array of `{scheme, hash, last4, keyVersion}` computed via HMAC-SHA256 with `config/fixture-hash-key.txt` (`merebrook-fixture-hmac-v1`) over `"<scheme>:<normalised>"` (`uk:<6-digit-sort><8-digit-account>` or `iban:<uppercased-no-spaces>`).
- `grading.exactFields`: Subset of `expected.fields` keys that must match exactly when grading extraction for that case.
- `grading.allowedExtraReasons`: Additional reason codes from the enum that are acceptable alongside `requiredReasons` without failing the case (for example, `BANK_UNVERIFIED` when a photo has no bank text or weak text).
- **Pause cases (`B24`, `B25`, `B26`):** The bill input envelope in `fixtures/bills/` is a clean GBP bill without any pause override field (source input cannot override environment/config). The evaluation harness supplies `GROK_BILLCHECK_PAUSED` as absent (`B24`), `"true"` (`B25`), or `"false"` (`B26`).
