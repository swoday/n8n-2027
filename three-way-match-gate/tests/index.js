'use strict';
process.env.GATE_ENABLED='true';
console.log(JSON.stringify({mode:'offline-tests',judge_mode:'not_applicable',GATE_ENABLED:true,sourceDigest:require('../scripts/source-digest').sourceDigest(),configDigest:require('../scripts/source-digest').configDigest()}));
require('./contract.test');
require('./boundaries.test');
require('./variants.test');
require('./workflow.test');
require('./integrity.test');
