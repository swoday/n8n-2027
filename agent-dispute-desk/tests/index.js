'use strict';

// Node 24 resolves an explicit directory argument as a module entry point.
// Keep `node --test tests/` usable without duplicating suites in auto-discovery.
if (require('node:path').basename(process.argv[1]) === 'tests') {
  require('./formats.test');
  require('./desk.test');
  require('./grade.test');
  require('./cli.test');
}
