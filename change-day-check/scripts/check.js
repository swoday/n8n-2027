#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),{runCase,allowedFile}=require('./runtime'),{verdict}=require('../lib/engine');
async function main(args=process.argv.slice(2),write=text=>process.stdout.write(text)){let result;try{const index=args.indexOf('--case');if(index<0||!args[index+1])throw Error('Missing case');result=await runCase(JSON.parse(fs.readFileSync(allowedFile(args[index+1]),'utf8')));}catch{result=verdict('invalid-case','held',['UNPARSEABLE_ANSWER']);}write(JSON.stringify(result)+'\n');}
if(require.main===module)main();
module.exports={main};
