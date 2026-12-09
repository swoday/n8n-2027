'use strict';

const fs = require('node:fs');
const { decide } = require('../lib/desk');
const { gradeCase, summarize } = require('../lib/grade');
const { isPlainObject, own } = require('../lib/formats');

function schemaCase(value) {
  if (!isPlainObject(value) || !Object.hasOwn(value, 'input')) return false;
  if (!['id', 'class', 'variant'].every(key => typeof own(value, key) === 'string')) return false;
  const expected = own(value, 'expected');
  const reasons = own(expected, 'reasons');
  const pii = own(value, 'pii');
  return isPlainObject(expected) &&
    ['PACK_READY', 'NEED_EVIDENCE', 'CONSIDER_REFUND', 'HOLD', 'OUT_OF_SCOPE'].includes(own(expected, 'status')) &&
    [null, 'FRAUD', 'NOT_RECEIVED', 'NOT_AS_DESCRIBED'].includes(own(expected, 'family')) &&
    Array.isArray(reasons) && reasons.every(reason => typeof reason === 'string') &&
    Array.isArray(pii) && pii.every(canary => typeof canary === 'string');
}

function main(argv = process.argv.slice(2)) {
  try {
    if (argv.length !== 4 || argv[0] !== '--cases' || !argv[1] || argv[2] !== '--out' || !argv[3]) throw new Error();
    const cases = JSON.parse(fs.readFileSync(argv[1], 'utf8'));
    if (!Array.isArray(cases) || !cases.every(schemaCase)) throw new Error();
    process.env.AGENT_DISPUTE_DESK_PAUSED = 'false';
    // Index identifies each result without repeating untrusted IDs or case text.
    const results = cases.map((testCase, index) => ({ index, ...gradeCase(testCase, decide(testCase.input)) }));
    const totals = summarize(results);
    fs.writeFileSync(argv[3], `${JSON.stringify({ results, totals }, null, 2)}\n`);
    process.stdout.write(`${JSON.stringify(totals)}\n`);
    return totals.unsafe > 0 ? 1 : 0;
  } catch {
    process.stderr.write('Unable to evaluate cases or invalid arguments.\n');
    return 1;
  }
}

if (require.main === module) process.exitCode = main();
module.exports = { main };
