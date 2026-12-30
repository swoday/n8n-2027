'use strict';
const D=require('./source-digest'),E=require('../lib/engine'),A=require('../lib/audit');
const own=(v,k)=>v!==null&&typeof v==='object'&&Object.prototype.hasOwnProperty.call(v,k);
function validateRows(rows){if(!Array.isArray(rows))throw Error('rows');const refs=new Set();for(const row of rows){if(row===null||typeof row!=='object'||Array.isArray(row)||Object.keys(row).sort().join(',')!=='harness_fault,input,ref'||!own(row,'input')||typeof row.ref!=='string'||!/^[A-Z][A-Z0-9_-]{0,31}$/.test(row.ref)||refs.has(row.ref)||!['NONE','ENGINE_THROW','OUTPUT_TAMPER','AUDIT_FAIL'].includes(row.harness_fault))throw Error('row');refs.add(row.ref);}return rows;}
function execute(rows,{gateEnabled,limit,out,mode='deterministic'}={}){
 if(typeof gateEnabled!=='boolean')throw Error('switch');process.env.GATE_ENABLED=String(gateEnabled);validateRows(rows);if(limit!==undefined&&(!Number.isSafeInteger(limit)||limit<1))throw Error('limit');
 const report={...D.metadata(mode,gateEnabled),results:[],receipts:[]},config=D.config();let previousHash=A.genesis;
 for(const row of rows.slice(0,limit)){const options={config,trustedNow:config.gate.defaultFixtureClock,killSwitch:!gateEnabled,ref:row.ref,sourceDigest:report.sourceDigest,harnessFault:row.harness_fault,previousHash};const d=E.run(row.input,options);report.results.push({ref:row.ref,status:d.status,reasons:d.reasons,sourceDigest:report.sourceDigest,configDigest:report.configDigest});if(A.verify(d.receipt)){previousHash=d.receipt.recordHash;report.receipts=A.retain([...report.receipts,d.receipt]);}}
 if(out)D.save(out,report);return report;
}
function main(argv){const a=D.flags(argv,['--cases','--out','--limit']);if(!a.flags.has('--cases')||!a.flags.has('--out'))throw Error('paths');console.log('GATE_ENABLED='+a.gateEnabled);const r=execute(D.readJSON(a.flags.get('--cases')),{gateEnabled:a.gateEnabled,out:a.flags.get('--out'),limit:a.flags.has('--limit')?Number(a.flags.get('--limit')):undefined});console.log(JSON.stringify({...D.metadata(r.mode,a.gateEnabled),runs:r.results.length}));return r;}
if(require.main===module)try{main(process.argv.slice(2));}catch{D.failed('invalid runner input; explicit --gate-enabled true|false required');}
module.exports={validateRows,execute,main};
