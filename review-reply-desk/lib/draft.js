'use strict';
exports.fill=(template,facts,quote)=>template.replace(/{{(\w+)}}/g,(_,key)=>key==='quote'?quote:(facts[key]||''));
exports.quotes=(text,safePhrases)=>{
 const allowed=new Set(safePhrases.flatMap(p=>p.split(' ')).concat('and'));const words=text.match(/\b[a-z]+\b/g)||[],out=[];
 for(let i=0;i<words.length;i++)for(let n=2;n<=6&&i+n<=words.length;n++){const quote=words.slice(i,i+n).join(' ');if(words.slice(i,i+n).every(w=>allowed.has(w))&&safePhrases.some(p=>quote.includes(p))&&text.includes(quote))out.push(quote);}
 return [...new Set(out)].sort((a,b)=>b.length-a.length);
};
exports.prepare=(review,profileFacts,route,context)=>{
 if(!profileFacts)return null;const templates=context.templates.reply;
 if(route!=='approve_queue')return exports.fill(templates.holding,profileFacts);
 const quote=exports.quotes(review.text,context.facts.approvedVocabulary.safePhrases)[0];
 return exports.fill(quote?templates.routineQuoted:templates.routineGeneric,profileFacts,quote);
};
