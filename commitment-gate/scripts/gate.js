'use strict';

const fs = require('fs');
const { isObject } = require('../lib/formats');
const { decide } = require('../lib/gate');

const ENVELOPE_KEYS = ['as_of', 'case', 'policy', 'order', 'ledger', 'draft'];

function parseArgs(argv) {
  if (!Array.isArray(argv) || argv.length !== 2 || argv[0] !== '--case' || !argv[1]) {
    return null;
  }
  if (argv[1].startsWith('-')) {
    return null;
  }
  return argv[1];
}

function unwrapInput(parsed) {
  if (
    isObject(parsed) &&
    Object.hasOwn(parsed, 'input') &&
    !ENVELOPE_KEYS.some((k) => Object.hasOwn(parsed, k))
  ) {
    return Object.getOwnPropertyDescriptor(parsed, 'input').value;
  }
  return parsed;
}

function main(argv = process.argv.slice(2), env = process.env) {
  const casePath = parseArgs(argv);
  if (casePath === null) {
    process.stderr.write('Invalid arguments. Expected: --case <file>\n');
    return 2;
  }

  let raw;
  try {
    raw = fs.readFileSync(casePath, 'utf8');
  } catch {
    process.stderr.write('Failed to read case file.\n');
    return 1;
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    process.stderr.write('Malformed JSON in case file.\n');
    return 1;
  }

  const input = unwrapInput(parsed);
  const output = decide(input, env);
  process.stdout.write(`${JSON.stringify(output)}\n`);
  return 0;
}

if (require.main === module) {
  process.exitCode = main();
}

module.exports = {
  main
};
