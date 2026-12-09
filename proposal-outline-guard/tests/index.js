'use strict';

require('./validator.test.js');
require('./e2e.test.js');
require('./reliability.test.js');
require('./security.test.js');
if (require('node:fs').existsSync(require('node:path').join(__dirname, 'workflow.test.js'))) {
  require('./workflow.test.js');
}

require('./round1.test.js');
require('./round3.test.js');

require('./round4.test.js');

require('./round5.test.js');

require('./round6b.test.js');
