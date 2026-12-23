'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function sourceDigest(overrides={}){const files=['SCHEMA.json','LABEL-CONTRACT.md','workflow.json','workflow.sdk.ts'];for(const dir of ['lib','scripts','config'])for(const name of fs.readdirSync(path.join(root,dir)).sort())if(/\.(js|json)$/.test(name))files.push(dir+'/'+name);return hash(JSON.stringify(files.sort().map(f=>[f,hash((Object.prototype.hasOwnProperty.call(overrides,f)?overrides[f]:fs.readFileSync(path.join(root,f),'utf8')).replace(/VBC_SOURCE_DIGEST:[a-f0-9]{64}/g,'VBC_SOURCE_DIGEST:'+'0'.repeat(64)))])));}
function configDigest(){return require('../lib/config-digest').configDigest(require('../lib/checks').defaults);}
if(require.main===module){process.env.GATE_ENABLED='true';console.log(JSON.stringify({GATE_ENABLED:true,sourceDigest:sourceDigest(),configDigest:configDigest()}));}
module.exports={sourceDigest,configDigest,root,hash};
