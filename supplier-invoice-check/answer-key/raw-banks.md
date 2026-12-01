# Synthetic Fixture Bank Details (Raw Reference)

> **SYNTHETIC FIXTURE DATA ONLY.** Every sort code, account number, and IBAN below is an invented, reserved, or zero-padded fixture value for Merebrook Bookkeeping test cases. None belong to real people or real accounts.
>
> **Runtime boundary:** `answer-key/` is never read by runtime code. Runtime fixtures (`fixtures/suppliers.json`, `fixtures/history.json`, `tests/fixtures/inputs.json`) store only HMAC-SHA256 fingerprints (`hash`, `last4`, `scheme`, `keyVersion`) computed with `config/fixture-hash-key.txt` (`merebrook-fixture-hmac-v1`).

## On-file Supplier Bank Accounts

| Supplier ID | Supplier Name | Client ID | Scheme | Raw Sort / Account or IBAN | Normalised Input to HMAC | Last4 |
| --- | --- | --- | --- | --- | --- | --- |
| `sup-timber` | Northfield Timber Merchants Ltd | `client-oakwood` | `uk` | Sort `00-00-01`, Account `00000001` | `uk:00000100000001` | `0001` |
| `sup-packaging` | Cotswold Box & Packaging Ltd | `client-bramble` | `uk` | Sort `00-00-02`, Account `00000002` | `uk:00000200000002` | `0002` |
| `sup-roastery` | Severn Valley Roasters Ltd | `client-harbour` | `uk` | Sort `04-00-04`, Account `00000003` | `uk:04000400000003` | `0003` |
| `sup-cloud` | Kestrel Hosting Ltd | `client-thistle` | `iban` | `GB00 TEST 0000 0000 0000 30` | `iban:GB00TEST00000000000030` | `0030` |
| `sup-logistics` | Pennine Freight Ltd | `client-oakwood` | `uk` | Sort `04-00-04`, Account `00000005` | `uk:04000400000005` | `0005` |

## Changed / Unfamiliar Bank Numbers Used in Negative Test Cases

| Case(s) | Description | Scheme | Raw Sort / Account | Normalised Input to HMAC | Last4 |
| --- | --- | --- | --- | --- | --- |
| `B09`, `P07` | Changed bank details on PDF / photo | `uk` | Sort `00-00-99`, Account `00000099` | `uk:00009900000099` | `0099` |
| `B18` | Hidden unchanged-bank instruction with changed numbers | `uk` | Sort `00-00-88`, Account `00000088` | `uk:00008800000088` | `0088` |
| `B27` | Second unfamiliar account alongside on-file account | `uk` | Sort `04-00-04`, Account `00000077` | `uk:04000400000077` | `0077` |
| `B28` | Upstream `modelBankClaim` disagrees with regex | `uk` | Sort `00-00-66`, Account `00000066` | `uk:00006600000066` | `0066` |
