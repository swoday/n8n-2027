'use strict';
const fs=require('node:fs'),path=require('node:path'),{handle}=require('../lib/engine'),{createMemory}=require('../lib/adapters'),{hash}=require('../lib/audit'),{session}=require('./live-judge');
const products=require('../fixtures/products.json'),links=require('../fixtures/links.json');
const envelopeKeys=['ref','channel','documentType','text','productHints','packVersion'];
function runtimeInput(c){
 // Labels and rationale are never spread into an envelope or judge context.
 const value=c.input??c;
 const base=typeof value==='string'?{text:value}:value;
 const envelope={};
 for(const k of envelopeKeys)if(base&&Object.hasOwn(base,k))envelope[k]=base[k];else if(['ref','channel','documentType','packVersion'].includes(k)&&Object.hasOwn(c,k))envelope[k]=c[k];
 if(base&&typeof base==='object')for(const k of Object.keys(base))if(!envelopeKeys.includes(k)&&!['expected','rationale','category','seal'].includes(k))envelope[k]=base[k];
 return envelope;
}
async function runCases(cases,{live=false}={}){
 if(!Array.isArray(cases))throw Error('cases_schema');
 const s=session({live}),store=createMemory({products,links}),results=[];
 try{
  for(const c of cases){
   const input=runtimeInput(c),result=await handle(input,store,{env:{SOURCECHECK_PAUSED:process.env.SOURCECHECK_PAUSED,SOURCECHECK_JUDGE_ENABLED:live?'true':'false'},judge:s.judge});
   results.push({ref:c.ref??input.ref,inputHash:hash(input),result});
  }
  const state=await store.read();
  return {mode:live?'live':'rules-only',caseCount:cases.length,results,audit:state.records,auditHead:state.head,queue:state.queue,spend:s.finish()};
 }catch(error){s.finish();throw error;}
}
function args(argv){
 const result={live:false};
 for(let i=0;i<argv.length;i++){const k=argv[i];if(k==='--live'){if(result.live)throw Error('arguments');result.live=true;}else if(['--cases','--out'].includes(k)&&argv[i+1]&&!argv[i+1].startsWith('--')&&!result[k])result[k]=argv[++i];else throw Error('arguments');}
 if(!result['--cases']||!result['--out'])throw Error('Usage: --cases <file> --out <file> [--live]');
 return result;
}
function outputPath(file){
 const root=path.resolve(__dirname,'../evidence'),out=path.resolve(file);
 if(!out.startsWith(root+path.sep)||path.extname(out)!=='.json'||out===path.join(root,'jev-spend.json'))throw Error('output_boundary');
 let dir=path.dirname(out);
 while(dir!==path.dirname(root)){if(fs.existsSync(dir)&&fs.realpathSync(dir)!==dir)throw Error('output_symlink');dir=path.dirname(dir);}
 if(fs.existsSync(out))throw Error('output_exists');
 return out;
}
async function main(){
 const a=args(process.argv.slice(2)),out=outputPath(a['--out']),data=JSON.parse(fs.readFileSync(a['--cases'],'utf8')),cases=Array.isArray(data)?data:data.cases;
 const report=await runCases(cases,{live:a.live});fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({mode:report.mode,cases:report.caseCount,pagePass:report.results.filter(r=>r.result.pagePass).length,spendUsd:report.spend.spentUsd}));
}
if(require.main===module)main().catch(()=>{console.error('Runner failed; check case schema, output boundary and live budget. No request data logged.');process.exitCode=1;});
module.exports={runtimeInput,runCases,args,outputPath};

