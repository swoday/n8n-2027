// Compatibility entry point for node --test tests/ on Node 24.
for(const file of require('node:fs').readdirSync(__dirname).filter(f=>f.endsWith('.test.js')))require('./'+file);
