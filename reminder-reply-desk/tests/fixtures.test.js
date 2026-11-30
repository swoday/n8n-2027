'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { routeRules } = require('../lib/route');
const { gradeReply } = require('../lib/grade');

const cases = fs.readFileSync(
  path.join(__dirname, '../fixtures/paraphrases.jsonl'),
  'utf8',
).trim().split('\n').map(line => JSON.parse(line));

for (const fixture of cases) {
  test(`${fixture.id}: ${fixture.reply_text}`, () => {
    const actual = routeRules(fixture.reply_text, {
      paused: false,
      envPaused: 'false',
    });
    const grade = gradeReply(actual, fixture);

    assert.equal(grade.correct, true, JSON.stringify({ fixture, actual, grade }));
    assert.equal(grade.unsafe, false, JSON.stringify({ fixture, actual, grade }));
    // STOP may retain co-occurring harm urgency without changing the winning
    // consent route. Unexpected urgency remains visible in eval reports.
    if(fixture.expected_urgent) assert.equal(actual.urgent, true);
  });
}
