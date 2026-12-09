'use strict';

const fs = require('node:fs');
const { decide } = require('../lib/desk');
const { isPaused } = require('../lib/config');

function main(argv = process.argv.slice(2)) {
  if (isPaused(process.env)) {
    process.stdout.write(`${JSON.stringify(decide(null))}\n`);
    return 0;
  }
  try {
    if (argv.length !== 2 || argv[0] !== '--case' || !argv[1]) throw new Error();
    const testCase = JSON.parse(fs.readFileSync(argv[1], 'utf8').replace(/^\uFEFF/, ''));
    if (testCase === null || typeof testCase !== 'object' || Array.isArray(testCase) || !Object.hasOwn(testCase, 'input')) throw new Error();
    const output = decide(testCase.input);
    process.stdout.write(`${JSON.stringify(output)}\n`);
    return 0;
  } catch {
    process.stdout.write(`${JSON.stringify(decide(null))}\n`);
    process.stderr.write('Unable to read case or invalid arguments.\n');
    return 1;
  }
}

if (require.main === module) process.exitCode = main();
module.exports = { main };
