'use strict';
function mentioned(text,pack){
 if(typeof text!=='string')return [];
 return pack.products.filter(p=>[p.name,...p.aliases,p.ref].some(name=>{
  const at=text.toLowerCase().indexOf(name.toLowerCase());return at>=0&&(at===0||!/[\p{L}\p{N}]/u.test(text[at-1]))&&(at+name.length===text.length||!/[\p{L}\p{N}]/u.test(text[at+name.length]));
 })).map(p=>p.ref);
}
function statement(s,pack,hints=[]){
 const explicit=mentioned(s.text,pack),errors=[];
 if(hints.some(r=>!pack.products.some(p=>p.ref===r)))errors.push('unknown_product_hint');
 const local=mentioned(s.context?.heading||'',pack);
 const previous=s.context?.previousProductRefs||[];
 const pronoun=/^(?:it|they|its|their)\b/i.test(s.text);
 let productRefs=explicit.length?explicit:pronoun?(local.length===1?local:previous.length===1?previous:hints):hints;
 if(!productRefs.length)errors.push('missing_product');
 if(explicit.length&&hints.length&&explicit.some(r=>!hints.includes(r)))errors.push('hint_conflict');
 const comparison=explicit.length===2&&require('./floor').scan(s).includes('comparison');
 if(productRefs.length!==1&&!comparison)errors.push('ambiguous_or_comparison_binding');
 return {productRefs:[...productRefs],errors};
}
module.exports={statement,mentioned};

