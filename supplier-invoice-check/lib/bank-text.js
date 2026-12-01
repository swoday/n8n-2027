'use strict';
// Label windows are shared by extraction and redaction. Words are evidence of
// bank digits, never a new way to verify a pair.
function bankLabels(text){
 const labels=[];
 for(const m of text.matchAll(/\b(?:sort(?:[\s-]*code)?|s[/-]c|sc|account(?:\s*(?:number|no\.?))?|acct(?:\s*(?:number|no\.?))?|a[/-]c|iban|bank[\s-]*details)\b/gi)){
  const start=m.index,end=start+m[0].length,limit=end+40;
  const fragments=[];
  for(const token of text.slice(end).matchAll(/\d+|\b(?:zero|oh|nought|one|two|three|four|five|six|seven|eight|nine)\b/gi)){
   const previous=fragments.at(-1);
   // Finish a contiguous digit sequence that crosses the window boundary.
   if(end+token.index>=limit&&(!previous||/[a-z0-9]/i.test(text.slice(previous.end,end+token.index))))break;
   fragments.push({start:end+token.index,end:end+token.index+token[0].length});
  }
  // An account mention in prose is not a field label. Explicit field syntax,
  // a line containing just the label, or nearby bank digits makes it one.
  if(/^(?:account|acct)$/i.test(m[0])&&!fragments.length&&
   !/^\s*(?:[:#-]|(?:number|no|name)\b|$)/i.test(text.slice(end)))continue;
  labels.push({start,end,fragments,context:/^bank/i.test(m[0])});
 }
 return labels;
}
// Keep offsets so detection and redaction use the same separator-free view,
// while redaction can remove the corresponding original characters.
function bankText(text){
 const offsets=[];let compact='';
 for(let i=0;i<text.length;i++)if(/[a-z0-9]/i.test(text[i])){compact+=text[i];offsets.push(i);}
 // A field label and its value are separate spans. In particular the rate in
 // "VAT (20%): £80.00" must not merge with the amount into the run 208000.
 // No digits are exempted: both sides are still scanned independently.
 const boundaries=new Set([0,compact.length]);
 for(const m of text.matchAll(/^[a-z][a-z \t]*(?:\([^\n:]*\))?[ \t]*:/gmi)){
  for(const position of [m.index,m.index+m[0].length]){
   const index=offsets.findIndex(i=>i>=position);boundaries.add(index<0?compact.length:index);
  }
 }
 const cuts=[...boundaries].sort((a,b)=>a-b);const digits=[];const ibans=[];
 for(let i=1;i<cuts.length;i++)for(const m of compact.slice(cuts[i-1],cuts[i]).matchAll(/\d+/g))digits.push({0:m[0],index:cuts[i-1]+m.index});
 // Look ahead at each position: a rejected suffix of a word must not hide
 // a later IBAN. Country letters must start at an original word boundary.
 for(const m of compact.matchAll(/(?=([a-z]{2}\d{2}[a-z0-9]{11,30}))/gi)){
  const start=offsets[m.index];
  if(start>0&&/[a-z0-9]/i.test(text[start-1]))continue;
  // Preserve the IBAN country/check-digit prefix as a token, rather than
  // joining prose such as "in 30 days" into an apparent IBAN. An explicit
  // IBAN label also permits separators inside that prefix.
  if(!/^[a-z]{2}\d{2}/i.test(text.slice(start))&&!/\biban\s*[:#-]?\s*$/i.test(text.slice(0,start)))continue;
  const end=Math.min(m.index+m[1].length,cuts.find(i=>i>m.index)??compact.length);
  if(end-m.index>=15)ibans.push({index:m.index,0:compact.slice(m.index,end)});
 }
 return {compact,offsets,digits,ibans,labels:bankLabels(text)};
}
module.exports={bankText};
