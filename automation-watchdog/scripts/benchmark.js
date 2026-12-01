'use strict';
// Re-run the same per-cycle measurement rather than divide a mixed case total.
require('./eval').main().catch(e=>{console.error(e);process.exitCode=1;});
