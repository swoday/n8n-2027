'use strict';
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {hash}=require('./audit');
const pendingFiles=new Map();
class Store {
 constructor(seed,{file,beforeCommit,afterCommit}={}) {
  this.pendingStops=new Set();
  if(file){
   const key=path.resolve(file);
   if(!pendingFiles.has(key))pendingFiles.set(key,this.pendingStops);
   this.pendingStops=pendingFiles.get(key);
  }
  this.file=file;this.beforeCommit=beforeCommit;this.afterCommit=afterCommit;this.tail=Promise.resolve();this.tokens=new Map();
  const initial={holds:[],suppressions:[],outbox:[],releases:[],receipts:{},audit:[],intakeBlocks:[],...structuredClone(seed)};
  if(file){fs.mkdirSync(path.dirname(file),{recursive:true});try{const fd=fs.openSync(file,'wx',0o600);try{fs.writeFileSync(fd,JSON.stringify(initial));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}catch(e){if(e.code!=='EEXIST')throw e;}}else this.state=initial;
 }
 read(){const s=this.file?JSON.parse(fs.readFileSync(this.file,'utf8')):structuredClone(this.state);if(!s||!['holds','suppressions','outbox','releases','audit','intakeBlocks','bookings','contacts','slots'].every(k=>Array.isArray(s[k]))||!s.receipts||!s.controls)throw Error('STORE_UNCERTAIN');return s;}
 async transaction(fn,{guard,suppressionOnly=false}={}) {
  const previous=this.tail;let release;this.tail=new Promise(r=>{release=r;});await previous;
  let lock,fd,tmp;const owner=this.file?JSON.stringify({pid:process.pid,nonce:randomUUID()}):null;
  try {
   if(this.file){lock=this.file+'.lock';for(let n=0;;n++){try{fd=fs.openSync(lock,'wx',0o600);fs.writeFileSync(fd,owner);fs.fsyncSync(fd);break;}catch(e){if(e.code!=='EEXIST'||n>=(suppressionOnly?400:40))throw Error('LOCK_UNCERTAIN');
    let recovery=false;
    try{fs.mkdirSync(lock+'.recovery');recovery=true;const contents=fs.readFileSync(lock,'utf8'),prior=JSON.parse(contents);if(!Number.isSafeInteger(prior.pid)||prior.pid<1||typeof prior.nonce!=='string')throw Error('LOCK_UNCERTAIN');try{process.kill(prior.pid,0);}catch(error){if(error.code==='ESRCH'&&fs.readFileSync(lock,'utf8')===contents)fs.unlinkSync(lock);}}
    catch{}finally{if(recovery)fs.rmdirSync(lock+'.recovery');}
    await new Promise(r=>setTimeout(r,5));}}}
   const state=this.read(),result=await fn(state);if(this.beforeCommit)await this.beforeCommit(state,result);if(guard)guard(state,result);
   if(this.file){tmp=this.file+'.'+randomUUID()+'.tmp';const f=fs.openSync(tmp,'wx',0o600);try{fs.writeFileSync(f,JSON.stringify(state));fs.fsyncSync(f);}finally{fs.closeSync(f);}fs.renameSync(tmp,this.file);tmp=null;const d=fs.openSync(path.dirname(this.file),'r');try{fs.fsyncSync(d);}finally{fs.closeSync(d);}}else this.state=structuredClone(state);
   if(this.afterCommit)await this.afterCommit(result);return result;
  }finally{if(tmp)try{fs.unlinkSync(tmp);}catch{}if(fd!==undefined){fs.closeSync(fd);try{if(fs.readFileSync(lock,'utf8')===owner)fs.unlinkSync(lock);}catch{}}release();}
 }
 peekToken(ref){return this.tokens.get(ref)||null;}
 once(key,payloadHash,fn){return this.transaction(s=>once(s,key,payloadHash,()=>fn(s)));}
}
function once(state,key,payloadHash,fn) {
 const old=state.receipts[key];if(old)return old.payloadHash===payloadHash?{replay:true,receipt:structuredClone(old.receipt)}:{conflict:true};
 const receipt=fn();state.receipts[key]={payloadHash,receipt:structuredClone(receipt)};return {replay:false,receipt};
}
module.exports={Store,once,hash};
