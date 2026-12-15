'use strict';
const lx=require('../config/lexicon.json'),{wholeWord:has,matcher,views,canonical}=require('./normalise');
const CLASSES=Object.freeze(['complaint','opt_out','distress']);
function floor(request) {
 const original=typeof request==='string'?request:request?.text;
 const text=typeof original==='string'?original.replace(/ʼ/g,"'").replace(/[ѕЅтТоОрР]/gu,c=>({'ѕ':'s','т':'t','о':'o','р':'p'})[c.toLowerCase()]):original;
 if(typeof text!=='string')return {flags:['malformed_input'],suppress:false};
 const any=list=>list.some(w=>has(w,text)),flags=[];
 if(any(lx.complaint))flags.push('complaint');
 // Compositional withdrawal x communication class, independent of request intent.
 const consent=any(['withdraw','withdrawn','withdrew','withdrawing','revoke','revoked','rescind','rescinded','retract','no','not'])&&any(['consent','permission','agreement','authorisation','authorization']);
 const stopControl=any(['stop','st0p'].flatMap(root=>['all','2end'].map(suffix=>root+suffix)));
 const opt=any(['opt','opting','opted'].flatMap(verb=>['',' me',' us',' myself'].map(who=>verb+who+' out')));
 const removal=(any(['remove','delete','erase','drop'])||(has('take',text)&&has('off',text)))&&any(['number','mobile','details','address','phone']);
 const contact=any(lx.contact);
 const negative=contact&&any(['no','not']);
 const bareControl=['end','quit','cancel'].includes(views(text).words);
 const withdrawal=lx.withdrawal.some(cue=>{
  if(!has(cue,text))return false;
  if(!['cancel','end'].includes(cue))return true;
  // Cancellation of a booking is distinct from withdrawal of communication.
  const s=canonical(text);
  for(const m of s.matchAll(matcher(cue,'gu'))){
   const tail=s.slice(m.index+m[0].length);
   if(!lx.contact.some(word=>has(word,tail)))continue;
   if(!/^\s+(?:(?:my|the|this|our|that)\s+)?(?:boking|apointment|reservation)\b/u.test(tail))return true;
   if(lx.contact.some(noun=>has('and all '+noun,tail)||has('and '+noun,tail)))return true;
  }
  return false;
 });
 if(any(lx.optExplicit)||stopControl||bareControl||opt||removal||negative||(contact&&withdrawal)||consent||/[🛑🚫⛔]/u.test(text))flags.push('opt_out');
 if(any(lx.distress))flags.push('distress');
 return {flags,suppress:flags.includes('opt_out')};
}
function merge(base,judge) { const flags=[...new Set([...base.flags,...(judge?.flags||[]).filter(x=>CLASSES.includes(x))])];return {flags,suppress:base.suppress||flags.includes('opt_out')}; }
module.exports={CLASSES,floor,merge};
