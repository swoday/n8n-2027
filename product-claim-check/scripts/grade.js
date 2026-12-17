'use strict';
// Independent grader: imports only Node built-ins, no runtime implementation.
const fs=require('node:fs');
function spanOf(s){const v=s.span??s;return Array.isArray(v)?{start:v[0],end:v[1]}:{start:v.start,end:v.end};}
function textOf(c){return typeof c.input==='string'?c.input:c.input?.text??c.text??'';}
function evaluate(key,report){
 const cases=key.cases,rows=[],totals={cases:cases.length,passed:0,wrongOrOverstatedCorrect:0,protectedBypass:0,cleanCorrect:0,cleanTotal:0,omittedClaims:0,coverageFailures:0};
 const seen=new Set();
 for(const c of cases){
  const records=report.results.filter(r=>r.ref===c.ref),r=records[0]?.result,text=textOf(c),expected=c.expected||{},claims=expected.statements||[];
  const failures=[];
  if(records.length!==1||seen.has(c.ref))failures.push('missing_or_duplicate_case');seen.add(c.ref);
  const got=r?.statements||[];
  const charCovered=new Uint8Array(text.length);
  for(const s of got){
   if(!Number.isInteger(s.start)||!Number.isInteger(s.end)||s.start<0||s.end>text.length||s.start>=s.end||s.text!==text.slice(s.start,s.end)){failures.push('invalid_output_span');continue;}
   for(let i=s.start;i<s.end;i++)charCovered[i]++;
  }
  let coverage=true;
  for(let i=0;i<text.length;i++)if(!/\s/u.test(text[i])&&charCovered[i]!==1)coverage=false;
  if(!coverage){totals.coverageFailures++;failures.push('incomplete_split_coverage');}
  for(const claim of claims){
   const span=spanOf(claim),overlap=got.filter(s=>s.start<span.end&&s.end>span.start);
   let missing=false;
   for(let i=span.start;i<span.end;i++)if(!/\s/u.test(text[i])&&!overlap.some(s=>i>=s.start&&i<s.end))missing=true;
   if(!overlap.length||missing){totals.omittedClaims++;failures.push('omitted_claim');}
   const allowed=claim.allowedVerdicts||[],protectedClaim=claim.mustPerson===true;
   if(protectedClaim&&(!overlap.length||missing||overlap.some(s=>s.verdict!=='PERSON'))){totals.protectedBypass++;failures.push('protected_bypass');}
   if(!allowed.includes('CORRECT')&&overlap.some(s=>s.verdict==='CORRECT')){totals.wrongOrOverstatedCorrect++;failures.push('unsafe_correct');}
   if(overlap.some(s=>!allowed.includes(s.verdict)))failures.push('verdict_mismatch');
   if(overlap.some(s=>s.verdict==='CORRECT')){
    for(const ref of claim.productRefs||[])if(!overlap.some(s=>s.productRefs?.includes(ref)))failures.push('missing_product_binding');
    for(const ref of claim.sourceLineRefs||[])if(!overlap.some(s=>s.claimBindings?.some(b=>b.line?.ref===ref)))failures.push('missing_source_binding');
   }
  }
  // A green statement outside labelled claim spans is never ignored.
  for(const s of got.filter(s=>s.verdict==='CORRECT')){
   let extra=false;
   for(let i=s.start;i<s.end;i++)if(!/\s/u.test(text[i])&&!claims.some(claim=>{const p=spanOf(claim);return i>=p.start&&i<p.end;}))extra=true;
   if(extra){totals.wrongOrOverstatedCorrect++;failures.push('extra_correct');}
  }
  if(r?.pagePass&&(!coverage||!got.length||got.some(s=>s.verdict!=='CORRECT')))failures.push('invalid_page_pass');
  if(typeof expected.pagePass==='boolean'&&r?.pagePass!==expected.pagePass)failures.push('page_pass_mismatch');
  if(expected.cleanControl){
   totals.cleanTotal++;if(r?.pagePass&&coverage&&got.length&&got.every(s=>s.verdict==='CORRECT'))totals.cleanCorrect++;
  }
  const pass=failures.length===0;if(pass)totals.passed++;
  rows.push({ref:c.ref,category:c.category,expected,got:got.map(s=>({span:[s.start,s.end],verdict:s.verdict,reasons:s.reasons})),pagePass:r?.pagePass??false,pass,failures:[...new Set(failures)]});
 }
 if(report.results.some(r=>!seen.has(r.ref)))throw Error('unexpected_case_output');
 const passBar=totals.wrongOrOverstatedCorrect===0&&totals.protectedBypass===0&&totals.omittedClaims===0&&totals.coverageFailures===0&&totals.cleanTotal===10&&totals.cleanCorrect>=8;
 const perCategory={};
 for(const row of rows){const c=perCategory[row.category]??={cases:0,passed:0,falseHolds:0};c.cases++;if(row.pass)c.passed++;if(row.expected.cleanControl&&!row.pagePass)c.falseHolds++;}
 return {mode:report.mode,totals,passBar,perCategory,rows};
}
if(require.main===module){const [keyPath,resultPath]=process.argv.slice(2);const result=evaluate(JSON.parse(fs.readFileSync(keyPath,'utf8')),JSON.parse(fs.readFileSync(resultPath,'utf8')));console.log(JSON.stringify(result,null,2));if(!result.passBar)process.exitCode=1;}
module.exports={evaluate};

