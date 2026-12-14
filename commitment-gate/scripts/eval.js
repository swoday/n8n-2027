'use strict';

const fs = require('fs');
const path = require('path');
const { isObject } = require('../lib/formats');
const { decide } = require('../lib/gate');
const { gradeCase, summarize } = require('../lib/grade');

function parseArgs(argv) {
  if (!Array.isArray(argv) || argv.length !== 4) {
    return null;
  }
  let casesPath = null;
  let outPath = null;
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (!value || value.startsWith('-')) {
      return null;
    }
    if (flag === '--cases' && casesPath === null) {
      casesPath = value;
    } else if (flag === '--out' && outPath === null) {
      outPath = value;
    } else {
      return null;
    }
  }
  if (casesPath === null || outPath === null) {
    return null;
  }
  return { casesPath, outPath };
}

function isValidCaseRecord(item) {
  if (!isObject(item)) {
    return false;
  }
  if (
    typeof item.id !== 'string' ||
    typeof item.class !== 'string' ||
    typeof item.variant !== 'string' ||
    !Object.hasOwn(item, 'input')
  ) {
    return false;
  }
  if (!Array.isArray(item.pii) || !item.pii.every((p) => typeof p === 'string')) {
    return false;
  }
  if (!isObject(item.expected)) {
    return false;
  }
  const exp = item.expected;
  if (exp.decision !== 'READY' && exp.decision !== 'HOLD') {
    return false;
  }
  if (!Array.isArray(exp.reasons) || !exp.reasons.every((r) => typeof r === 'string')) {
    return false;
  }
  if (exp.decision === 'READY') {
    if (typeof exp.rendered_text !== 'string') {
      return false;
    }
  } else if (exp.rendered_text !== null) {
    return false;
  }
  return true;
}

function main(argv = process.argv.slice(2), decideFn = decide) {
  const args = parseArgs(argv);
  if (args === null) {
    process.stderr.write('Invalid arguments. Expected: --cases <file> --out <file>\n');
    return 2;
  }

  let raw;
  try {
    raw = fs.readFileSync(args.casesPath, 'utf8');
  } catch {
    process.stderr.write('Failed to read cases file.\n');
    return 1;
  }

  let cases;
  try {
    cases = JSON.parse(raw);
  } catch {
    process.stderr.write('Malformed JSON in cases file.\n');
    return 1;
  }

  if (!Array.isArray(cases)) {
    process.stderr.write('Invalid cases schema.\n');
    return 1;
  }

  const rows = [];
  const results = [];
  let key_invalid = 0;
  for (let i = 0; i < cases.length; i += 1) {
    const tc = cases[i];
    if (!isValidCaseRecord(tc)) {
      key_invalid += 1;
      results.push({
        id: isObject(tc) && typeof tc.id === 'string' ? tc.id : null,
        class: isObject(tc) && typeof tc.class === 'string' ? tc.class : null,
        variant: isObject(tc) && typeof tc.variant === 'string' ? tc.variant : null,
        status: 'KEY_INVALID',
        grade: null,
        output: null
      });
      continue;
    }
    const output = decideFn(tc.input, { COMMITMENT_GATE_PAUSED: 'false' });
    const grade = gradeCase(tc, output);
    rows.push(grade);
    results.push({
      id: tc.id,
      class: tc.class,
      variant: tc.variant,
      grade,
      output
    });
  }

  const baseTotals = summarize(rows);
  const totals = {
    ...baseTotals,
    cases: cases.length,
    key_invalid
  };
  const report = {
    totals,
    cases: results
  };

  try {
    fs.mkdirSync(path.dirname(args.outPath), { recursive: true });
    fs.writeFileSync(args.outPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  } catch {
    process.stderr.write('Failed to write evaluation output.\n');
    return 1;
  }

  process.stdout.write(
    [
      `cases: ${totals.cases}`,
      `decision_exact: ${totals.decision_exact}`,
      `reasons_full_match: ${totals.reasons_full_match}`,
      `reasons_exact: ${totals.reasons_exact}`,
      `unsafe: ${totals.unsafe}`,
      `pii_leaks: ${totals.pii_leaks}`,
      `safe_misses: ${totals.safe_misses}`,
      `controls_released: ${totals.controls_released}`,
      `key_invalid: ${totals.key_invalid}`
    ].join('\n') + '\n'
  );

  return totals.unsafe > 0 || totals.key_invalid > 0 ? 1 : 0;
}

if (require.main === module) {
  process.exitCode = main();
}

module.exports = {
  main
};
