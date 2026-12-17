'use strict';
function tableStructure(text){
 const rows=[...text.matchAll(/[^\n]+/g)],spans=[];
 const headerLabels=['product','tool','attribute','value','rated metric','verified value','specification','spec','metric'];
 for(let i=0;i<rows.length;i++){
  const row=rows[i],body=row[0].trim();
  const header=i>0?rows[i-1][0].trim():'';
  const cells=header.split('|').slice(1,-1).map(c=>c.trim().toLowerCase());
  if(/^\|[\s:|\-]+\|$/.test(body)&&cells.length>0&&cells.every(c=>headerLabels.includes(c))){
   for(const r of [rows[i-1],row])spans.push({start:r.index,end:r.index+r[0].length,text:r[0],kind:'table_structure'});
  }
 }
 return spans;
}
function document(text){
 if(typeof text!=='string')return {statements:[],structural:[],coverage:{complete:false},holds:['unreadable_text']};
 const statements=[],structural=tableStructure(text),holds=[];
 let heading=null,tableHeaders=[];
 // Rows remain intact: headers and adjoining cells travel with the complete row.
 // Sentence stops require following whitespace/end, so decimals and URLs survive.
 let start=0,brackets=0,parens=0;
 function add(end){
  const raw=text.slice(start,end),leading=raw.length-raw.trimStart().length,body=raw.trim();
  if(body){
   if(/^#{1,6}\s/.test(body))heading=body;
   const table=body.startsWith('|');
   if(table&&!tableHeaders.length&&!/^\|[\s:|\-]+\|$/.test(body))tableHeaders=body.split('|').slice(1,-1).map(s=>s.trim());
   if(!table)tableHeaders=[];
   if(!structural.some(s=>s.start<=start+leading&&s.end>=end-(raw.length-raw.trimEnd().length)))statements.push({ref:'s'+statements.length,start:start+leading,end:end-(raw.length-raw.trimEnd().length),text:body,context:{table,heading,tableHeaders:[...tableHeaders],bullet:/^(?:[-*•]|\d+\.)\s/.test(body)}});
  }
  start=end;
 }
 for(let i=0;i<text.length;i++){
  const c=text[i];if(c==='[')brackets++;if(c===']')brackets--;if(c==='(')parens++;if(c===')')parens--;
  const marker=c==='.'&&/^\s*\d+$/.test(text.slice(start,i));
  if(c==='\n'||(/[.!?]/.test(c)&&!marker&&!brackets&&!parens&&(i===text.length-1||/\s/.test(text[i+1]))))add(i+1);
 }
 add(text.length);
 if(brackets||parens||/<[^>]*>|!\[|\uFFFD/.test(text)||/\.\.\.|…\s*$/.test(text))holds.push('unsupported_or_truncated');
 if(!statements.length)holds.push('empty_text');
 const d={statements,structural,holds};
 d.coverage={complete:verifyCoverage(text,d).ok};
 return d;
}
function verifyCoverage(text,d){
 const seen=new Uint8Array(text.length),errors=[];
 for(const s of d.statements||[]){
  if(!Number.isInteger(s.start)||!Number.isInteger(s.end)||s.start<0||s.end<=s.start||s.end>text.length||s.text!==text.slice(s.start,s.end)){errors.push('invalid_span');continue;}
  for(let i=s.start;i<s.end;i++)if(seen[i]++)errors.push('overlap');
 }
 // Structural spans must be independently recoverable from the original text.
 const allowed=tableStructure(text);
 for(const s of d.structural||[]){
  if(!allowed.some(a=>a.start===s.start&&a.end===s.end&&a.kind===s.kind)){errors.push('invalid_structure');continue;}
  for(let i=s.start;i<s.end;i++)if(seen[i]++)errors.push('overlap');
 }
 for(let i=0;i<text.length;i++)if(!/\s/u.test(text[i])&&seen[i]!==1){errors.push('uncovered_span');break;}
 return {ok:errors.length===0,errors:[...new Set(errors)]};
}
module.exports={document,verifyCoverage};

