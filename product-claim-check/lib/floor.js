'use strict';
const lexicon=require('../config/lexicon.json'),{wholeWord}=require('./normalise');
const protectedClasses=['green','health','safety'];
function scan(statement,context={}){
 const text=[statement?.text,...(context.texts||[])].filter(x=>typeof x==='string').join('\n');
 return Object.entries(lexicon).filter(([,terms])=>terms.some(t=>wholeWord(t,text))).map(([k])=>k);
}
function mergeAddOnly(codeFlags,judgeFlags){return [...new Set([...codeFlags,...judgeFlags])].sort();}
module.exports={scan,mergeAddOnly,protectedClasses};

