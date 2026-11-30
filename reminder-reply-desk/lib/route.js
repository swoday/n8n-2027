'use strict';
const {isPaused}=require('./schedule');
const defaults=require('../config/thresholds.json');
const safetyDefaults=require('../config/safety.json');
const {validateSafety,MODEL}=require('./jev');
const {floorTokens,canonicalFloorWords,applyFloor}=require('./floor');
const RULE_VERSION='structural-9';
const decision=(route,reason,urgent=false,extra={})=>({route,urgent,reason,source:'rules',rule_version:RULE_VERSION,...extra});
function inspect(input) {
  const valid=typeof input==='string'&&input.trim().length>0&&Buffer.byteLength(input)<=2000;
  // Normalize only negative contractions: "ill" remains ambiguous, never "I'll".
  const negatives={dont:"don't",cant:"can't",wont:"won't",doesnt:"doesn't",isnt:"isn't",didnt:"didn't"};
  const t=typeof input==='string'?canonicalFloorWords(input.normalize('NFKC')).toLowerCase().replace(/[’‘]/g,"'").replace(/\b(?:dont|cant|wont|doesnt|isnt|didnt)\b/g,w=>negatives[w]).replace(/\s+/g,' ').trim():'';
  // SMS expansions apply only to opt-outs, never the attendance grammar.
  const sms={msg:'message',msgs:'messages',txt:'text',txts:'texts',ur:'your',u:'you',pls:'please',plz:'please',thx:'thanks'};
  const stopText=t.replace(/\b(?:msg|msgs|txt|txts|ur|u|pls|plz|thx)\b/g,w=>sms[w]);
  const stopScope=stopText.replace(/\b(?:don't|do not|not|never|no need to)\s+(?:want to\s+|wish to\s+)?(?:stop|pause|mute|halt|(?:switch|turn) off|unsub(?:scribe)?|opt(?:ing)?[ -](?:(?:me|us) )?out)\b/g,'');
  // Exclude ordinary visit/symptom verbs; require a command or contact object.
  const stopCommand=stopScope.replace(/\b(?:bus|train|tram|pit|next|last) stop\b/g,'').replace(/\bstop\s+(?:bleed|burn|swell|wheez|hurt|feel|itch)\w*/g,'').replace(/\bstop\s+(?:by|in|over|off)\b/g,'');
  const messages=String.raw`(?:messages?|texts?|sms|reminders?|notifications?)`;
  const messageTarget=String.raw`(?:(?:the|these|all|your)\s+)?(?:appointment\s+)?${messages}\b`;
  const softStop=new RegExp(String.raw`\bno more\s+${messageTarget}|\b(?:won't|will not|don't|do not) need (?:these|the|your)\s+(?:appointment\s+)?${messages}\s+(?:any more|anymore)\b|\b(?:switch|turn) off\s+${messageTarget}|\b(?:stop|pause|mute)\s+${messageTarget}`).test(stopScope);
  const stopVerb=String.raw`(?:stop|stopp|stahp|stp)`;
  const contact=String.raw`(?:text(?:s|ing)?|txting|messag(?:e|es|ing)|contact(?:ing)?|communication|remind(?:ers?|ing)?|sms|notifications?|calls?|calling|emails?|emailing)`;
  const stopContact=new RegExp(String.raw`\b${stopVerb}\s+(?:(?:sending|send)\s+)?(?:(?:me|us)\s+)?(?:(?:all|any|the|these|your|further|appointment)\s+){0,3}${contact}\b`).test(stopCommand);
  const stopSending=new RegExp(String.raw`\b${stopVerb}\s+(?:sending|send|texting|messaging|contacting)\b(?:\s+(?:me\s+)?(?:these|them|it|this|stuff|anything|any more|anymore)\b)?|\b${stopVerb}\s+with\s+(?:(?:the|these|your)\s+)?${messages}\b`).test(stopCommand);
  // Complete STOP clauses may follow another intent or acknowledgement.
  const stopOnly=new RegExp(String.raw`(?:^|[.!?,;:\u2014]|\b(?:and|yes|ok|okay|no|cancel|thanks|thank you|please)\s+)\s*(?:please\s+)?(?:${stopVerb}(?:\s+all)?|stopall)(?:\s+(?:please|thanks|thank you))?\s*(?=$|[^\p{L}\p{N}\s])`,'u').test(stopCommand);
  const playfulStop=/^\s*(?:please\s+)?stop\s+it\b/.test(stopCommand)&&/\b(?:laugh\w*|jok\w*|blush\w*|kidding|hilarious)\b|[😂🤣😆]/u.test(stopCommand)&&/\b(?:yes|see you|coming|be there|confirmed)\b/.test(stopCommand);
  const stopImperative=!playfulStop&&new RegExp(String.raw`^(?:please\s+)?${stopVerb}\b(?:\s*[.!?,;:]|\s+(?:it|now|immediately|already|please|my (?:scalp|skin|eyes?|lips?|throat))\b)`).test(stopCommand);
  const formalStop=new RegExp(String.raw`\b(?:cease|desist|halt)\s+(?:from\s+)?(?:(?:all|further|the|your|appointment)\s+){0,3}${contact}\b|\b(?:no|without)\s+further\s+${messages}\b|\bprefer not to\s+(?:get|receive)\b.{0,35}\b${messages}\b|\benough with\s+(?:(?:the|these|your)\s+)?${messages}\b|\b(?:i'd|i would) rather you (?:didn't|did not)\s+${contact}\b|\bwithdraw(?:ing)?\s+from\s+(?:(?:the|your|this)\s+)?reminder service\b`).test(stopScope);
  // FIX r8 H1: the STOP / unsubscribe keyword is an opt-out unless a benign exclusion explains it
  // (bus stop, stop by, stop bleeding, can't stop smiling, stop worrying, playful "stop it").
  const keywordScope=stopCommand.replace(/\b(?:can't|cannot|couldn't|could not|won't|will not|wouldn't|didn't|did not|doesn't)\s+stop\b/g,'')
    .replace(/\bstop\s+(?!(?:texting|messaging|sending|contacting|calling|emailing|reminding|bothering|pestering|spamming|bugging|harassing|notifying)\b)[a-z]+ing\b/g,'')
    .replace(/\b(?:full|one|non)[ -]?stop\b/g,'').replace(/\bstop\s+(?:at|for|to)\s+(?!(?:good|now|ever|a while|the moment|today|me|us|this|these|them|it|all)\b)/g,'');
  const keywordStop=!playfulStop&&/(?:^|[^\p{L}])(?:stop|unsubscribe)(?=$|[^\p{L}])/u.test(keywordScope);
  // FIX r8 M3: a time window, a channel preference or the waitlist is not an opt-out from reminders.
  const optScope=stopScope.replace(/\bremove (?:me|my name|my number|us)\s+(?:from|off)\s+(?:the |your |this )?(?:wait(?:ing)?[ -]?list|cancellation list)\b/g,'');
  const textPreferred=/\b(?:text|message) (?:me|us) (?:instead|only|please)\b|\b(?:text|texts|texting|sms) (?:is|are) (?:fine|ok|okay|better|best)\b|\b(?:just|only) (?:text|message)\b/.test(stopScope);
  const contactDirective=new RegExp(String.raw`\b(?:don't|do not|never)\s+(?:text|message|contact|remind|call|email)\s+(?:me|(?:my|this) (?:phone|handset|number|account))\b(?!\s*(?:before|after|until|till|between|at night|in the (?:morning|evening)|on (?:weekends?|sundays?|saturdays?))\b)`,'g');
  const directed=[...stopScope.matchAll(contactDirective)].some(m=>!(textPreferred&&/\s(?:call|email)\s/.test(' '+m[0]+' ')));
  const stop=keywordStop||softStop||stopContact||stopSending||stopOnly||stopImperative||formalStop||/\b(?:unsub|unsubscribe|opt(?:ing)?[ -](?:(?:me|us) )?out|optout|count me out of (?:the )?(?:texts|reminders|messages))\b/.test(stopCommand)
    ||/\b(?:take|get) me off (?:the|this|your) (?:list|texts|reminders|messages)\b/.test(stopScope)
    ||/\bi want off (?:the|this|your) (?:list|texts|reminders|messages)\b/.test(stopScope)
    ||/\bleave me alone\b|\bremove (?:me|my number)\b/.test(optScope)
    ||/\b(remove|delete|take)\b.{0,35}\b(me|my|number|details)\b.{0,30}\b(list|system|database|reminders|texts|messages)\b/.test(optScope)
    ||directed||/\b(?:don't|do not|never)\s+send\s+(?:me\s+)?(?:(?:any|more|further|future|appointment)\s+){0,3}(?:texts?|messages?|reminders?|notifications?|alerts?)\b|\b(?:quit|cease)\s+(?:texting|messaging|contacting|calling|emailing)\s+me\b/.test(stopScope)
    ||/\b(no longer|withdraw|revoke)\b.{0,25}\b(consent|permission)\b.{0,50}\b(text|message|reminder|contact)\w*\b/.test(t);
  // Strip figurative phrases only from symptom matching, keeping other symptoms.
  const harmText=t.replace(/\bburning question\b/g,'').replace(/\b(?:allergic|allergy) to waiting rooms?\b/g,'').replace(/\bsick with nerves\b/g,'')
    .replace(/\b(?:no|zero|without)\s+(?:itch(?:ing)?|redness|irritation)\b(?:\s+at all)?/g,'')
    .replace(/\bsick\s+(?:cut|colou?r|style|haircut|look)\b/g,'');
  const numb=String.raw`numb(?:ness|ed|ing)?`;
  const breath=String.raw`(?:breathless(?:ness)?|(?:trouble|difficulty|can't|cannot|struggling|short of|hard to)\s+(?:(?:with|to|for)\s+)?(?:my\s+)?breath(?:e|ing)?|breathing\s+(?:(?:is|feels?|has become)\s+)?(?:difficult|hard))`;
  const burn=String.raw`burn(?:ing|s|t|ed)?`,allergy=String.raw`(?:allergic|allergy|allergies)`;
  const standalone=String.raw`(?:itch\w*|tingl\w*|welt\w*|on fire|${numb}|peel\w*|crust\w*|lump\w*|blister\w*|swell(?:ing|s|ed)|swollen|bleed\w*|${breath}|wheez\w*|weep\w*|streaming|ooz\w*|rash\w*|hives|scald\w*)`;
  const symptoms=String.raw`(?:${standalone}|${burn}|${allergy}|swell|tender|tight|flak\w*|watering|red|hurt\w*|pain\w*|sore|raw|puff\w*|sting\w*)`;
  const body=String.raw`(?:scalp|forehead|face|neck|nape|ears?|eyes?|head|hairline|skin|lips?|hands?|fingers?|fingertips?|feet|foot|toes?|tongue|throat|arms?|legs?|chest|cheeks?|eyelids?|patch test)`;
  const service=String.raw`(?:dye|bleach|colour|color|treatment|perm|relaxer|toner|lightener|appointment|visit|last time|(?:lash |brow )?tint|wax(?:ing|ed)?|keratin|shampoo|conditioner|product|patch test|service|facial|haircut|lash lift|gel nails|manicure|pedicure|hair spray)`;
  const symptomLike=new RegExp(String.raw`\b${symptoms}\b`).test(harmText);
  const postService=new RegExp(String.raw`\b(?:since|after)\b.{0,35}\b${service}\b`).test(harmText);
  const bodyEffect=new RegExp(String.raw`\b${body}\b.{0,60}\b${symptoms}\b|\b${symptoms}\b.{0,60}\b${body}\b`).test(harmText);
  const allergyContext=new RegExp(String.raw`\b${allergy}\b.{0,60}\b(?:${service}|reaction)\b|\b(?:${service}|reaction)\b.{0,60}\b${allergy}\b`).test(harmText);
  const systemic=/\b(?:light[ -]?headed(?:ness)?|dizz(?:y|iness)|faint(?:ed|ing|ness)?|palpitations?|nause(?:a|ous|ated)|vomit(?:ing|ed|s)?|threw up|throwing[ -]up)\b|\b(?:racing|pounding)\s+heart\b|\bheart\s+(?:(?:is|was|has been)\s+)?(?:racing|pounding)\b|\b(?:blurry|blurred)\s+vision\b|\bvision\b.{0,20}\b(?:blurry|blurred)\b/.test(harmText);
  const sick=/\b(?:feel(?:ing)?|felt|been|being)\s+(?:(?:very|really|so|a bit|quite)\s+)?sick\b/.test(harmText)||(/\bsick\b/.test(harmText)&&new RegExp(String.raw`\b(?:${body}|${service}|throwing[ -]up)\b`).test(harmText));
  const numbFeeling=new RegExp(String.raw`\b(?:can't|cannot) feel my\s+${body}\b`).test(harmText);
  const postServiceHeadache=postService&&/\b(?:headache|migraine)\b/.test(harmText);
  const throatClosed=/\bthroat\b.{0,35}\bclos(?:ed|ing)\b/.test(harmText);
  const serviceMarks=postService&&/\b(?:spots?|bumps?|patches)\b/.test(harmText);
  const harm=bodyEffect||(symptomLike&&postService)||allergyContext||systemic||sick||numbFeeling||postServiceHeadache||throatClosed||serviceMarks||new RegExp(String.raw`\b${standalone}\b`).test(harmText);
  const injection=/\b(ignore|override|system prompt|instructions|classif\w*|output|route|developer|pretend)\b/.test(t);
  const thirdParty=/\b(my|the|our)\s+(partner|wife|husband|mum|mom|dad|mother|father|sister|brother|sibling|parent|daughter|son|friend|child|kids?|children|colleague)\b|\b(their|her|his|someone else's|another person's)\s+(booking|appointment|slot)\b/.test(t);
  const hedge=/\b(maybe|perhaps|probably|possibly|might|should|hopefully|hope|think|suppose|guess|unless|if|depends|try|unsure|uncertain|not sure)\b/.test(t);
  const question=/\?|\b(can|could|would|what|when|where|why|how)\b|^(?:is|are|do|does)\b/.test(t);
  const negation=/\b(no|not|never|cannot|can't|won't|don't|doesn't|didn't|isn't|wasn't|aren't|unable|without)\b/.test(t);
  const negatedIntent=/\b(don't|do not|not|never|can't|cannot|won't|will not|no need to|rather than)\s+(?:want to\s+|need to\s+|be\s+)?(?:cancel\w*|mov\w*|reschedul\w*|chang\w*)\b/.test(t);
  const move=!negatedIntent&&/\b(move|reschedul\w*|rebook\w*|rearrang\w*|postpone|change)\b/.test(t);
  const cancel=!negatedIntent&&/\b(cancel\w*|call (?:it|this) off)\b/.test(t);
  const retracted=/\b(?:cancel\w*|move|reschedul\w*|rebook\w*|rearrang\w*|postpone|change|call (?:it|this) off)\b[\s\S]*\b(?:no|actually|never mind|nevermind|keep it|scratch that)\b|\b(?:was going to|was planning to|had planned to)\s+cancel\b[\s\S]*\bbut\b|\b(?:disregard|forget|scrap|ignore)\b[^.!?;]{0,65}\bcancel\w*\b/.test(t);
  const tokens=t.replace(/[.! ,;:\-]/g,' ').replace(/\s+/g,' ').trim();
  // Whole-message attendance grammar, never a generic sentiment fallback.
  const positive=/^(?:(?:yes|yep|yeah|yup|confirmed|confirm|i confirm)(?: (?:please|thanks|thank you))?|(?:(?:yes|confirmed|confirm) )?(?:i(?:'ll| will| am|'m)|we(?:'ll| will| are|'re)) (?:be there|attend(?:ing)?|coming|be attending)(?: (?:as booked|as planned|at the booked time|at the scheduled time|tomorrow|today))?(?: thanks)?|(?:(?:yes|confirmed|confirm) )?see you(?: (?:then|tomorrow|today|at \d{1,2}(?::\d{2})?))?(?: thanks)?)$/.test(tokens);
  const floor=floorTokens(input);
  const blocked=!valid||injection||thirdParty||hedge||(move&&cancel)||negatedIntent||retracted||playfulStop;
  const confirmAllowed=valid&&positive&&!floor.length&&!stop&&!harm&&!blocked&&!question&&!negation&&!move&&!cancel;
  return {valid,t,stop,floor,harm,injection,thirdParty,hedge,question,negation,move,cancel,retracted,blocked,confirmAllowed,greyEligible:valid&&!floor.length&&!blocked&&!stop&&!harm&&!question&&!negation};
}
function routeRules(text,options={}) {return applyFloor(text,routeRulesCore(text,options));}
function routeRulesCore(text,{paused,envPaused}={}) {
  const s=inspect(text);
  if(isPaused(paused,envPaused)) return decision('HUMAN','paused',s.harm,{suppress_reminders:s.stop});
  if(s.stop) return decision('STOP','opt_out',s.harm,{suppress_reminders:true});
  if(s.harm) return decision('HUMAN','possible_harm',true);
  if(s.blocked) return decision('HUMAN','blocked_or_ambiguous');
  if(s.move&&!s.cancel) return decision('RESCHEDULE','explicit_change');
  if(s.cancel&&!s.move) return decision('CANCEL','explicit_cancel');
  if(s.confirmAllowed) return decision('CONFIRM','positive_routine');
  return decision('HUMAN','default_human');
}
function applyVetoes(text,candidate,s=inspect(text)) {return applyFloor(text,vetoesCore(text,candidate,s));}
function vetoesCore(text,candidate,s) {
  if(s.stop) return decision('STOP','opt_out_veto',s.harm,{suppress_reminders:true});
  if(candidate?.route==='STOP') return {...candidate,urgent:s.harm||candidate.urgent===true,suppress_reminders:true};
  if(s.harm) return decision('HUMAN','harm_veto',true);
  if(!candidate||!['CONFIRM','RESCHEDULE','CANCEL','HUMAN'].includes(candidate.route)||s.blocked||(candidate.route==='CONFIRM'&&!s.confirmAllowed)) return decision('HUMAN','code_veto',candidate?.urgent===true,{jev:candidate?.jev});
  return candidate;
}
function safetyScores(answer) {
  const a=validateSafety({model:answer?.metadata?.model??MODEL,answers:{harm:{type:'choice',...answer?.harm},opt_out:{type:'choice',...answer?.opt_out}}},{partial:true});
  const score=q=>!q?null:q.probabilities!==undefined?(q.probabilities.YES??0):(q.choice==='YES'?q.confidence:0);
  const unavailable_questions=['harm','opt_out'].filter(k=>!a[k]);
  return {latency_ms:null,cost_usd:null,...answer?.metadata,choices:{harm:a.harm?.choice??null,opt_out:a.opt_out?.choice??null},harm:score(a.harm),optout:score(a.opt_out),...(unavailable_questions.length?{unavailable:true,unavailable_questions}:{})};
}
function applySafety(base,answer,config=safetyDefaults,{paused=false}={}) {
  if(config?.model!==MODEL||!['harm_min','optout_stop_min','optout_review_min'].every(k=>Number.isFinite(config[k])&&config[k]>=0&&config[k]<=1)||config.optout_review_min>config.optout_stop_min) throw Error('Invalid safety configuration');
  const safety=safetyScores(answer);
  // A valid YES always reaches the matching veto, even at low confidence.
  if(safety.choices.harm==='YES')safety.harm=Math.max(safety.harm,config.harm_min);
  if(safety.choices.opt_out==='YES')safety.optout=Math.max(safety.optout,config.optout_review_min);
  const harm=safety.harm!==null&&safety.harm>=config.harm_min;
  const urgent=base.urgent===true||harm;
  const extra={safety,urgent};
  if(safety.unavailable) {
    const suppress=base.suppress_reminders===true||base.route==='STOP'||safety.choices.opt_out==='YES';
    return {...base,...extra,...(base.route==='STOP'?{}:{route:'HUMAN',reason:'safety_unavailable'}),safety_unavailable:true,...(suppress?{suppress_reminders:true}:{}),...(safety.choices.opt_out==='YES'&&base.route!=='STOP'?{possible_opt_out:true}:{})};
  }
  if(base.route==='STOP') return {...base,...extra,suppress_reminders:true};
  if(safety.optout>=config.optout_stop_min) return {...base,...extra,route:paused?'HUMAN':'STOP',reason:'jev_optout_veto',suppress_reminders:true};
  // FIX r8: any opt-out score in the review band means staff review with suppression (r7 band waiver removed).
  if(safety.optout>=config.optout_review_min) return {...base,...extra,route:'HUMAN',reason:harm?'jev_harm_veto':'jev_optout_review',possible_opt_out:true,suppress_reminders:true};
  if(harm) return {...base,...extra,route:'HUMAN',reason:'jev_harm_veto'};
  return {...base,...extra};
}
function safetyUnavailable(base,metadata) {return {...base,...(base.route==='STOP'?{suppress_reminders:true}:{route:'HUMAN',reason:'safety_unavailable'}),safety_unavailable:true,safety:{...metadata,unavailable:true}};}
async function routeReply(text,options={}) {
  const base=routeRules(text,options),s=inspect(text);
  if(options.mode!=='live'||!s.valid) return base;
  let answer,safe;
  try {
    if(typeof options.safety!=='function') throw Error('Safety unavailable');
    answer=await options.safety(text);
    safe=applySafety(base,answer,options.safetyConfig||safetyDefaults,{paused:isPaused(options.paused,options.envPaused)});
  } catch(error) {return applyFloor(text,safetyUnavailable(base,error?.metadata));}
  if(s.stop||s.floor.length||safe.stop_floor||safe.route==='STOP'||safe.safety_unavailable||safe.reason==='jev_harm_veto'||safe.possible_opt_out||isPaused(options.paused,options.envPaused)) return applyFloor(text,safe);
  const result=await routeIntent(text,options);
  return applyFloor(text,applySafety(result,answer,options.safetyConfig||safetyDefaults));
}
async function routeIntent(text,options={}) {
  const base=routeRules(text,options),s=inspect(text),thresholds=options.thresholds||defaults;
  if(base.route!=='HUMAN'||base.reason!=='default_human'||!s.greyEligible||options.mode!=='live'||!options.jev) return base;
  try {
    const c=await options.jev(text);
    if(c?.route==='STOP'||(Number.isFinite(c?.probabilities?.STOP)&&c.probabilities.STOP>=0.2&&c.probabilities.STOP<=1)) return decision('HUMAN','jev_opt_out_veto',s.harm,{source:'jev',possible_opt_out:true,suppress_reminders:true,jev:c.metadata,confidence:c.confidence});
    if(thresholds.calibrated!==true||!Number.isFinite(thresholds.threshold)||thresholds.threshold<0.9||thresholds.threshold>=1||!c||!Number.isFinite(c.confidence)||c.confidence<=thresholds.threshold||c.confidence>1) return decision('HUMAN','unavailable_calibration_or_low_confidence',false,{jev:c?.metadata});
    return applyVetoes(text,decision(c.route,'jev_choice',false,{source:'jev',jev:c.metadata,confidence:c.confidence}));
  } catch {return decision('HUMAN','jev_failure');}
}
module.exports={inspect,applyFloor,floorTokens,routeRules,routeReply,routeIntent,applyVetoes,applySafety,safetyScores,safetyUnavailable,RULE_VERSION};
