'use strict';

require('./guards.test.js');
require('./booking.test.js');
require('./routing.test.js');
require('./grading.test.js');
require('./reliability.test.js');
require('./economics.test.js');
require('./pipeline.test.js');
try {
  require('./workflow.test.js');
} catch (err) {
  if (err && err.code !== 'MODULE_NOT_FOUND') {
    throw err;
  }
}
