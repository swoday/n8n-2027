'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),D=require('../scripts/source-digest');
const workflowFiles=['workflow.json','workflow.sdk.ts','scripts/build-workflow.js'];
const contents=Object.fromEntries([
 'SCHEMA.json','SCHEMA.output.json','SCHEMA.labels.json','SCHEMA.cases.json','LABEL-CONTRACT.md',
 ...workflowFiles,'lib/checks.js','scripts/source-digest.js',
 ...['gate','requirements','reasons','free-text'].map(n=>'config/'+n+'.json')
].map(file=>[file,file.startsWith('config/')?'{}':file+'\nCLOSEOUT_SOURCE_DIGEST:'+'a'.repeat(64)]));
function virtualDigest(missing=[],errorCode='ENOENT'){
 const read=file=>{const name=path.relative(D.root,file);if(missing.includes(name)||!Object.hasOwn(contents,name))throw Object.assign(Error(name),{code:errorCode});return contents[name];};
 const virtualFS={readFileSync:read,statSync:file=>{read(file);return {};},readdirSync:dir=>Object.keys(contents).filter(file=>path.dirname(file)===path.relative(D.root,dir)&&!(missing.includes(file)&&file==='scripts/build-workflow.js')).map(file=>path.basename(file))};
 const module={exports:{}};
 vm.runInNewContext('(function(require,module,__dirname){'+fs.readFileSync(path.join(D.root,'scripts/source-digest.js'),'utf8')+'\n})',{},{timeout:1000})(name=>name==='node:fs'?virtualFS:require(name),module,path.join(D.root,'scripts'));
 return module.exports;
}
function expectedDigest(missing=[]){return D.hash(D.canonical(Object.keys(contents).sort().map(file=>[file,D.hash((missing.includes(file)?'WITHHELD:'+file:contents[file]).replace(/CLOSEOUT_SOURCE_DIGEST:[a-f0-9]{64}/g,'CLOSEOUT_SOURCE_DIGEST:'+'0'.repeat(64)))])));}
test('present workflow files retain the original digest algorithm',()=>{const digest=virtualDigest();a.equal(digest.workflowWithheld(),false);a.equal(digest.sourceDigest(),expectedDigest());});
for(let mask=1;mask<8;mask++){
 const missing=workflowFiles.filter((_,i)=>mask&(1<<i));
 test('absent workflow entries have explicit markers '+missing.join(', '),()=>{const digest=virtualDigest(missing);a.equal(digest.workflowWithheld(),true);a.equal(digest.sourceDigest(),expectedDigest(missing));a.equal(digest.metadata('offline-tests',true).sourceDigest,expectedDigest(missing));});
}
test('source overrides still take precedence for withheld workflow files',()=>{const digest=virtualDigest(workflowFiles);a.equal(digest.sourceDigest(Object.fromEntries(workflowFiles.map(file=>[file,contents[file]]))),expectedDigest());});
for(const file of ['SCHEMA.json','lib/checks.js','scripts/source-digest.js','config/gate.json'])test('absent non-workflow source still throws '+file,()=>{a.throws(()=>virtualDigest([file]).sourceDigest(),{code:'ENOENT'});});
for(const code of ['EACCES','ENOTDIR'])test('workflow errors other than absence still throw '+code,()=>{const digest=virtualDigest(['workflow.json'],code);a.throws(()=>digest.sourceDigest(),{code});a.throws(()=>digest.workflowWithheld(),{code});});
test('source changes still alter a digest with withheld workflow files',()=>{const digest=virtualDigest(workflowFiles);a.notEqual(digest.sourceDigest({'lib/checks.js':contents['lib/checks.js']+'\n// changed\n'}),digest.sourceDigest());a.equal(digest.sourceDigest({'lib/checks.js':contents['lib/checks.js'].replace(/a{64}/,'b'.repeat(64))}),digest.sourceDigest());});
