'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path'),{parse,inspect,defs}=require('../lib/schema');
const root=path.resolve(__dirname,'..');
const expected={'answer-key/cases.json':'58186cb1f494aad99ddfbcbcbdfe1949095b9ac243e3168f42d5310254d16978','answer-key/labels.json':'ff2038f389adfd6c59346c58f19d1908a38d15d2aa003fe75f4c094c01199402','answer-key/schema.json':'8a2d0fb49a69e5ed65d792d652b4d7f59aaf3205e4570188775ea5b4c17a871d','answer-key/seal.json':'ec1718c5a77053db26bbcc9720f7cc3b8eb7e800f3b6c1aede008df561663af6'};
function verify(){const files=new Map(Object.entries(expected)),errors=[];const seal=parse(fs.readFileSync(path.join(root,'answer-key/seal.json'),'utf8'));
 function walk(v,key){if(typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)&&typeof key==='string'&&/\.json$/.test(key))files.set(key,v);else if(Array.isArray(v))v.forEach(x=>walk(x));else if(v&&typeof v==='object'){if((v.path||v.file)&&v.sha256)files.set(v.path||v.file,v.sha256);for(const [k,x]of Object.entries(v))walk(x,k);}}
 walk(seal);if(files.size<=4)throw Error('seal manifest not recognised');
 for(const [file,hash]of files){if(!/^(answer-key|config|fixtures\/dev)\/[A-Za-z0-9._/-]+\.json$/.test(file)||file.includes('..'))throw Error('invalid sealed path');if(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')!==hash)errors.push(file);}
 for(const folder of ['answer-key','fixtures/dev'])for(const [name,schema]of [['cases',defs.casesFile],['labels',defs.labelsFile]]){const rows=parse(fs.readFileSync(path.join(root,folder,name+'.json'),'utf8'));if(inspect(rows,schema).length)errors.push(folder+'/'+name+'.json');}
 if(errors.length)throw Error('seal or contract mismatch: '+errors.join(','));return {seal:'PASS',verified:files.size};
}
if(require.main===module){try{const result=verify();fs.mkdirSync(path.join(root,'evidence'),{recursive:true});fs.writeFileSync(path.join(root,'evidence/seal-verification.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={verify};
