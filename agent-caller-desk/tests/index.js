'use strict';
// Node 24 resolves the explicit tests/ argument through this directory entry.
for(const file of require('node:fs').readdirSync(__dirname).filter(f=>f.endsWith('.test.js')).sort())require('./'+file);
