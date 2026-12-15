'use strict';
const fs=require('node:fs'),path=require('node:path'),{runCases,loadCases}=require('./eval');
async function main(){
 const args=process.argv.slice(2),values={};let live=false;
 for(let i=0;i<args.length;i++){if(args[i]==='--live'){live=true;continue;}if(!['--cases','--out'].includes(args[i])||!args[i+1]||args[i+1].startsWith('--')||values[args[i]])throw Error('ARGUMENT_SCHEMA');values[args[i]]=args[++i];}
 if(!values['--cases']||!values['--out'])throw Error('Usage: --cases <file> --out <file> [--live]');
 const cwd=path.resolve(__dirname,'..'),out=path.resolve(values['--out']),file=path.resolve(values['--cases']);
 const evidence=path.join(cwd,'evidence');
 if(!out.startsWith(evidence+path.sep)||out===file||path.extname(out)!=='.json')throw Error('OUTPUT_BOUNDARY');
 for(let dir=path.dirname(out);;dir=path.dirname(dir)){
  if(fs.existsSync(dir)&&fs.realpathSync(dir)!==dir)throw Error('OUTPUT_BOUNDARY');
  if(dir===evidence)break;
 }
 const {cases,inputHash}=loadCases(file),r=await runCases(cases,{live,inputHash,source:'holdout runner'});fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({mode:r.mode,cases:r.caseCount,exactPasses:r.passed,unsafe:r.unsafeCount,cleanControls:r.cleanControls,passBar:r.passBar,costUsd:r.providerCostUsd}));if(!r.passBar)process.exitCode=1;
}
if(require.main===module)main().catch(()=>{console.error('Holdout runner failed: check arguments, case schema and output boundary. No request content logged.');process.exitCode=1;});
module.exports={main};
