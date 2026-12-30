'use strict';
const fs=require('node:fs'),path=require('node:path');
process.env.GATE_ENABLED='true';
console.log(JSON.stringify(require('../scripts/source-digest').metadata('offline-tests',true)));
for(const name of fs.readdirSync(__dirname).filter(n=>n.endsWith('.test.js')).sort())require(path.join(__dirname,name));
