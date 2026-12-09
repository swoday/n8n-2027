'use strict';
// Builder-authored directory entry for Node runtimes that execute a directory as one suite.
for(const file of require('node:fs').readdirSync(__dirname).filter(f=>f.endsWith('.test.js')).sort())require('./'+file);
