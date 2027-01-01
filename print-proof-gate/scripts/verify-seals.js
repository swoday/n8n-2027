'use strict';
const fs=require('node:fs'),path=require('node:path'),D=require('./source-digest');
const pinned={'answer-key/cases.json':'20d10feca81e7062412840ef9e53a519d70931dcebd9de0e0c87e020318b29d4','answer-key/labels.json':'b19c8d47937517cd4bf3f434e7a507d37de9174cbc695f50c1f3153abaa8fed0','answer-key/schema.json':'ed0c44fd43181f246ebdef11ee6888d8bd36d7bd0ba7ff0f5c2908cc182fcc3a'};
function checkFiles(files,base=D.root){const bad=[];for(const [file,digest]of files){if(typeof file!=='string'||file.includes('..')||!(/^(answer-key|config|fixtures)\/[A-Za-z0-9._-]+\.json$/.test(file)||/^(?:SCHEMA(?:\.(?:runtime|output|labels|cases))?\.json|LABEL-CONTRACT\.md)$/.test(file))||typeof digest!=='string'||!/^[a-f0-9]{64}$/.test(digest))throw Error('boundary');if(D.hash(fs.readFileSync(path.join(base,file)))!==digest)bad.push(file);}return bad;}
function verify(gateEnabled,base=D.root){if(typeof gateEnabled!=='boolean')throw Error('switch');process.env.GATE_ENABLED=String(gateEnabled);const manifest=D.readJSON(path.join(base,'answer-key/seal.json')),files=new Map(Object.entries(pinned)),bad=[];
 function walk(v,key,d=0){if(d>32)throw Error('depth');if(typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)&&typeof key==='string'&&/\.(json|md)$/.test(key))files.set(key,v);else if(v&&typeof v==='object'){const f=Object.prototype.hasOwnProperty.call(v,'path')?v.path:Object.prototype.hasOwnProperty.call(v,'file')?v.file:null;if(f&&Object.prototype.hasOwnProperty.call(v,'sha256'))files.set(f,v.sha256);for(const [k,x]of Object.entries(v))walk(x,k,d+1);}}
 walk(manifest);if(files.size<=3||typeof manifest.sealedAt!=='string'||!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(manifest.sealedAt)||!Number.isFinite(Date.parse(manifest.sealedAt)))throw Error('manifest');
 bad.push(...checkFiles(files,base));
 for(const [file,digest]of Object.entries(pinned))if(D.hash(fs.readFileSync(path.join(base,file)))!==digest&&!bad.includes(file))bad.push(file);
 return {...D.metadata('seal-verification',gateEnabled),verified:files.size,mismatching_refs:bad,passed:bad.length===0};
}
if(require.main===module)try{const argv=process.argv.slice(2),a=D.flags(argv.length?argv:['--gate-enabled','true']);console.log('GATE_ENABLED='+a.gateEnabled);const result=verify(a.gateEnabled);D.save(path.join(D.root,'evidence/seal-verification.json'),result);console.log(JSON.stringify(result));if(!result.passed)process.exitCode=1;}catch{D.failed('invalid sealed files or explicit switch');}
module.exports={verify,pinned,checkFiles};
