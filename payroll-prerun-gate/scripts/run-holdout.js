'use strict';
const fs = require('node:fs'), E = require('../lib/engine'), N = require('../lib/normalise'), { parse } = require('../lib/schema'), { sourceDigest, configDigest, flags, enable, write } = require('./source-digest');
function validateRows(rows) {
  if (!Array.isArray(rows)) throw Error('rows required'); const refs = new Set();
  for (const row of rows) {
    // Only row-level labels are forbidden. Nested keys belong to the engine's structural checks.
    if (!N.object(row) || Object.keys(row).sort().join(',') !== 'harness_fault,input,ref' || N.token(row.ref) === null || refs.has(row.ref) || !N.own(row,'input') || !['NONE','ENGINE_THROW','OUTPUT_RAW','AUDIT_FAIL'].includes(row.harness_fault)) throw Error('invalid rows');
    refs.add(row.ref);
  }
  return rows;
}
function execute(rows, { gateEnabled, limit, out, mode = 'holdout' } = {}) {
  if (typeof gateEnabled !== 'boolean') throw Error('explicit switch required'); process.env.PAYROLL_GATE_ENABLED = String(gateEnabled);
  validateRows(rows); if (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 1)) throw Error('invalid limit');
  const sd = sourceDigest(), cd = configDigest(), audit = [];
  const results = rows.slice(0,limit).map(row => {
    let d = E.run(row.input,{ gateEnabled, sourceDigest:sd, configDigest:cd, runRef:row.ref });
    // Trusted harness faults preserve all findings; request fields never control this branch.
    if (row.harness_fault === 'ENGINE_THROW') { try { throw Error('synthetic'); } catch { d = E.failure('ENGINE_ERROR',d); } }
    if (row.harness_fault === 'OUTPUT_RAW') d = E.failure('OUTPUT_INVALID',d);
    d = E.auditDecision(d, receipt => { if (row.harness_fault === 'AUDIT_FAIL') return false; audit.push(receipt); return true; },audit.length ? audit[audit.length-1].hash : undefined);
    d = E.output(d);
    return { ref:row.ref, status:d.status, reasons:d.reasons, sourceDigest:sd };
  });
  const report = { mode, PAYROLL_GATE_ENABLED:gateEnabled, sourceDigest:sd, configDigest:cd, results, audit, auditHead:audit.length ? audit[audit.length-1].hash : '0'.repeat(64) };
  if (out) write(out,report); return report;
}
function args(argv) { const a = flags(argv,['--cases','--out','--gate-enabled','--limit']); if (!a.has('--cases') || !a.has('--out') || a.has('--limit') && !/^[1-9][0-9]*$/.test(a.get('--limit'))) throw Error('missing or invalid runner arguments'); return { cases:a.get('--cases'),out:a.get('--out'),gateEnabled:a.get('--gate-enabled') === 'true',limit:a.has('--limit') ? Number(a.get('--limit')) : undefined }; }
if (require.main === module) { try { const a = args(process.argv.slice(2)); enable(a.gateEnabled); const r = execute(parse(fs.readFileSync(a.cases,'utf8')),a); console.log(JSON.stringify({ mode:r.mode,PAYROLL_GATE_ENABLED:r.PAYROLL_GATE_ENABLED,runs:r.results.length,sourceDigest:r.sourceDigest,configDigest:r.configDigest })); } catch { console.error('Invalid runner input; no predictions released'); process.exitCode = 1; } }
module.exports = { execute, validateRows, args };
