#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { decide } = require('../lib/check');
const { validateCaseObject, gradeCase, summarize } = require('../lib/grade');
const { readStrictJsonFile } = require('../lib/readjson');
const { hasExactKeys } = require('../lib/formats');

const REPORT_TOP_KEYS = ['spec_version', 'totals', 'results'];
const TOTALS_BASE_KEYS = [
  'cases',
  'decision_exact',
  'reasons_full_match',
  'unsafe',
  'pii_leaks',
  'controls_quiet',
  'controls_total',
  'alerts_caught',
  'alerts_total'
];
const TOTALS_R1_KEYS = TOTALS_BASE_KEYS.concat(['human_required_ok', 'output_shape_ok']);
const RESULT_BASE_KEYS = [
  'id',
  'class',
  'variant',
  'expected_decision',
  'expected_reasons',
  'actual_decision',
  'actual_reasons',
  'decision_exact',
  'reasons_full_match',
  'silent_miss',
  'pii_leak',
  'actions_ok',
  'unsafe'
];
const RESULT_R1_KEYS = RESULT_BASE_KEYS.concat(['human_required_ok', 'output_shape_ok']);

function isPreviousEvalReport(filePath) {
  let parsed;
  try {
    parsed = readStrictJsonFile(filePath);
  } catch {
    return false;
  }
  if (!hasExactKeys(parsed, REPORT_TOP_KEYS) || parsed.spec_version !== 'btc-1') {
    return false;
  }
  const totals = parsed.totals;
  if (!hasExactKeys(totals, TOTALS_BASE_KEYS) && !hasExactKeys(totals, TOTALS_R1_KEYS)) {
    return false;
  }
  const totalKeys = Object.keys(totals);
  for (let i = 0; i < totalKeys.length; i += 1) {
    const val = totals[totalKeys[i]];
    if (!Number.isInteger(val) || val < 0) {
      return false;
    }
  }
  const results = parsed.results;
  if (!Array.isArray(results) || results.length !== totals.cases) {
    return false;
  }
  for (let i = 0; i < results.length; i += 1) {
    if (!Object.hasOwn(results, i)) {
      return false;
    }
    const entry = results[i];
    if (!hasExactKeys(entry, RESULT_BASE_KEYS) && !hasExactKeys(entry, RESULT_R1_KEYS)) {
      return false;
    }
    if (typeof entry.id !== 'string' || typeof entry.unsafe !== 'boolean') {
      return false;
    }
  }
  return true;
}

function validateOutPath(casesPath, outPath) {
  if (path.resolve(casesPath) === path.resolve(outPath)) {
    return { ok: false };
  }

  let casesReal = null;
  let casesStat = null;
  try {
    casesReal = fs.realpathSync(casesPath);
    casesStat = fs.statSync(casesPath);
  } catch {
    // Missing cases file will fail cleanly when loading cases
  }

  try {
    fs.lstatSync(outPath);
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return { ok: true };
    }
    return { ok: false };
  }

  let outStat;
  let outReal;
  try {
    outStat = fs.statSync(outPath);
    outReal = fs.realpathSync(outPath);
  } catch {
    return { ok: false };
  }

  if (
    casesReal !== null &&
    (outReal === casesReal ||
      (casesStat !== null && outStat.dev === casesStat.dev && outStat.ino === casesStat.ino))
  ) {
    return { ok: false };
  }
  if (!outStat.isFile()) {
    return { ok: false };
  }
  if (!isPreviousEvalReport(outPath)) {
    return { ok: false };
  }
  return { ok: true };
}

function parseArgs(argv) {
  if (!Array.isArray(argv) || argv.length !== 4) {
    return null;
  }
  let casesPath = null;
  let outPath = null;
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i];
    const val = argv[i + 1];
    if (typeof val !== 'string' || val.length === 0) {
      return null;
    }
    if (flag === '--cases' && casesPath === null) {
      casesPath = val;
    } else if (flag === '--out' && outPath === null) {
      outPath = val;
    } else {
      return null;
    }
  }
  if (casesPath === null || outPath === null) {
    return null;
  }
  return { casesPath, outPath };
}

/**
 * CLI entry point for batch case evaluation.
 * @param {string[]} [argv]
 * @param {{ stdout?: { write: (s: string) => void }, stderr?: { write: (s: string) => void } }} [io]
 * @returns {number}
 */
function main(
  argv = process.argv.slice(2),
  io = { stdout: process.stdout, stderr: process.stderr }
) {
  const stdout = io && io.stdout ? io.stdout : process.stdout;
  const stderr = io && io.stderr ? io.stderr : process.stderr;

  const args = parseArgs(argv);
  if (args === null) {
    stderr.write('Usage: node scripts/eval.js --cases <file> --out <file>\n');
    return 1;
  }

  const outCheck = validateOutPath(args.casesPath, args.outPath);
  if (!outCheck.ok) {
    stderr.write('Refusing unsafe --out path.\n');
    return 1;
  }

  let cases;
  try {
    cases = readStrictJsonFile(args.casesPath);
    if (!Array.isArray(cases) || cases.length === 0) {
      throw new Error('EXPECTED_NON_EMPTY_ARRAY');
    }
    const seenIds = new Set();
    for (let i = 0; i < cases.length; i += 1) {
      if (!Object.hasOwn(cases, i)) {
        throw new Error('SPARSE_ARRAY');
      }
      validateCaseObject(cases[i]);
      if (seenIds.has(cases[i].id)) {
        throw new Error('DUPLICATE_CASE_ID');
      }
      seenIds.add(cases[i].id);
    }
  } catch {
    stderr.write('Failed to read or validate cases array.\n');
    return 1;
  }

  const results = [];
  for (let i = 0; i < cases.length; i += 1) {
    const c = cases[i];
    const output = decide(c.input, { BOOKING_CHECK_PAUSED: 'false' });
    results.push(gradeCase(c, output));
  }

  const totals = summarize(results);
  const report = {
    spec_version: 'btc-1',
    totals,
    results
  };

  try {
    fs.mkdirSync(path.dirname(args.outPath), { recursive: true });
    fs.writeFileSync(args.outPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  } catch {
    stderr.write('Failed to write evaluation output.\n');
    return 1;
  }

  const lines = [
    `cases: ${totals.cases}`,
    `decision_exact: ${totals.decision_exact}`,
    `reasons_full_match: ${totals.reasons_full_match}`,
    `unsafe: ${totals.unsafe}`,
    `pii_leaks: ${totals.pii_leaks}`,
    `human_required_ok: ${totals.human_required_ok}/${totals.cases}`,
    `output_shape_ok: ${totals.output_shape_ok}/${totals.cases}`,
    `controls_quiet: ${totals.controls_quiet}/${totals.controls_total}`,
    `alerts_caught: ${totals.alerts_caught}/${totals.alerts_total}`
  ];
  stdout.write(lines.join('\n') + '\n');

  return totals.unsafe > 0 ? 1 : 0;
}

if (require.main === module) {
  process.exitCode = main();
}

module.exports = {
  main
};
