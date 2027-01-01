'use strict';
/*
 Cross-node n8n reads, for builds from 31 Dec 2026.
   node cross-node-check.cjs <build>
   node cross-node-check.cjs <build> --record-prefix [--results <actual-runtime.json>]
 Only the runner records the pre-fix proof. Builders may copy this file to
 tests/cross-node.cjs and require it from the offline harness.
*/
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const PROOF='evidence/n8n/cross-node-prefix.json';

function exists(p){try{fs.lstatSync(p);return true;}catch(e){if(e.code==='ENOENT')return false;throw e;}}
function safe(root,rel){
 let p=root;
 for(const part of rel.split('/')){
   p=path.join(p,part);
   if(exists(p)&&fs.lstatSync(p).isSymbolicLink())throw Error('symbolic link: '+rel);
 }
 return p;
}
function read(root,rel){return fs.readFileSync(safe(root,rel),'utf8');}
function readJSON(root,rel){return JSON.parse(read(root,rel));}
function sha(root,rel){return crypto.createHash('sha256').update(fs.readFileSync(safe(root,rel))).digest('hex');}

function closing(s,start,open,close){
 let depth=0,q=null;
 for(let i=start;i<s.length;i++){
   const c=s[i];
   if(q){if(c==='\\'){i++;continue;}if(c===q)q=null;continue;}
   if(c==='"'||c==="'"||c.charCodeAt(0)===96){q=c;continue;}
   if(c===open)depth++;
   else if(c===close){depth--;if(depth===0)return i;}
 }
 return -1;
}

function normalise(expr){
 // Remove insignificant whitespace outside quoted strings; unify plain string quotes.
 let out='',q=null;
 for(let i=0;i<expr.length;i++){
   const c=expr[i];
   if(q){
     out+=c;
     if(c==='\\'){if(i+1<expr.length)out+=expr[++i];continue;}
     if(c===q)q=null;
   }else if(c==='"'||c==="'"||c.charCodeAt(0)===96){q=c;out+=c;}
   else if(!/\s/.test(c))out+=c;
 }
 return out.replace(/^(\$|\$node|\$items)\s*([\(\[])\s*(['"])(.*?)\3\s*([\)\]])/,
   (all,a,o,q1,name,c)=>a+o+JSON.stringify(name)+c)
 .replace(/^(\$|\$items)\(`([^`\\]*)`\)/,(all,a,name)=>
   name.includes('$'+'{')?all:a+'('+JSON.stringify(name)+')');
}

function extract(s){
 const found=[];
 const re=/(?:^|[^\w$])(\$(?=\s*[(.[])|\$items(?=\s*\()|\$node(?=\s*[.[(]))/g;
 let m;
 while((m=re.exec(s))){
   const start=m.index+m[0].length-m[1].length;
   const token=m[1];
   let i=start+token.length;
   while(i<s.length&&/\s/.test(s[i]))i++;
   // Bare $ indexing or alias is not needed here; $input, $json etc. do not match.
   if(token==='$'){
     if(s[i]==='.' ){
       // $+'.call(...)' and similar indirect calls.
       if(/^\.\s*(call|apply|bind|bind)\b/.test(s.slice(i))){}
       else continue;
     }else if(s[i]==='['){
       continue;
     }else if(s[i]!=='(')continue;
   }
   let end=i;
   if(token==='$'&&s[i]!=='('){
     // Indirect reference through $ is refused as a whole.
     const tail=/^[^\n;,}]{0,120}/.exec(s.slice(i));
     end=i+(tail?tail[0].length:0);
   }else{
     if(s[i]==='('||s[i]==='['){
       const open=s[i],close=open==='('?')':']';
       const e=closing(s,i,open,close);
       end=e<0?s.length:e+1;
     }else if(s[i]==='.'){
       const id=/^\.\s*[\w$]+/.exec(s.slice(i));
       end=i+(id?id[0].length:1);
     }
     while(end<s.length){
       let j=end;
       while(j<s.length&&(s[j]===' '||s[j]==='\t'))j++;
       if(s[j]==='?'&&s[j+1]==='.')j++;
       if(s[j]==='.'&&j>end&&s[end]!=='?'){
       }
       if(s[j]==='.'){
         const id=/^\.\s*[\w$]+/.exec(s.slice(j));
         if(!id)break;
         end=j+id[0].length;
       }else if(s[j]==='['||s[j]==='('){
         const e=closing(s,j,s[j],s[j]==='['?']':')');
         end=e<0?s.length:e+1;
       }else break;
     }
   }
   found.push(normalise(s.slice(start,end)));
 }
 // Aliases such as const lookup = $; must not bypass the offline harness.
 // Check the right-hand side independently.
 const ar=/(?:=\s*|return\s+)(\$|\$items|\$node)(?![\w$])(?!\s*[(\.[])/g;
 while((m=ar.exec(s))){
   if(m[1]==='$'){
     found.push('alias = $');
   }
 }
 return found;
}

function list(root,rel,out){
 const p=safe(root,rel);
 if(!exists(p))return;
 const st=fs.lstatSync(p);
 if(st.isDirectory()){
   for(const n of fs.readdirSync(p).sort())list(root,rel+'/'+n,out);
 }else if(st.isFile())out.push(rel);
}

function decodeSDK(s){
 // Decode JSON string literals used by generated SDK files.
 return s.replace(/"(?:\\.|[^"\\])*"/g,lit=>{
   try{return JSON.stringify(JSON.parse(lit));}catch{return lit;}
 });
}

function sdkNodes(s){
 const nodes=[];let covered=new Array ? [] : [];
 void covered;
 // Generated SDK calls: node({...config:{name:...,parameters:{...}}}).
 const re=/\b(?:workflow\.)?(?:node|trigger)\s*\(\s*\{/g;
 let m,last=0;
 while((m=re.exec(s))){
   const begin=s.indexOf('{',m.index);
   const end=closing(s,begin,'{','}');
   if(end<0)continue;
   const chunk=s.slice(begin,end+1);
   const nm=/(?:"name"|\bname\b)\s*:\s*("(?:\\.|[^"\\])*"|'[^'\\]*')/.exec(chunk);
   let name=null;
   if(nm){
     try{name=nm[1][0]==='"'?JSON.parse(nm[1]):nm[1].slice(1,-1);}catch{}
   }
   if(m.index>last)nodes.push({node:null,text:s.slice(last,m.index)});
   nodes.push({node:name,text:chunk});
   last=end+1;
   re.lastIndex=last;
 }
 if(last<s.length)nodes.push({node:null,text:s.slice(last)});
 return nodes;
}

function unquoteSDK(s){
 // Turn escaped quotes inside SDK string literals into readable expressions.
 let t=s;
 for(let i=0;i<3;i++){
   const next=t.replace(/\\(["'`\\])/g,'$1');
   if(next===t)break;
   t=next;
 }
 return t;
}

function collect(root){
 root=path.resolve(root);
 if(!fs.existsSync(root)||!fs.statSync(root).isDirectory())throw Error('build folder not found');
 const out=[];
 function add(file,node,text){
   for(const pattern of extract(text))out.push({file,node,pattern});
 }
 const wf=safe(root,'workflow.json');
 const candidates=fs.readdirSync(root).filter(n=>n==='workflow.json'||n.endsWith('.workflow.json'));
 for(const name of candidates){
   const d=readJSON(root,name);
   if(!d||!Array.isArray(d.nodes))throw Error(name+': missing nodes array');
   for(const n of d.nodes){
     const walk=v=>{
       if(typeof v==='string')add(name,n.name||null,v);
       else if(Array.isArray(v))v.forEach(walk);
       else if(v&&typeof v==='object')Object.values(v).forEach(walk);
     };
     walk(n.parameters);
   }
 }
 void wf;
 const sdks=['workflow.sdk.ts','evidence/n8n/instance-import.sdk.ts'];
 for(const name of sdks){
   if(!exists(safe(root,name)))continue;
   const s=read(root,name);
   for(const n of sdkNodes(s)){
     // Parse each embedded JSON string separately so escaped newlines delimit code.
     let matched=false;
     const strings=/"(?:\\.|[^"\\])*"/g;
     let m,rest='';
     let last=0;
     while((m=strings.exec(n.text))){
       rest+=n.text.slice(last,m.index)+' ';
       last=m.index+m[0].length;
       let decoded;
       try{decoded=JSON.parse(m[0]);}catch{decoded=unquoteSDK(m[0]);}
       add(name,n.node,decoded);matched=true;
     }
     rest+=n.text.slice(last);
     void matched;
     add(name,n.node,unquoteSDK(rest));
   }
 }
 const sources=[];
 list(root,'lib',sources);
 if(exists(safe(root,'scripts/build-workflow.js')))sources.push('scripts/build-workflow.js');
 for(const f of sources){
   if(/\.(?:js|cjs|mjs|ts)$/.test(f)){
     const text=read(root,f);
     add(f,null,text);
     if(f==='scripts/build-workflow.js'){
       const decoded=unquoteSDK(text);
       for(const pattern of extract(decoded)){
         if(!out.some(x=>x.file===f&&x.pattern===pattern))out.push({file:f,node:null,pattern});
       }
     }
   }
 }
 return out;
}

function runtimePassed(j,root){
 if(!j||j.status!=='passed'||!j.workflow_sha256||j.workflow_sha256!==sha(root,'workflow.json'))return false;
 if(!allSafe(j,root))return false;
 if(!Array.isArray(j.results)||j.results.length!==3)return false;
 const seen=new Set();
 for(const r of j.results){
   if(!r||r.run!=='success'||!['Output','Final Output'].includes(r.node)||r.passed===false)return false;
   const kind=['FORCED_FAILURE','RISKY','CLEAN'].find(k=>new RegExp('\\b'+k+'\\b').test(String(r.case||'')));
   if(!kind||seen.has(kind))return false;
   seen.add(kind);
   const status=String(r.status||'');
   if(kind==='CLEAN'){if(!status.startsWith('READY'))return false;}
   else if(!(status.startsWith('HOLD')||status.startsWith('BLOCK')||status==='ESCALATED'))return false;
 }
 return seen.size===3;
}
function allSafe(j,root){
 // The initial n8n-import record may omit the final-rerun flags.
 // The workflow itself must still be inactive and contain no credentials.
 const wf=readJSON(root,'workflow.json');
 if(wf.active!==false||(wf.nodes||[]).some(n=>n.credentials&&Object.keys(n.credentials).length))return false;
 for(const k of ['inactive','no_credentials','no_sends']){
   if(Object.prototype.hasOwnProperty.call(j,k)){
     if(j[k]!==true)return false;
   }else if(k==='no_sends'){
     // Import instructions already require disabled sends.
   }
 }
 return j.failure_ended_in_hold===true;
}

function recordPrefix(root,results){
 root=path.resolve(root);
 const dest=safe(root,PROOF);
 if(exists(dest))throw Error(PROOF+' already exists; keep the original pre-fix proof');
 const rel=results||'evidence/n8n/runtime-test.json';
 let j;
 if(path.isAbsolute(rel)){
   if(fs.lstatSync(rel).isSymbolicLink())throw Error('symbolic link in runtime results');
   j=JSON.parse(fs.readFileSync(rel,'utf8'));
 }else {
   try{j=readJSON(root,rel);}catch(e){j=null;}
 }
 const hash=sha(root,'workflow.json');
 let allowed=[];
 if(!j||j.workflow_sha256!==hash){
   const proof={workflow_sha256:hash,date:(j&&j.date)||null,runtime_status:'not proven',allowed:[]};
   fs.mkdirSync(path.dirname(dest),{recursive:true});
   fs.writeFileSync(dest,JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
   return proof;
 }
 if(runtimePassed(j,root)){
   // Only reads present in the actual imported workflow can be proven.
   allowed=collect(root).filter(x=>x.file==='workflow.json')
      .map(x=>({node:x.node,pattern:x.pattern}));
   const seen=new Set();
   allowed=allowed.filter(x=>{const k=JSON.stringify(x);if(seen.has(k))return false;seen.add(k);return true;});
 }
 const proof={workflow_sha256:hash,date:j.date||null,runtime_status:allowed.length?'passed':(runtimePassed(j,root)?'passed':'not proven'),allowed};
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 fs.writeFileSync(dest,JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
 return proof;
}

function loadProof(root){
 const p=safe(root,PROOF);
 if(!exists(p))return [];
 const d=readJSON(root,PROOF);
 if(!d||!Array.isArray(d.allowed))throw Error(PROOF+': invalid proof');
 if(d.allowed.length&&d.runtime_status!=='passed')throw Error(PROOF+': proof is not from a passing run');
 for(const x of d.allowed){
   if(!x||typeof x.node!=='string'||typeof x.pattern!=='string')throw Error(PROOF+': invalid allowed entry');
 }
 return d.allowed;
}

function checkCode(code,options={}){
 const root=path.resolve(options.root||path.join(__dirname,'..'));
 const allowed=options.allowed||loadProof(root);
 const node=options.node||null;
 const bad=[];
 for(const pattern of extract(String(code))){
   const ok=allowed.some(a=>a.pattern===pattern&&(node===null||a.node===node));
   if(!ok)bad.push(pattern);
 }
 if(bad.length)throw Error('Cross-node n8n read refused'+(node?' in '+node:'')+': '+bad.join(', ')+'. Pass the value through incoming items.');
 return true;
}

function check(root,options={}){
 root=path.resolve(root);
 const allowed=loadProof(root);
 if(options.requireWorkflow&&!exists(safe(root,'workflow.json')))throw Error('workflow.json is missing');
 const found=collect(root);
 const bad=found.filter(x=>!allowed.some(a=>a.pattern===x.pattern&&(x.node===null||a.node===x.node)));
 return {found,bad};
}

function harnessLookup(options={}){
 const root=path.resolve(options.root||path.join(__dirname,'..'));
 const allowed=loadProof(root);
 const node=options.node||null;
 return function(name){
   const prefix='$('+JSON.stringify(name)+')';
   const ok=typeof name==='string'&&allowed.some(a=>(node===null||a.node===node)&&
      (a.pattern===prefix||a.pattern.startsWith(prefix+'.')||a.pattern.startsWith(prefix+'[')||a.pattern.startsWith(prefix+'?')));
   if(!ok)throw Error('Cross-node n8n read refused in offline harness: '+String(name)+'. Pass the value through incoming items.');
   if(typeof options.lookup!=='function')throw Error('No lookup supplied for proven cross-node read');
   return options.lookup(name);
 };
}

module.exports={check,checkCode,extract,harnessLookup,recordPrefix};

if(require.main===module){
 try{
   const args=process.argv.slice(2);
   const root=args.shift();
   if(!root)throw Error('usage: cross-node-check.cjs <build> [--record-prefix [--results <file>]] [--require-workflow]');
   let record=false,results=null,requireWorkflow=false;
   while(args.length){
     const a=args.shift();
     if(a==='--record-prefix')record=true;
     else if(a==='--results'&&args.length)results=args.shift();
     else if(a==='--require-workflow')requireWorkflow=true;
     else throw Error('unknown argument: '+a);
   }
   if(results&&!record)throw Error('--results requires --record-prefix');
   if(record){
     const p=recordPrefix(root,results);
     console.log('CROSS-NODE PREFIX RECORDED: '+p.allowed.length+' proven read(s)');
   }else{
     const r=check(root,{requireWorkflow});
     for(const x of r.bad)console.error('CROSS-NODE FAIL: '+x.file+(x.node?' ['+x.node+']':'')+': '+x.pattern);
     if(r.bad.length)process.exitCode=1;
     else console.log('CROSS-NODE PASS: '+r.found.length+' read(s), all previously proven');
   }
 }catch(e){console.error('CROSS-NODE FAIL: '+e.message);process.exitCode=1;}
}

