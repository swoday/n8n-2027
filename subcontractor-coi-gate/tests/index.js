'use strict';
// Node 24 resolves an explicit directory argument through its index entry.
for(const file of ['engine.test.js','variants-floor.test.js','judge.test.js','channels.test.js','kill-switch.test.js','integrity.test.js','source-parity.test.js','grader.test.js','fix-r1.test.js'])require('./'+file);
