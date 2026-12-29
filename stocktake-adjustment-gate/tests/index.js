'use strict';
process.env.GATE_ENABLED='true';
console.log(JSON.stringify(require('../scripts/source-digest').metadata('offline-tests',true)));
require('./contract.test');
require('./boundaries.test');
require('./variants.test');
require('./workflow.test');
require('./integrity.test');
