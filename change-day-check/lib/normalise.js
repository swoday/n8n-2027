'use strict';
const {plain}=require('./schema');
function decode(text){
 return text.replace(/&(?:pound|nbsp|amp|lt|gt|quot|apos|#(?:x[0-9a-f]{1,6}|[0-9]{1,7}));/gi,entity=>{
  const name=entity.slice(1,-1).toLowerCase(),known={pound:'£',nbsp:' ',amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
  if(Object.hasOwn(known,name))return known[name];
  const n=name.startsWith('#x')?parseInt(name.slice(2),16):parseInt(name.slice(1),10);
  return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):'\ufffd';
 });
}
function words(t){return t.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)||[];}
function inspect(raw){
 if(typeof raw!=='string')return {canonical:'',safetyText:'',spans:[],flags:['UNPARSEABLE_ANSWER']};
 const decoded=decode(raw),flags=[];
 if(/[\p{Cf}\p{Cs}]/u.test(decoded)||/[^\x00-\x7f]/u.test(decoded.replace(/£|[\p{L}\p{P}\p{Zs}]/gu,''))||/[^0-9]/u.test((decoded.match(/\p{N}/gu)||[]).join('')))flags.push('UNSUPPORTED_OR_AMBIGUOUS_FORM');
 if([...raw].length>280||[...decoded].length>280)flags.push('OVER_LENGTH');
 const canonical=decoded.normalize('NFKC').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[\u2018\u2019]/g,"'").replace(/\s+/gu,' ').trim();
 if([...canonical].length>280)flags.push('OVER_LENGTH');
 const safetyText=canonical.replace(/\b(?:[a-z][.\s_-]){2,}[a-z]\b/g,v=>v.replace(/[^a-z]/g,'')).replace(/([a-z])\1{2,}/g,'$1');
 return {canonical,safetyText,spans:words(canonical),flags};
}
function phrase(text,p){return typeof p==='string'&&(' '+text+' ').includes(' '+p+' ');}
module.exports={inspect,decode,words,phrase};
