'use strict';
const fs=require('node:fs'),{verify}=require('../lib/audit');
if(require.main===module){
 try{const data=JSON.parse(fs.readFileSync(process.argv[2]||'evidence/audit.json','utf8'));if(typeof data.trustedHead!=='string')throw Error('trusted_head_required');const result=verify(data.records,data.trustedHead);console.log(JSON.stringify(result));if(!result.ok)process.exitCode=1;}catch{console.error('Audit verification failed.');process.exitCode=1;}
}

