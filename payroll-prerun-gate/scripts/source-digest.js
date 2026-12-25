'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.resolve(__dirname, '..'), hash = text => crypto.createHash('sha256').update(text).digest('hex');
function sourceDigest(overrides = {}) {
  const files = ['SCHEMA.json','LABEL-CONTRACT.md','workflow.json','workflow.sdk.ts'];
  for (const dir of ['lib','scripts','config']) for (const file of fs.readdirSync(path.join(root,dir)).sort()) if (/\.(js|json)$/.test(file)) files.push(dir + '/' + file);
  return hash(JSON.stringify(files.sort().map(file => [file,hash((Object.prototype.hasOwnProperty.call(overrides,file) ? overrides[file] : fs.readFileSync(path.join(root,file),'utf8')).replace(/PPG_SOURCE_DIGEST:[a-f0-9]{64}/g,'PPG_SOURCE_DIGEST:' + '0'.repeat(64)))])));
}
const configDigest = () => require('../lib/checks').configDigest();
function flags(argv, allowed, switches = []) {
  const map = new Map();
  for (let i = 0; i < argv.length; i++) { const key = argv[i]; if (!allowed.includes(key) || map.has(key)) throw Error('invalid arguments'); if (switches.includes(key)) map.set(key,true); else { if (argv[i+1] === undefined || argv[i+1].startsWith('--')) throw Error('missing value'); map.set(key,argv[++i]); } }
  if (!['true','false'].includes(map.get('--gate-enabled'))) throw Error('explicit gate flag required');
  return map;
}
function enable(value) { if (typeof value !== 'boolean') throw Error('explicit switch required'); process.env.PAYROLL_GATE_ENABLED = String(value); console.log('PAYROLL_GATE_ENABLED=' + String(value)); }
function write(file, value) { fs.mkdirSync(path.dirname(file),{recursive:true}); fs.writeFileSync(file,JSON.stringify(value,null,2) + '\n'); }
if (require.main === module) { try { const args = flags(process.argv.slice(2),['--gate-enabled']); const gateEnabled = args.get('--gate-enabled') === 'true'; enable(gateEnabled); console.log(JSON.stringify({ mode:'source-digest',PAYROLL_GATE_ENABLED:gateEnabled,sourceDigest:sourceDigest(),configDigest:configDigest() })); } catch { console.error('Invalid source-digest arguments'); process.exitCode = 1; } }
module.exports = { root, hash, sourceDigest, configDigest, flags, enable, write };
