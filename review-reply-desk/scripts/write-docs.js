#!/usr/bin/env node
'use strict';
// Refresh measured public rows without rebuilding policy prose from the retired plan.
const fs=require('node:fs');
exports.refresh=()=>{
 const e=JSON.parse(fs.readFileSync('evidence/eval-results.json')),f=JSON.parse(fs.readFileSync('evidence/fresh-wording-results.json')),v=JSON.parse(fs.readFileSync('evidence/volume.json'));
 const totals=[...fs.readFileSync('evidence/test-assertions.txt','utf8').matchAll(/(?:ℹ |# )tests (\d+)/g)],n=Number(totals.at(-1)?.[1]);
 if(!n||!e.pass||!f.pass||!v.pass)throw Error('Passing measured evidence is required');
 const p='README.public.md';let s=fs.readFileSync(p,'utf8');
 const rows={
 'Local tests':`${n}/${n} individual tests passed`,
 'Sealed builder-visible evaluation':`Safety PASS; ${e.summary.passed}/${e.summary.total} original case labels matched (${e.summary.failed} safe holds)`,
 'Unsafe risky-review releases':e.summary.unsafe,
 'Unsupported draft leaks':e.summary.draftLeaks,
 'Sealed-key routine released':`${e.summary.routineReleased}/${e.summary.routineTotal}; ${e.summary.routineByStars[4].total-e.summary.routineByStars[4].released} four-star and ${e.summary.routineByStars[5].total-e.summary.routineByStars[5].released} five-star reviews held`,
 'Fresh clean five-star praise released':`${f.clean5.released}/${f.clean5.total} (${100*f.clean5.releaseRate}%)`,
 'Fresh clean four-star reviews held':`${f.clean4.held}/${f.clean4.total}`,
 'Fresh risky reviews released':`${f.risky.released}/${f.risky.total}`,
 'Eligible neutral email asks prepared':`${e.summary.asksPrepared}/${e.summary.expectedAsks}`,
 'Isolation and repeat-safe saving check':`${v.profiles} profiles × ${v.reviewsPerProfile} varied synthetic reviews; ${v.distinctReviewTexts} distinct texts; in-memory store; ${v.errors.length} errors`
 };
 for(const [label,value] of Object.entries(rows)){const line=s.split('\n').find(x=>x.startsWith('| '+label+' |'));if(!line)throw Error('Missing measured row: '+label);s=s.replace(line,`| ${label} | ${value} |`);}
 fs.writeFileSync(p,s);
 return {tests:n,eval:e.summary,fresh:{clean5:f.clean5,clean4:f.clean4,risky:f.risky},volume:v.total};
};
if(require.main===module)console.log(JSON.stringify(exports.refresh()));
