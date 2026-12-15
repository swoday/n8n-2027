#!/usr/bin/env node
'use strict';

const { decide } = require('../lib/check');
const { validateCaseObject } = require('../lib/grade');
const { readStrictJsonFile } = require('../lib/readjson');

function safeOutput(reasonCode) {
  return {
    spec_version: 'btc-1',
    decision: 'ALERT',
    reasons: [reasonCode],
    booking_id: null,
    human_required: true,
    actions_taken: []
  };
}

function isUnpaused(env) {
  return (
    env !== null &&
    typeof env === 'object' &&
    Object.hasOwn(env, 'BOOKING_CHECK_PAUSED') &&
    env.BOOKING_CHECK_PAUSED === 'false'
  );
}

/**
 * CLI entry point for single-case evaluation.
 * @param {string[]} [argv]
 * @param {Record<string, string | undefined>} [env]
 * @param {{ stdout?: { write: (s: string) => void } }} [io]
 * @returns {number}
 */
function main(argv = process.argv.slice(2), env = process.env, io = { stdout: process.stdout }) {
  const stdout = io && io.stdout ? io.stdout : process.stdout;
  const paused = !isUnpaused(env);

  if (!Array.isArray(argv) || argv.length !== 2 || argv[0] !== '--case' || typeof argv[1] !== 'string' || argv[1].length === 0) {
    stdout.write(JSON.stringify(safeOutput(paused ? 'PAUSED' : 'INPUT_INVALID')) + '\n');
    return 1;
  }

  if (paused) {
    stdout.write(JSON.stringify(safeOutput('PAUSED')) + '\n');
    return 0;
  }

  let parsed;
  try {
    parsed = readStrictJsonFile(argv[1]);
    if (Array.isArray(parsed)) {
      throw new Error('ARRAY_NOT_ALLOWED');
    }
    validateCaseObject(parsed);
  } catch {
    stdout.write(JSON.stringify(safeOutput('INPUT_INVALID')) + '\n');
    return 1;
  }

  const out = decide(parsed.input, env);
  stdout.write(JSON.stringify(out) + '\n');
  return 0;
}

if (require.main === module) {
  process.exitCode = main();
}

module.exports = {
  main
};
