'use strict';
const fs = require('node:fs'), path = require('node:path'), { parse } = require('./grade'), D = require('./source-digest');
const pinned = { 'answer-key/cases.json':'2586b65e014bb67cedec6141c0918ce26409d36fa8341105c7b9380b539425c8', 'answer-key/labels.json':'f92d9c4ac8d00f9ac29b6d1c1a409a0404c2bd324d0ba5a9a6a6c91633c99883', 'answer-key/schema.json':'b4fea40c36ddb7a3960f354e7ad4e3c65f947935693d4c5c60f79cfe0caa988f', 'answer-key/seal.json':'7e262898a8f396e36d525db4894d6fa20c500eb6c0a5260571bb2027bf561e52' };
function verify(gateEnabled) {
  if (typeof gateEnabled !== 'boolean') throw Error('explicit switch required'); process.env.PAYROLL_GATE_ENABLED = String(gateEnabled);
  const files = new Map(Object.entries(pinned)), bad = [];
  const seal = parse(fs.readFileSync(path.join(D.root,'answer-key/seal.json'),'utf8'));
  function walk(v,key) {
    if (typeof v === 'string' && /^[a-f0-9]{64}$/.test(v) && typeof key === 'string' && /\.(json|md)$/.test(key)) files.set(key,v);
    else if (v !== null && typeof v === 'object') { const f = v.path || v.file; if (typeof f === 'string' && typeof v.sha256 === 'string') files.set(f,v.sha256); for (const [k,x] of Object.entries(v)) walk(x,k); }
  }
  walk(seal); if (files.size <= 4) throw Error('unrecognised seal');
  for (const [file,digest] of files) { if (file.includes('..') || !(/^(?:answer-key|config|fixtures\/dev)\/[A-Za-z0-9._/-]+\.json$/.test(file) || ['SCHEMA.json','LABEL-CONTRACT.md'].includes(file))) throw Error('invalid manifest path'); if (D.hash(fs.readFileSync(path.join(D.root,file))) !== digest) bad.push(file); }
  return { mode:'seal-verification',PAYROLL_GATE_ENABLED:gateEnabled,sourceDigest:D.sourceDigest(),configDigest:D.configDigest(),verified:files.size,mismatching_refs:bad,passed:bad.length === 0 };
}
if (require.main === module) {
  try {
    // The required flagless final verification command is verification-only and explicitly disabled.
    const argv = process.argv.slice(2), a = D.flags(argv.length ? argv : ['--gate-enabled','false'],['--gate-enabled']), enabled = a.get('--gate-enabled') === 'true'; D.enable(enabled);
    const report = verify(enabled); D.write(path.join(D.root,'evidence/seal-verification.json'),report); console.log(JSON.stringify(report)); if (!report.passed) process.exitCode = 1;
  } catch { console.error('Seal verification failed'); process.exitCode = 1; }
}
module.exports = { verify };
