'use strict';
const {sha256}=require('./sha256');
function canonical(v){if(v===undefined)return 'null';if(v===null||typeof v!=='object')return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';}
const hash=v=>sha256(canonical(v)),genesis='0'.repeat(64);
function append(event,previousHash=genesis){const body={event,previousHash};return {...body,hash:hash(body)};}
function verify(rows,head){let previous=genesis;for(const row of rows){if(row.previousHash!==previous||row.hash!==hash({event:row.event,previousHash:row.previousHash}))return false;previous=row.hash;}return head===undefined||head===previous;}
// Integrity, not truth. Full rewrite/truncation detection requires a head kept elsewhere.
function sourceDigest(){const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..'),files=[];for(const dir of ['lib','config','fixtures/dev','scripts','tests'])for(const name of fs.readdirSync(path.join(root,dir)).sort()){if(/\.(js|json)$/.test(name)&&name!=='labels.json')files.push(dir+'/'+name);}for(const name of ['SCHEMA.json','LABEL-CONTRACT.md'])if(fs.existsSync(path.join(root,name)))files.push(name);return hash(files.sort().map(file=>[file,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')]));}
module.exports={canonical,hash,genesis,append,verify,sourceDigest};
