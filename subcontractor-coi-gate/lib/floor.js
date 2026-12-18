'use strict';
const {read}=require('./schema'),{wholeWord}=require('./normalise'),policy=require('../config/policy.json'),defaults=require('../config/lexicon.json');
function scan(envelope,lexicon=defaults){
 const fields=[envelope.description,envelope.notes,envelope.email?.from,envelope.email?.subject,envelope.email?.body],reasons=new Set();let chars=0;
 for(const f of fields){const text=read(f);if(text===undefined){reasons.add('TEXT_UNREADABLE');continue;}chars+=text.length;
  if(text.length>policy.judge_policy.max_text_chars){reasons.add('TEXT_UNREADABLE');continue;}
  if(lexicon.terms.some(t=>wholeWord(t,text)))reasons.add('TEXT_FLOOR_FLAG');
 }
 if(chars>policy.judge_policy.max_text_chars)reasons.add('TEXT_UNREADABLE');
 return [...reasons].sort();
}
module.exports={scan};
