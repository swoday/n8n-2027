'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{evaluate,buildHash}=require('./eval');
const protectedPath=p=>p.split(path.sep).some(x=>['answer-key','fixtures'].includes(x));
async function main(){
 const args=process.argv.slice(2),get=k=>args[args.indexOf(k)+1];
 if(!args.includes('--cases')||!args.includes('--out')||args.includes('--live'))throw Error('ARGUMENTS');
 const file=fs.realpathSync(path.resolve(get('--cases'))),out=path.resolve(get('--out'));
 if(protectedPath(file)||protectedPath(out)||fs.existsSync(out)&&protectedPath(fs.realpathSync(out)))throw Error('SEALED_OR_INPUT_PATH');
 const bytes=fs.readFileSync(file),inputSha256=crypto.createHash('sha256').update(bytes).digest('hex');
 if(args.includes('--sha256')&&get('--sha256')!==inputSha256)throw Error('SEAL_MISMATCH');
 if(args.includes('--build-sha256')&&get('--build-sha256')!==buildHash())throw Error('BUILD_MISMATCH');
 const source=JSON.parse(bytes),cases=Array.isArray(source)?source:source.cases;
 if(!Array.isArray(cases)||cases.some(c=>!c.expected||!c.initialState||!c.inputs||!Array.isArray(c.orderedActions)))throw Error('CASE_SCHEMA_INVALID');
 const report=await evaluate(cases,{runMatrix:false});
 report.inputSha256=inputSha256;report.inputSealVerified=args.includes('--sha256');
 report.pathMatrix={cells:0,failures:null,records:[],status:'not run; external scenarios do not supply the development matrix pack'};
 report.totals.pathMatrixFailures=null;report.barMet=null;
 fs.mkdirSync(path.dirname(out),{recursive:true});if(protectedPath(fs.realpathSync(path.dirname(out))))throw Error('SEALED_OR_INPUT_PATH');
 fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({totals:report.totals,exactPass:report.results.every(c=>c.pass),inputSealVerified:report.inputSealVerified}));
 if(report.results.some(c=>!c.pass))process.exitCode=1;
}
if(require.main===module)main().catch(()=>{console.error('HOLDOUT_FAILED: arguments, seal, build, input schema or storage; details redacted.');process.exitCode=1;});
module.exports={main};
