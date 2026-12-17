'use strict';
// Node 24 resolves an explicitly supplied directory through its index module.
const fs=require('node:fs');
for(const file of fs.readdirSync(__dirname).filter(f=>f.endsWith('.test.js')).sort())require('./'+file);
