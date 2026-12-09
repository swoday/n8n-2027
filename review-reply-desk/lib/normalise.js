'use strict';
exports.fold=text=>String(text).normalize('NFKC').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
exports.views=text=>{
 const original=String(text);let chars=[];
 for(let pos=0;pos<original.length;){const c=String.fromCodePoint(original.codePointAt(pos));for(const x of exports.fold(c))chars.push({c:x,start:pos,end:pos+c.length});pos+=c.length;}
 const make=(name,items)=>({name,text:items.map(x=>x.c).join(''),spans:items.map(x=>[x.start,x.end])});
 const collapse=items=>items.filter((x,i)=>!/[a-z]/.test(x.c)||!i||x.c!==items[i-1].c);
 const joined=chars.filter((x,i)=>!(/[^a-z0-9\s]/.test(x.c)&&/[a-z]/.test(chars[i-1]?.c||'')&&/[a-z]/.test(chars[i+1]?.c||'')));
 let t=make('joined',joined);const remove=new Set();
 for(const m of t.text.matchAll(/\b[a-z](?:\s+[a-z]){2,}\b/g))for(let i=m.index;i<m.index+m[0].length;i++)if(/\s/.test(t.text[i]))remove.add(i);
 const compact=joined.filter((_,i)=>!remove.has(i));
 return [make('original',chars),make('collapsed',collapse(chars)),make('joined',compact),make('joined-collapsed',collapse(compact))];
};
