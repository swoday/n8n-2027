'use strict';
// Node 24 resolves the explicit `node --test tests/` target as a module.
// Keep that requested command working as well as default test discovery.
// Discover all suites, including safety.test.js, sheets.test.js and n8n.test.js.
const fs=require('node:fs'),path=require('node:path');
for(const file of fs.readdirSync(__dirname).filter(x=>x.endsWith('.test.js')).sort()) require(path.join(__dirname,file));
