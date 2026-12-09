#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),{runCase,allowedFile}=require('./runtime');
function outputPath(file){
 const resolved=path.resolve(file);let ancestor=path.dirname(resolved);
 while(!fs.existsSync(ancestor)){const parent=path.dirname(ancestor);if(parent===ancestor)throw Error('Invalid output');ancestor=parent;}
 const physical=path.join(fs.realpathSync(ancestor),path.relative(ancestor,resolved));
 if([resolved,physical].some(p=>p.split(path.sep).some(s=>['answer-key','fixtures','holdout-runs','probes'].includes(s))))throw Error('Restricted output directory');
 if(fs.existsSync(resolved)){const target=fs.realpathSync(resolved);if(target.split(path.sep).some(s=>['answer-key','fixtures','holdout-runs','probes'].includes(s)))throw Error('Restricted output target');}
 return resolved;
}
async function main(args=process.argv.slice(2),write=text=>process.stdout.write(text)){
 const input=args[args.indexOf('--cases')+1],output=args[args.indexOf('--out')+1];
 if(!args.includes('--cases')||!args.includes('--out')||!input||!output)throw Error('Use --cases and --out');
 const destination=outputPath(output),raw=JSON.parse(fs.readFileSync(allowedFile(input),'utf8')),cases=Array.isArray(raw)?raw:raw.cases;
 if(!Array.isArray(cases))throw Error('Expected cases array');
 const results=[];for(const c of cases)results.push(await runCase(c));
 fs.mkdirSync(path.dirname(destination),{recursive:true});fs.writeFileSync(destination,JSON.stringify({results},null,2)+'\n');
 write(JSON.stringify({verdictCount:results.length})+'\n');
}
if(require.main===module)main().catch(()=>{process.stderr.write('Runtime cases could not be processed or output path was refused.\n');process.exitCode=1;});
module.exports={outputPath,main};
