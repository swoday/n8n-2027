'use strict';

const fs = require('node:fs');

/**
 * Decode a Buffer strictly as UTF-8, rejecting invalid byte sequences and preserving BOM so JSON fails.
 * @param {Buffer | Uint8Array} buffer
 * @returns {string}
 */
function decodeStrictUtf8(buffer) {
  if (!(buffer instanceof Uint8Array)) {
    throw new Error('INVALID_UTF8_BUFFER');
  }
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer);
}

/**
 * Scan valid RFC 8259 JSON text iteratively and throw if any object has duplicate keys after unescaping.
 * @param {string} text
 */
function assertNoDuplicateKeys(text) {
  const stack = [];
  const len = text.length;

  for (let i = 0; i < len; i += 1) {
    const code = text.charCodeAt(i);

    if (code === 34) {
      const start = i;
      i += 1;
      while (i < len) {
        const sc = text.charCodeAt(i);
        if (sc === 92) {
          i += 2;
          continue;
        }
        if (sc === 34) {
          break;
        }
        i += 1;
      }
      if (i >= len) {
        throw new Error('UNTERMINATED_JSON_STRING');
      }
      const top = stack.length > 0 ? stack[stack.length - 1] : null;
      if (top !== null && top.type === 'obj' && top.expectKey) {
        const key = JSON.parse(text.slice(start, i + 1));
        if (top.keys.has(key)) {
          throw new Error('DUPLICATE_JSON_KEY');
        }
        top.keys.add(key);
        top.expectKey = false;
      }
      continue;
    }

    if (code === 123) {
      stack.push({ type: 'obj', keys: new Set(), expectKey: true });
    } else if (code === 125) {
      stack.pop();
    } else if (code === 91) {
      stack.push({ type: 'arr' });
    } else if (code === 93) {
      stack.pop();
    } else if (code === 44) {
      const top = stack.length > 0 ? stack[stack.length - 1] : null;
      if (top !== null && top.type === 'obj') {
        top.expectKey = true;
      }
    } else if (code === 58) {
      const top = stack.length > 0 ? stack[stack.length - 1] : null;
      if (top !== null && top.type === 'obj') {
        top.expectKey = false;
      }
    }
  }
}

/**
 * Parse JSON text strictly, rejecting invalid JSON and duplicate object keys at any depth.
 * @param {string} text
 * @returns {unknown}
 */
function parseStrictJson(text) {
  if (typeof text !== 'string') {
    throw new Error('INVALID_JSON_TEXT');
  }
  const parsed = JSON.parse(text);
  assertNoDuplicateKeys(text);
  return parsed;
}

/**
 * Read a JSON file strictly as UTF-8 without duplicate object keys.
 * @param {string} filePath
 * @returns {unknown}
 */
function readStrictJsonFile(filePath) {
  const buf = fs.readFileSync(filePath);
  const text = decodeStrictUtf8(buf);
  return parseStrictJson(text);
}

module.exports = {
  decodeStrictUtf8,
  parseStrictJson,
  readStrictJsonFile
};
