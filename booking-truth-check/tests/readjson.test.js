'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const readjson = require('../lib/readjson');

const { decodeStrictUtf8, parseStrictJson, readStrictJsonFile } = readjson;

test('F1 readjson: rejects duplicate keys at top level, nested objects, arrays, and escaped forms', () => {
  assert.throws(() => parseStrictJson('{"a":1,"a":2}'), /DUPLICATE_JSON_KEY/);
  assert.throws(
    () => parseStrictJson('{"calendar_after":[{"status":"CANCELLED","status":"CONFIRMED"}]}'),
    /DUPLICATE_JSON_KEY/
  );
  assert.throws(
    () => parseStrictJson('{"status":"CANCELLED","stat\\u0075s":"CONFIRMED"}'),
    /DUPLICATE_JSON_KEY/
  );
  assert.throws(
    () => parseStrictJson('{"😀":1,"\\uD83D\\uDE00":2}'),
    /DUPLICATE_JSON_KEY/
  );
  assert.throws(
    () => parseStrictJson('{"__proto__":1,"__proto__":2}'),
    /DUPLICATE_JSON_KEY/
  );
  assert.throws(() => parseStrictJson('{"":1,"":2}'), /DUPLICATE_JSON_KEY/);
});

test('F1 readjson: accepts repeated keys across sibling/child objects, string literals with colons/braces, and deep arrays', () => {
  const valid = parseStrictJson(
    '{"a":{"k":1,"msg":"{\\"x\\":1,\\"x\\":2}"},"b":[{"k":2},{"k":3}]}'
  );
  assert.equal(valid.a.k, 1);
  assert.equal(valid.b[1].k, 3);

  const depth = 500;
  const deepJson = '['.repeat(depth) + '{"k":1}' + ']'.repeat(depth);
  const parsedDeep = parseStrictJson(deepJson);
  assert.equal(Array.isArray(parsedDeep), true);

  const dupDeepJson = '['.repeat(depth) + '{"k":1,"k":2}' + ']'.repeat(depth);
  assert.throws(() => parseStrictJson(dupDeepJson), /DUPLICATE_JSON_KEY/);
});

test('F2 readjson: rejects invalid UTF-8 bytes and UTF-8 BOM while accepting valid UTF-8', () => {
  assert.throws(() => decodeStrictUtf8(Buffer.from([0xe9])), TypeError);
  assert.throws(() => decodeStrictUtf8(Buffer.from([0xe8])), TypeError);
  assert.throws(() => decodeStrictUtf8(Buffer.from([0xe2, 0x82])), TypeError);
  assert.throws(() => decodeStrictUtf8('not-a-buffer'), /INVALID_UTF8_BUFFER/);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'btc-readjson-'));
  try {
    const bomFile = path.join(tmp, 'bom.json');
    fs.writeFileSync(bomFile, Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from('{"a":1}', 'utf8')]));
    assert.throws(() => readStrictJsonFile(bomFile), SyntaxError);

    const validFile = path.join(tmp, 'utf8.json');
    fs.writeFileSync(validFile, '{"label":"Café ☕"}', 'utf8');
    assert.deepEqual(readStrictJsonFile(validFile), { label: 'Café ☕' });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('F1/F2 readjson: exported names contain no write/send/book/cancel/notify/mutate verbs', () => {
  const forbiddenPattern = /(write|send|book|cancel|notify|fetch|post|request|publish|delete|update|mutate)/i;
  for (const name of Object.keys(readjson)) {
    assert.equal(forbiddenPattern.test(name), false, `Unexpected export name: ${name}`);
  }
});
