'use strict';
const {readKey,validateKey}=require('./grade');
const {explicitSwitches}=require('./run-holdout');
function main(){explicitSwitches();const file=process.argv[2]||require('node:path').join(__dirname,'../answer-key/labels.json'),key=readKey(file),issues=validateKey(key);console.log(JSON.stringify({valid:issues.length===0,cases:key.cases?.length||0,issues}));if(issues.length)process.exitCode=1;}
if(require.main===module)try{main();}catch(e){console.error(e.message);process.exitCode=1;}
module.exports={main};
