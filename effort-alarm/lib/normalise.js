'use strict';
// Escalate-only matching adapted from product-claim-check.
function canonical(text){return (typeof text==='string'?text:'').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\p{M}\p{Cf}]/gu,'').replace(/[’‘]/g,"'").replace(/([a-z])\1+/g,'$1');}
const letter=/[\p{L}\p{N}]/u,separator=/[\s\p{P}\p{S}]/u;
const compiled=new Map();
function pattern(term){
 if(compiled.has(term))return compiled.get(term);
 const letters=[],gaps=[];
 for(const word of canonical(term).split(/\s+/)){
  let first=true;for(const c of word.replace(/[^a-z0-9]/g,'')){gaps.push(first&&letters.length>0);letters.push(c);first=false;}
 }
 const result={letters,gaps};compiled.set(term,result);return result;
}
function occurrences(term,input){
 const {letters,gaps}=pattern(term),text=canonical(input),matches=[];
 if(!letters.length)return matches;
 // Each state holds the earliest start for one matched term position. The
 // state count is bounded by term length; input is scanned once, without
 // recursive regex backtracking or skipped/truncated windows.
 let states=new Map(),gap=false,boundary=true;
 for(let i=0;i<text.length;){
  const c=String.fromCodePoint(text.codePointAt(i)),end=i+c.length;
  if(!letter.test(c)){
   if(separator.test(c))gap=true;else{states.clear();gap=false;}
   boundary=true;i=end;continue;
  }
  const next=new Map(),put=(position,start)=>{if(!next.has(position)||start<next.get(position))next.set(position,start);};
  for(const [position,start]of states){
   if(c===letters[position])put(position,start);
   if(c===letters[position+1]&&(!gaps[position+1]||gap))put(position+1,start);
  }
  if(boundary&&c===letters[0])put(0,i);
  if(next.has(letters.length-1)&&(end===text.length||!letter.test(String.fromCodePoint(text.codePointAt(end))))){
   const start=next.get(letters.length-1);matches.push({index:start,text:text.slice(start,end)});
  }
  states=next;gap=false;boundary=false;i=end;
 }
 return matches;
}
function wholeWord(term,text){return occurrences(term,text).length>0;}
const views=text=>({canonical:canonical(text),words:canonical(text).replace(/[^\p{L}\p{N}]/gu,' ').trim().split(/\s+/).filter(Boolean)});
module.exports={canonical,views,wholeWord,occurrences};
