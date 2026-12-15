# Review round 2 (Claude Code Opus, read-only), 15 Dec 2026 16:49-16:52 UK


## Verdict: FIX (documentation only; the code passes)

F1-F7 are all fixed in my own repros, and the decision core has not regressed. I found no new silent miss, PII leak or throw. What blocks PASS is the docs: one false statement about reviewer independence, plus results that predate the fix round. No code change is needed.

## F1-F7 status

| ID | Status | My check |
|---|---|---|
| F1 | **Fixed** | Plain, escaped (`st\u0061tus`, either order), same-value, nested-in-array, wrapper-level and `__proto__` duplicates all return `INPUT_INVALID`, exit 1. I injected a duplicate at every key position in the sealed key, plain and fully escaped: 4,882/4,882 caught. All 40 clean cases were accepted. |
| F2 | **Fixed** | 10 invalid byte patterns rejected, including overlongs (2, 3 and 4 byte), encoded surrogates, above U+10FFFF, truncated and stray bytes. BOM and UTF-16 files are also rejected. |
| F3 | **Fixed** | `human_required` false, missing or the string `"true"` is now `unsafe`. |
| F4 | **Fixed** | Wrong `booking_id`, extra key, wrong key order, wrong `spec_version` and null output are all `unsafe`. |
| F5 | **Fixed** | A label or transcript leak is caught with `pii: []`. |
| F6 | **Fixed** | `--out` is refused for the same path, `./x/../`, symlink, hardlink, dangling link, symlinked directory, non-report file, empty file and directory. The cases file stayed intact. Overwriting an earlier report still works. |
| F7 | **Fixed** | Empty array and duplicate IDs exit 1 and write nothing. |
| S1 | **Documented** | `README.md:78`, Known limits item 9. Missing from DESIGN (see D4). |

Lone `\u` surrogates behave correctly: different ones before and after give `COLLATERAL_CHANGE`, identical ones give OK, and one in a key or ID gives `INPUT_INVALID`.

## Findings

Repro for the D rows is to read the cited line against the evidence named.

| ID | Sev | Where | Expected | Got | Fix |
|---|---|---|---|---|---|
| D1 | MEDIUM | `DESIGN.md:75`, `:84`; `gate/05-evals.md:22` | A true account of who saw the sealed key | Docs say the reviewer had no sealed-case access and the key was "Never seen by builder or reviewer". **False:** the reviewer is Claude Opus, which wrote the key and ran it in both rounds (stated in `review-r1.md`). | Say: "The reviewer is the same model family that wrote the key and had access to it. The builder did not. The blind probe is the check written without sight of the key." |
| D2 | MEDIUM | `README.md:63`, `:98`; `DESIGN.md:68`; `gate/02:10`, `:21`; `gate/05:44`; `gate/07:19` | 187 tests (`fix-r1-tests.txt`) | 176, linked to `build1-tests.txt`. That was true of build 1 but not of the shipped code. | Change to 187 and link the `fix-r1-*` files, including the eval tables in DESIGN and `gate/05`. The other scores are unchanged. |
| D3 | MEDIUM | `README.md:62`, `DESIGN.md:67`, `gate/05:24` | Evidence for "probe reference agreed 40/40 [measured in our run]" | No file in `evidence/rerun/` shows it. I can't confirm or refute it. | Add the output file, or remove the claim. |
| D4 | LOW | `DESIGN.md:103` | S1 listed | The known-limits list omits the wrong-customer gap. | Copy README item 9. |
| D5 | LOW | `DESIGN.md:77-97`, `gate/06:22` | The current phase history | Review shown as "in progress", no fix-round row, and build 2 and review tokens say "see evidence" although `evidence/usage/*.json` has them. | Add the rows and figures. |
| D6 | LOW | `DESIGN.md:95` | A source for the blind-probe tokens (147,691 etc.) | No probe usage file in `evidence/usage/`. | Add it, or mark the figures as unsourced. |
| D7 | LOW | `DESIGN.md:57`, `gate/05:11-14` | The unsafe definition matches the grader | The grader now also counts `human_required` and output-shape failures. A clean control that wrongly gets `INPUT_INVALID` therefore counts as `unsafe: 1`. | Update the definition. |
| G1 | LOW | `lib/grade.js:180-228` | Clean case with label `OK` or `false` grades clean | `pii_leaks: 1`, exit 1, because the label matches a fixed output word. SCHEMA already required labels to be listed, and it fails closed. | Note in SCHEMA that labels must not equal output words. |
| G2 | LOW | `lib/grade.js:180-228` | Leaked `customer_ref` flagged (SPEC section 5) | Not flagged when the case omits it from `pii`. Not introduced by the fix, and the sealed key lists every one. | Add `customer_ref` to the automatic canaries. |

G1 and G2 affect only the grader, not the checker, and are optional.

## Claim check

- **Numbers that match evidence:** dev 36/36, sealed key 40/40 with 12/12 controls and 28/28 alerts, probe 30/30 with 10/10 and 20/20, 0 unsafe, 0 PII leaks, and kill switch 11/11. Plan, key and build 1 token figures also match.
- **Wording:** no overclaim of "validated", "production-ready" or "prevents double bookings". "Prevents" appears once, about other vendors' tools. The README says results are synthetic and that no live salon has used it.

## Totals

- **`node --test tests/*.test.js`:** 187 pass, 0 fail.
- **Sealed key eval:** exit 0
  - 40 cases, decisions 40/40, reasons 40/40
  - 0 unsafe, 0 PII leaks
  - `human_required` 40/40, output shape 40/40
  - controls quiet 12/12, alerts caught 28/28
- **Adversarial set through the CLI path:** 1,042/1,042 agree.
- **Random comparison through the CLI path:** 200,000/200,000 agree with my reference (70,188 OK, 50,195 invalid), with 0 misses, leaks, shape errors or throws.
- **CLI against library:** 1 difference in 402,086 runs. It is the known F8 case (an object from another JS realm), which the CLI handles correctly by re-parsing.
- **Separate CLI processes:** 76/76 key and dev cases correct. All 47 edge files gave the right decision and reasons.
- **Kill switch:** 50/50.

## Limits of this review

- The adversarial and random runs called the CLI's `main()` in one process, reading a real file each time. Only the 76 cases and 47 edge files used separate processes.
- I wrote the sealed key and the reference, so their agreement is not evidence from a second party.
- I did not rerun the blind probe; I only checked its recorded output.
- Repo files outside `evidence/usage/` were hash-identical before and after my repro runs, and the key hash still starts `bc0341d2`. Scratch files were kept outside the repo.

## To reach PASS

Correct D1-D3; D4-D7 can go in the same edit. A text check of those lines is enough, with no further code review.
