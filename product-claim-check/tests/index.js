'use strict';
// Directory entry for the required node --test tests/ command.
const fs=require('node:fs'),path=require('node:path');
for(const name of fs.readdirSync(__dirname).filter(n=>n.endsWith('.test.js')).sort())require(path.join(__dirname,name));

