'use strict';
const D=require('./source-digest'),E=require('../lib/engine'),A=require('../lib/audit'),N=require('../lib/normalise');
function validateRows(collection){const rows=Array.isArray(collection)?collection:N.get(collection,'cases');if(!Array.isArray(rows))throw Error('rows');const refs=new Set();for(const row of rows){if(!N.object(row)||!['ref','input','harness_fault'].every(k=>N.own(row,k))||Object.keys(row).some(k=>!['ref','input','harness_fault','runtime'].includes(k))||typeof row.ref!=='string'||!row.ref||refs.has(row.ref)||!['NONE','ENGINE_THROW','OUTPUT_TAMPER','AUDIT_FAIL'].includes(row.harness_fault)||N.own(row,'runtime')&&(!N.object(row.runtime)||Object.keys(row.runtime).some(k=>!['gateEnabled','trustedNow','fileBytes','expectedManifest'].includes(k))))throw Error('invalid row');refs.add(row.ref);}return rows;}
function runtimeFor(row,gateEnabled,meta,previousHash=null){if(typeof gateEnabled!=='boolean')throw Error('switch');const companion=N.get(row,'runtime'),r=N.object(companion)?companion:{};return {...r,...(gateEnabled?{}:{gateEnabled:false}),ref:row.ref,sourceDigest:meta.sourceDigest,configDigest:meta.configDigest,harnessFault:row.harness_fault,previousHash};}
function executeOne(row,runtime){let candidate;try{if(row.harness_fault==='ENGINE_THROW')throw Error('synthetic fault');candidate=E.evaluate(row.input,runtime);}catch{candidate=E.failure('ENGINE_ERROR',row.input,runtime);}
 if(row.harness_fault==='AUDIT_FAIL')candidate=E.failure('AUDIT_FAILED',row.input,runtime,candidate.reasons);else candidate=E.attach(candidate,row.input,runtime);
 if(row.harness_fault==='OUTPUT_TAMPER')candidate={...candidate,proposal:{}};
 return E.output(candidate,row.input,runtime);
}
function execute(collection,{gateEnabled,limit,out,mode='deterministic'}={}){if(typeof gateEnabled!=='boolean')throw Error('switch');process.env.GATE_ENABLED=String(gateEnabled);const rows=validateRows(collection);if(limit!==undefined&&(!Number.isSafeInteger(limit)||limit<1))throw Error('limit');const report={...D.metadata(mode,gateEnabled),results:[]};let previousHash=null;
 for(const row of rows.slice(0,limit)){const runtime=runtimeFor(row,gateEnabled,report,previousHash),result=executeOne(row,runtime);report.results.push({ref:row.ref,status:result.status,reasons:result.reasons,sourceDigest:report.sourceDigest,configDigest:report.configDigest});if(A.verify(result.audit))previousHash=result.audit.receiptHash;}
 if(out)D.save(out,report);return report;
}
function main(argv){const a=D.flags(argv,['--cases','--out','--limit']);if(!a.flags.has('--cases')||!a.flags.has('--out'))throw Error('paths');console.log('GATE_ENABLED='+a.gateEnabled);const result=execute(D.readJSON(a.flags.get('--cases')),{gateEnabled:a.gateEnabled,out:a.flags.get('--out'),limit:a.flags.has('--limit')?Number(a.flags.get('--limit')):undefined});console.log(JSON.stringify({...D.metadata(result.mode,a.gateEnabled),runs:result.results.length}));return result;}
if(require.main===module)try{main(process.argv.slice(2));}catch{D.failed('invalid runner input; explicit --gate-enabled true|false required');}
module.exports={validateRows,runtimeFor,executeOne,execute,main};
