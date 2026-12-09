#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),runner=require('./runner');
async function main(){const a=runner.args(process.argv.slice(2));if(!a.cases||!a.out)throw Error('Use --cases <file> --out <file> [--live --max-usd 0.01]');const raw=JSON.parse(fs.readFileSync(a.cases,'utf8'));const cases=Array.isArray(raw)?raw:raw.cases;if(!Array.isArray(cases)||cases.some(c=>!c||typeof c.id!=='string'||!c.input||!c.expected))throw Error('Expected array of {id,input,expected}');const result=await runner.run(cases,{live:!!a.live,maxUsd:Number(a['max-usd']||0)});runner.write(a.out,result);console.log(JSON.stringify(result.summary));}
if(require.main===module)main().catch(()=>{console.error('Holdout failed: invalid options, case schema or configuration');process.exitCode=1;});
