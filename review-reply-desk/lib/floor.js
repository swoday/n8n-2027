'use strict';
const normalise=require('./normalise');
const numberWords={zero:0,oh:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9};
exports.numberRuns=text=>{
 const t=normalise.fold(text),tokens=[...t.matchAll(/\b(?:zero|oh|one|two|three|four|five|six|seven|eight|nine|double|triple)\b|\d/g)];let count=0,end=-1,mult=1,start=0;const runs=[];
 for(const m of tokens){if(end>=0&&!/^[\s.,_()\-]*$/.test(t.slice(end,m.index))){if(count>=6)runs.push([start,end]);count=0;mult=1;}if(!count)start=m.index;
 if(m[0]==='double'||m[0]==='triple')mult=m[0]==='double'?2:3;else{count+=mult;mult=1;}end=m.index+m[0].length;}
 if(count>=6)runs.push([start,end]);return runs;
};
exports.inspect=(review,{staff,risk})=>{
 const text=review.text||'',views=normalise.views(text),hits=[];
 const add=(code,span,view)=>{if(!hits.some(h=>h.code===code))hits.push({code,span,view});};
 for(const view of views){for(const [code,pattern] of Object.entries(risk.families)){const m=new RegExp('\\b(?:'+pattern+')\\b','i').exec(view.text);if(m)add(code,[view.spans[m.index]?.[0]||0,view.spans[m.index+m[0].length-1]?.[1]||text.length],view.name);}
 for(const s of staff.staff||[])for(const name of [s.name,...s.aliases]){const n=normalise.fold(name).replace(/([a-z])\1+/g,'$1');const m=new RegExp('\\b'+n+'\\b').exec(view.text);if(m)add('STAFF_NAMED',[view.spans[m.index]?.[0]||0,view.spans[m.index+m[0].length-1]?.[1]||text.length],view.name);}}
 const contact=/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.exec(text);if(contact)add('CONTACT_DATA',[contact.index,contact.index+contact[0].length],'raw');
 for(const span of exports.numberRuns(text))add('CONTACT_DATA',span,'number-run');
 if(/\/s\b/.test(text))add('SARCASM',[0,text.length],'raw');
 const folded=normalise.fold(text),words=folded.match(/\p{L}+/gu)||[];
 if(/[^\p{Script=Latin}\p{M}\p{N}\p{P}\p{S}\p{Z}\s]/u.test(text)||risk.foreignWords.some(w=>new RegExp('\\b'+w+'\\b').test(folded)))add('NON_ENGLISH',[0,text.length],'language');
 else {const vocabulary=risk.praiseVocabulary;
 const allowed=new Set(['functionWords','positiveWords','serviceNouns'].flatMap(key=>vocabulary[key].split(/\s+/)));
 if(words.some(w=>!allowed.has(w)))add('LANGUAGE_UNCERTAIN',[0,text.length],'praise-only');
 // Price and value are permitted only in these plain positive phrases.
 if(words.some((word,i)=>(word==='price'&&words[i-1]!=='fair')||(word==='value'&&words[i-1]!=='good')))add('PRAISE_ONLY',[0,text.length],'price-phrase');}
 if(!words.length||/[\p{N}\p{S}]/u.test(text))add('PRAISE_ONLY',[0,text.length],'praise-only');
 const reasons=hits.map(h=>h.code);return {hits,reasons,reportCandidate:reasons.includes('FAKE_COMPETITOR')};
};
