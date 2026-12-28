'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function sourceDigest(overrides={}){const files=['SCHEMA.json','LABEL-CONTRACT.md','workflow.json','workflow.sdk.ts'];for(const dir of ['lib','scripts','config'])for(const name of fs.readdirSync(path.join(root,dir)).sort())if(/\.(js|json)$/.test(name))files.push(dir+'/'+name);return hash(JSON.stringify(files.sort().map(f=>[f,hash((Object.prototype.hasOwnProperty.call(overrides,f)?overrides[f]:fs.readFileSync(path.join(root,f),'utf8')).replace(/TWM_SOURCE_DIGEST:[a-f0-9]{64}/g,'TWM_SOURCE_DIGEST:'+'0'.repeat(64)))])));}
function configDigest(){return require('../lib/engine').digest(require('../config/desk.json'));}
function switchArg(argv,{defaultEnabled}={}){if(argv.length===0&&typeof defaultEnabled==='boolean')argv=['--gate-enabled',String(defaultEnabled)];if(argv.length!==2||argv[0]!=='--gate-enabled'||!['true','false'].includes(argv[1]))throw Error('Explicit gate switch required');const gateEnabled=argv[1]==='true';process.env.GATE_ENABLED=String(gateEnabled);console.log('GATE_ENABLED='+gateEnabled);return gateEnabled;}
if(require.main===module){try{const enabled=switchArg(process.argv.slice(2));console.log(JSON.stringify({mode:'source-digest',GATE_ENABLED:enabled,sourceDigest:sourceDigest(),configDigest:configDigest()}));}catch{console.error('GATE_ENABLED=false; invalid arguments');process.exitCode=1;}}
module.exports={sourceDigest,configDigest,root,hash,switchArg};
