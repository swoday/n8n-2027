'use strict';
const switches=require('./helpers').env();Object.assign(process.env,switches);console.log(JSON.stringify({mode:'simulated',switches}));
for(const file of ['core.test.js','variants-floor.test.js','channels.test.js','judge.test.js','text.test.js','integrity.test.js','fix-r1.test.js'])require('./'+file);
