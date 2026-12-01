'use strict';
const crypto=require('node:crypto');
const {normaliseText}=require('./extract');
const {bankText}=require('./bank-text');
function extractBankCandidates(text,{requireLabelledPair=false}={}) {
 const source=normaliseText(text),raw=String(text??'').normalize('NFKC').toLowerCase();
 // Scan both representations conservatively: HTML cleanup must not erase
 // numeric punctuation such as 00<00>99 before the bank check sees it.
 const out=extractSource(source,requireLabelledPair);if(raw!==source)out.push(...extractSource(raw,requireLabelledPair));
 return out.filter((c,i,a)=>c.scheme==='unpaired'||a.findIndex(x=>JSON.stringify(x)===JSON.stringify(c))===i);
}
function extractSource(source,requireLabelledPair) {
 const {compact:t,offsets,digits,ibans,labels}=bankText(source);const out=[];const consumed=[],pairs=[];
 const span=m=>({start:offsets[m.index],end:offsets[m.index+m[0].length-1]+1});
 // Pair only labels already accepted by the original parser. Compaction
 // must not turn a suffix in "resort" or an ambiguous SC00 into a known pair.
 function labelled(pattern,label){return [...t.matchAll(pattern)].filter(m=>{
  const start=offsets[m.index],number=offsets[m.index+m[0].length-m[1].length];
  return (start===0||!/[a-z0-9_]/i.test(source[start-1]))&&label.test(source.slice(start,number+1));
 });}
 const sorts=labelled(/(?:sort(?:code)?|sc)(\d{6})(?!\d)/g,/^(?:sort\s*(?:code)?|s\/c|sc)\b\s*[:#-]?\s*\d$/);
 const accounts=labelled(/(?:account(?:number|no)?|acct(?:number|no)?|ac(?:number|no)?)(\d{8})(?!\d)/g,/^(?:account\s*(?:number|no\.?|#)|(?:acct|a\/c)\b\s*(?:number|no\.?)?)\s*[:#-]?\s*\d$/);const used=new Set();
 for(let i=0;i<sorts.length;i++){
  const s=sorts[i],end=sorts[i+1]?.index??t.length;const matches=accounts.filter(a=>a.index>s.index && a.index<end && offsets[a.index]-offsets[s.index]<180);
  if(matches.length===1){const a=matches[0];used.add(a.index);consumed.push([s.index,s.index+s[0].length],[a.index,a.index+a[0].length]);pairs.push([span(s),span(a)]);out.push({scheme:'uk',sortCode:s[1].replace(/\D/g,''),accountNumber:a[1].replace(/\D/g,'')});}else out.push({scheme:'unpaired'});
 }
 for(const a of accounts)if(!used.has(a.index))out.push({scheme:'unpaired'});
 for(const m of ibans){
  if(consumed.some(([a,b])=>m.index<b&&m.index+m[0].length>a))continue;
  consumed.push([m.index,m.index+m[0].length]);pairs.push([span(m)]);out.push({scheme:'iban',iban:m[0].toUpperCase()});
 }
 if(requireLabelledPair)for(const label of labels){
  const matches=pairs.filter(spans=>spans.some(s=>
   (label.start>=s.start&&label.end<=s.end)||
   (s.start>=label.end&&(label.context?s.start-label.end<180:/^[^a-z0-9]*$/i.test(source.slice(label.end,s.start))))));
  const covered=fragment=>pairs.some(spans=>spans.some(s=>fragment.start>=s.start&&fragment.end<=s.end));
  if(matches.length!==1||label.fragments.some(f=>!covered(f)))out.push({scheme:'unpaired'});
 }
 // A strict, valid labelled ISO invoice date is a known field, not an account.
 // Do not exempt unlabelled dates, invalid dates, or extra text on the date line.
 for(const m of source.matchAll(/^date:[ \t]*(\d{4}-\d{2}-\d{2})[ \t]*$/gm)){
  const date=new Date(m[1]);if(!Number.isNaN(date.valueOf())&&date.toISOString().slice(0,10)===m[1]){
   const start=offsets.findIndex(i=>i>=m.index);let end=start;
   while(end<offsets.length&&offsets[end]<m.index+m[0].length)end++;
   consumed.push([start,end]);
  }
 }
 // Any remaining bank-shaped run is uncertain, regardless of labels or ordering.
 for(const m of digits)if(m[0].length>=6&&!consumed.some(([a,b])=>m.index>=a&&m.index+m[0].length<=b))out.push({scheme:'unpaired'});
 return out;
}
function bankFingerprint(candidate,hashKey,keyVersion='merebrook-fixture-hmac-v1') {
 let normalised;
 if(candidate.scheme==='uk'){const s=String(candidate.sortCode||'').replace(/[ -]/g,''),a=String(candidate.accountNumber||'').replace(/[ -]/g,'');if(!/^\d{6}$/.test(s)||!/^\d{8}$/.test(a))return null;normalised=s+a;}
 else if(candidate.scheme==='iban'){normalised=String(candidate.iban||'').replace(/\s/g,'').toUpperCase();if(!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(normalised))return null;}else return null;
 if(typeof hashKey!=='string'||!hashKey)return null;
 return {scheme:candidate.scheme,hash:crypto.createHmac('sha256',hashKey).update(`${candidate.scheme}:${normalised}`).digest('hex'),last4:normalised.slice(-4),keyVersion};
}
module.exports={extractBankCandidates,bankFingerprint};
