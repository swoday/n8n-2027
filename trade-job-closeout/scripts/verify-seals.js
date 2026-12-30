'use strict';
const fs=require('node:fs'),path=require('node:path'),D=require('./source-digest');
const pinned={'answer-key/cases.json':'f9ba44bb814480437f1c43eccc8df7cad479c1e7706c0df2b7e7960467839d97','answer-key/labels.json':'2a86452714e786d4d33bbda572a4971eb6b1dd8e32c7a12e5d8b21bf3f484b4b','answer-key/schema.json':'10b62d81f52803b9bd6152bebbc8a9e791daab204d4c6801d4ec34bc9eb0285f'};
function verify(gateEnabled){if(typeof gateEnabled!=='boolean')throw Error('switch');process.env.GATE_ENABLED=String(gateEnabled);const files=new Map(Object.entries(pinned)),manifest=D.readJSON(path.join(D.root,'answer-key/seal.json')),bad=[];
 function walk(v,key,depth=0){if(depth>32)throw Error('depth');if(typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)&&typeof key==='string'&&/\.(json|md)$/.test(key))files.set(key,v);else if(v&&typeof v==='object'){const file=Object.prototype.hasOwnProperty.call(v,'path')?v.path:Object.prototype.hasOwnProperty.call(v,'file')?v.file:null;if(file&&Object.prototype.hasOwnProperty.call(v,'sha256'))files.set(file,v.sha256);for(const [k,x]of Object.entries(v))walk(x,k,depth+1);}}
 walk(manifest);if(files.size<=3||typeof manifest.sealedAt!=='string'||!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(manifest.sealedAt)||!Number.isFinite(Date.parse(manifest.sealedAt)))throw Error('manifest');
 for(const [file,digest]of files){if(typeof file!=='string'||file.includes('..')||!(/^(answer-key|config|fixtures)\/[A-Za-z0-9._-]+\.json$/.test(file)||/^(?:SCHEMA(?:\.(?:output|labels|cases))?\.json|LABEL-CONTRACT\.md)$/.test(file)))throw Error('boundary');if(D.hash(fs.readFileSync(path.join(D.root,file)))!==digest)bad.push(file);}
 for(const [file,digest]of Object.entries(pinned))if(D.hash(fs.readFileSync(path.join(D.root,file)))!==digest&&!bad.includes(file))bad.push(file);
 return {...D.metadata('seal-verification',gateEnabled),verified:files.size,mismatching_refs:bad,passed:bad.length===0};
}
if(require.main===module)try{const a=D.flags(process.argv.slice(2));console.log('GATE_ENABLED='+a.gateEnabled);const r=verify(a.gateEnabled);D.save(path.join(D.root,'evidence/seal-verification.json'),r);console.log(JSON.stringify(r));if(!r.passed)process.exitCode=1;}catch{D.failed('seal verification requires explicit --gate-enabled true|false and valid sealed files');}
module.exports={verify};
