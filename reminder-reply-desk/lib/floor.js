'use strict';
// FIX r8 STOP floor (governance spec): plain code, runs before any model judge on every reply.
// Normalise = lowercase, collapse runs of the same letter (stoppp -> stop), split on any non-letter.
// Any token in FLOOR_TOKENS suppresses reminders and sends the reply to staff review. Escalate-only.
const FLOOR_TOKENS=Object.freeze(['stop','unsubscribe','cancel','end','quit']);
const FLOOR=new Set(FLOOR_TOKENS);
const collapse=w=>w.replace(/(\p{L})\1+/gu,'$1');
function floorTokens(input) {
  if(typeof input!=='string') return [];
  // Union of the plain and NFKC forms, so compatibility characters can only add matches.
  const found=new Set();
  for(const form of [input,input.normalize('NFKC')])
    for(const token of collapse(form.toLowerCase()).split(/[^\p{L}]+/u)) if(FLOOR.has(token)) found.add(token);
  return [...found].sort();
}
// Canonicalise stretched floor words for the rule grammar ("STOPPP" -> "stop"); other words are untouched.
const canonicalFloorWords=text=>text.replace(/\p{L}+/gu,w=>{const c=collapse(w.toLowerCase());return FLOOR.has(c)?c:w;});
// Escalate-only: never removes STOP, urgency or suppression; never leaves CONFIRM or RESCHEDULE.
function applyFloor(text,d) {
  const tokens=floorTokens(text);
  if(!tokens.length||!d) return d;
  const route=d.route==='STOP'?'STOP':d.route==='CANCEL'?'CANCEL':'HUMAN';
  const relabel=route!==d.route||d.reason==='default_human';
  return {...d,route,urgent:d.urgent===true,suppress_reminders:true,stop_floor:true,floor_tokens:tokens,...(relabel?{reason:'stop_floor',floor_from:d.route}:{})};
}
module.exports={FLOOR_TOKENS,floorTokens,canonicalFloorWords,applyFloor};
