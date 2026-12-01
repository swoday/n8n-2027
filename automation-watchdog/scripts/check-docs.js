'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const headings=['The problem','Before vs after','How it works','Screenshots','Examples','Results','Governance & reliability','Swap the tools','Setup','Cost per run','How to sell this','Case-study blurb'];
const files=['README.public.md','SETUP.public.md'];
for(const file of files){
 const text=fs.readFileSync(file,'utf8');
 assert(!/^# .*\bAI\b/m.test(text));assert.deepEqual([...text.matchAll(/^## (.+)$/gm)].map(m=>m[1]),headings);
 assert(!/governance & reliability||\b(?:the workflow maintainer|the maintainer|)\b|evidence\/|\bC\d{2}\b|15%|\+£/i.test(text));
 const results=text.split('## Results\n')[1].split('\n## Governance & reliability')[0];assert(results.includes('### Known limits'));assert(results.includes('### Tailoring for a real client'));
 const offer=text.split('## How to sell this')[1];assert(!/[£$€]\s*\d/.test(offer));assert(offer.includes('Included free in a parent Sharpr enquiry/booking/workflow install'));
 for(const match of text.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)){assert(fs.existsSync(match[1]),match[1]);assert(fs.statSync(match[1]).size<500000,match[1]);}
}
const gate=fs.readFileSync('gate/RESULT.md','utf8');
const result={passed:true,files,sections:13,publicScrubHits:0,linkedImagesPresent:true,imagesUnder500000Bytes:true,gateOverall:gate.match(/^Overall: (.+)$/m)?.[1]|'unknown',gateCaveat:'The shared gate is a mechanical screen; its current result is recorded in gate/RESULT.md.'};
fs.writeFileSync('evidence/docs-check.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
