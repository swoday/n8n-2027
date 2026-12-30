# Run the constrained Node showcase

This is a Node.js demo. An n8n version was built, failed its manual test and is withheld. Apart from that n8n test, all test and graded results below are for the Node.js version only.

Constrained showcase, parked, no offer. Synthetic data only. Every example person and company is fictional. No AI model is used at run time. No judge.

**The workflow FAILED its final manual n8n test.** On 30 December 2026 the inactive fixed copy held all 3 of 3 main cases at Output, including the clean case with KILL_SWITCH and OUTPUT_INVALID. It released 0 of 1 clean case and 0 READY of 3 cases. Nothing reached READY, so it failed closed. It cannot release a clean job inside n8n. Earlier passing runs were pre-fix. The likely cause, not confirmed, is trigger-record access that works in the offline harness but not in n8n.

The public copy excludes workflow.json, workflow.sdk.ts, scripts/build-workflow.js and the workflow canvas image. It also excludes the private answer key. There are no import steps. The node layout belongs to the withheld n8n version, which was run and failed its final synthetic runtime test. Hang and abort paths remain untested.

## Requirements

The code uses CommonJS and has no package dependencies to install. Documentation checks used Node 24.24.0 on 30 December 2026. Run commands from the folder root. On Node 24, both full test commands need the existing compatibility hook:

```sh
NODE_OPTIONS='--test-isolation=none --require ./tests/runner-compat.cjs' node --test tests/
NODE_OPTIONS='--test-isolation=none --require ./tests/runner-compat.cjs' node --test tests/*.test.js
```

Both full test commands pass on this public copy. 665 tests that need the withheld workflow files are skipped, and so is the seal test, because the answer key is not shipped.

## What was run

The rows below are checks on 30 December 2026 in disposable copies. The private key was never copied or opened.

| Copy and test command | Reported results | Exit |
|---|---|---|
| Private source; directory command | 2,439 pass, 0 fail, 0 skipped, of 2,439 tests | 0 |
| Public copy; private answer key and workflow files absent; directory command | 1,773 pass, 0 fail, 666 skipped, of 2,439 tests | 0 |
| Public copy; private answer key and workflow files absent; glob command | 1,773 pass, 0 fail, 666 skipped, of 2,439 tests | 0 |

Of the 666 skipped tests on the public copy, 665 need the withheld workflow files (skip reason "n8n workflow withheld after failed manual n8n test"), and 1 is **sealed file verification** in tests/integrity.test.js, because the answer key is not shipped.

The two evaluation commands also run on the public copy:

```sh
node scripts/eval.js --dev --gate-enabled true
node scripts/eval.js --dev --gate-enabled false
```

Enabled: 8 of 8 exact, 3 of 3 clean, 0 wrong releases. Disabled: 0 READY.

## Checks readers can run without the withheld files

Run the development fixtures directly through the engine, and run the focused tests. They do not check workflow parity, source-digest reporting, seal integrity or n8n runtime behaviour.

The following direct development check ran unchanged in the stripped copy on 30 December 2026:

```sh
node -e '
const rows = require("./fixtures/dev-cases.json");
const labels = require("./fixtures/dev-labels.json");
const E = require("./lib/engine");
const config = require("./lib/schema").defaultConfig;
for (const enabled of [true, false]) {
  let exact = 0, ready = 0, wrong = 0, clean = 0, totalClean = 0;
  for (const row of rows) {
    const d = E.run(row.input, {
      config, trustedNow: "2026-12-30T12:00:00Z",
      killSwitch: !enabled, harnessFault: row.harness_fault
    });
    const label = labels.find(x => x.ref === row.ref);
    exact += d.status === label.expected.status &&
      JSON.stringify(d.reasons) === JSON.stringify(label.expected.reasons);
    ready += d.status === "READY_FOR_HANDOVER_SIGNOFF";
    wrong += d.status === "READY_FOR_HANDOVER_SIGNOFF" &&
      label.expected.status === "HOLD_CLOSEOUT_REVIEW";
    if (label.clean_control) {
      totalClean++;
      clean += d.status === "READY_FOR_HANDOVER_SIGNOFF";
    }
  }
  console.log(JSON.stringify({enabled, cases: rows.length, exact,
    ready, wrong, clean, totalClean}));
}'
```

Real aggregate output:

```json
{"enabled":true,"cases":8,"exact":8,"ready":3,"wrong":0,"clean":3,"totalClean":3}
{"enabled":false,"cases":8,"exact":0,"ready":0,"wrong":0,"clean":0,"totalClean":3}
```

Enabled: 8 exact of 8 supplied cases, 3 clean releases of 3 and 0 wrong releases of 8. Disabled: 0 READY of 8 supplied cases, 0 clean releases of 3 and 0 wrong releases of 8. Disabled exact matches are 0 of 8 because KILL_SWITCH is added to every object fixture, while the labels describe the enabled run.

```sh
NODE_OPTIONS='--test-isolation=none --require ./tests/runner-compat.cjs' node --test tests/boundaries.test.js tests/channels.test.js tests/dependencies.test.js tests/fix-round1.test.js tests/kill-switch.test.js tests/variants.test.js
```

This focused command passed 1,566 of 1,566 tests, with 0 failures and 0 skipped, in the stripped copy on 30 December 2026.

## Node kill switch

Normal Node engine processing requires the exact option `killSwitch: false`. Any other switch value holds. Use `killSwitch: true` to stop releases. Do not pass the switch inside the submitted job envelope. The direct command above explicitly tests both settings. Trusted time is also an explicit harness value, not a submitted assertion or the ambient clock.

The recorded runner post-fix switch-off regressions on 30 December 2026 returned 0 READY of 40 sealed cases and 0 READY of 40 blind cases. These are recorded regressions, not new documentation runs.

## What a client must rebuild and retest

Rebuild the n8n source-record binding and final-output supervision first. Check trigger-record access in the real runtime. Repeat clean release, risky hold, forced engine failure and switch off on the exact final inactive version. Check skipped nodes, missing output, raw pass-through, hang and abort handling. A passing offline harness does not establish runtime behaviour. Do not reuse the earlier pre-fix passing runs.

If a future implementation uses an SDK import, set executionOrder to v1, saveDataSuccessExecution to none, saveDataErrorExecution to none and saveManualExecutions to false by hand. Inspect the resulting instance settings and retention. These are future rebuild requirements, not import instructions for a shipped artifact.

The workflow note still says a rerun is required. It was retained because editing it would change the workflow hash. The final rerun has now failed.

Map a representative job-management export and add a checklist and snag source. The Jobber jobs export lacks those decisions and customer sign-off decisions. Bind document metadata to a document store, capture full sign-off history, maintain an authorised party register and replace mock receipts with durable storage. Route holds to the office manager's chosen channel. These integrations are proposed and untested. No live Jobber or Tradify export was used; the schema is pinned from the plan.

## Human and data boundaries

Real snags carry descriptions and this contract holds any non-blank description. Any non-blank held text or Other holds. IDs and fileRef are shape-only; allowed uppercase wording up to 32 characters can pass. Display names, titles, addresses and file names hold if supplied. The runtime holds scopeVersion above 9007199254740991 although the sealed contract allows any positive integer; this adds holds only. Prior decimal rounding upstream cannot be recovered.

If Output itself were skipped, the raw record would be the last item. Receipt hashes are unkeyed and detect accidental edits only. No live authority, document authenticity or complete history is established.

A person approves every READY and closes every job. READY is not approval to close a job, invoice or release retention. Not legal, building-control or payment advice. Real customer or crew names require UK GDPR review. The client chooses retention and hosting region. Flag for the client's counsel, never legal advice. This governance and reliability review is not a certification, pen test or legal opinion.

<!-- public-workflow-hashes:start -->
## Public copy checks

The tested private source digest is f0a065bb0fd0. The public source digest is 83293c174258. They differ because the public copy withholds workflow.json, workflow.sdk.ts and scripts/build-workflow.js, and each absent file is hashed as an explicit WITHHELD marker.

The offline seal test `sealed file verification` in `tests/integrity.test.js` is skipped only when the private answer key is absent. In a private-source copy containing that answer key, the same test runs. Skipping it does not prove seal integrity in the public copy.

| File or digest | SHA-256 |
|---|---|
| workflow.json private export (withheld) | `14e3e0171587ba53efcc6ddad0951ec327a0165edb985a6be2999aea3086bf3a` |
| workflow.sdk.ts private export (withheld) | `8871c695fab4cd7a5f50815a7832fda6239438b98b92ecd5c4d12dcdef72bcff` |
| Earlier workflow recorded in the n8n run; withheld | `16e126861a49249007c5b6c0cf93ad781fc598f396c99ff0b9493a843830f884` |

Historical evaluation digests identify the files used in those runs; they are not rewritten to match a later public file.

<!-- public-workflow-hashes:end -->
