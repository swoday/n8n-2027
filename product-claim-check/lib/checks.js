'use strict';
function rational(value){
 const s=String(value);if(!/^-?\d+(?:\.\d+)?$/.test(s))throw Error('not_decimal');
 const [whole,fraction='']=s.split('.');return [BigInt(whole+fraction),10n**BigInt(fraction.length)];
}
const units={in:['length',254n,100n],inch:['length',254n,100n],inches:['length',254n,100n],cm:['length',1n,1n],mm:['length',1n,10n],m:['length',100n,1n],kg:['mass',1n,1n],g:['mass',1n,1000n],tonne:['mass',1000n,1n],tonnes:['mass',1000n,1n],Nm:['torque',1n,1n],lm:['brightness',1n,1n],lumens:['brightness',1n,1n],L:['volume',1n,1n],litres:['volume',1n,1n],PSI:['pressure',1n,1n],V:['voltage',1n,1n],hours:['time',1n,1n],years:['years',1n,1n],count:['count',1n,1n]};
Object.assign(units,{hour:units.hours,year:units.years,litre:units.L});
function equalQuantity(a,au,b,bu){
 try{const x=units[String(au)],y=units[String(bu)];if(!x||!y||x[0]!==y[0])return false;const [an,ad]=rational(a),[bn,bd]=rational(b);return an*x[1]*bd*y[2]===bn*y[1]*ad*x[2];}catch{return false;}
}
function closed(statement,bindings,links){
 const matches=[],contradictions=[],unknowns=[];
 for(const b of bindings.claimBindings||[]){
  if(!b.line||b.line.readable!==true||typeof b.line.text!=='string'||!b.line.text.trim()){unknowns.push('unreadable_source');continue;}
  let same;
  if(b.kind==='quantity')same=equalQuantity(b.value,b.unit,b.line.value,b.line.unit);
  else if(b.kind==='box_contents')same=Array.isArray(b.line.value)&&JSON.stringify([...b.value].sort())===JSON.stringify([...b.line.value].map(x=>x.toLowerCase()).sort());
  else if(b.kind==='inclusion')same=Array.isArray(b.value)&&b.value.length>0&&b.value.every(v=>b.line.value.includes(v));
  else same=typeof b.line.value==='string'&&b.value===b.line.value;
  (same?matches:contradictions).push({claim:b.claim,sourceLineRef:b.line.ref,reason:same?'source_match':'source_contradiction'});
 }
 for(const m of statement.text.matchAll(/https?:\/\/[^\s)\]>]+/g)){
  // Markdown targets were checked against their named anchors above.
  if(statement.text.slice(0,m.index).endsWith(']('))continue;
  const url=m[0].replace(/[.!?,;]$/,''),target=(links.links||[]).find(x=>x.url===url||x.path===url);
  const refs=[...new Set((bindings.claimBindings||[]).map(b=>b.productRef))];
  const named=refs.length?refs:bindings.productRefs?.length?bindings.productRefs:require('./bind').mentioned(statement.text,bindings.pack||{products:[]});
  if(!target||![200,301,302].includes(target.status)||!target.finalProductRef||named.length!==1)unknowns.push('unresolved_link');
  else if(target.finalProductRef!==named[0])contradictions.push({claim:url,reason:'wrong_link_target'});
  else matches.push({claim:url,sourceLineRef:'link:'+target.ref,reason:'link_match'});
 }
 for(const m of statement.text.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)){
  const named=(bindings.pack?.products||[]).filter(p=>[p.name,...p.aliases].some(n=>n.toLowerCase()===m[1].toLowerCase()));
  const target=(links.links||[]).find(x=>x.url===m[2]||x.path===m[2]);
  if(named.length!==1||!target||![200,301,302].includes(target.status)||!target.finalProductRef)unknowns.push('unresolved_link');
  else if(target.finalProductRef!==named[0].ref)contradictions.push({claim:m[0],reason:'wrong_link_target'});
  else matches.push({claim:m[0],sourceLineRef:'link:'+target.ref,reason:'link_match'});
 }
 return {matches,contradictions,unknowns};
}
module.exports={rational,equalQuantity,closed};

