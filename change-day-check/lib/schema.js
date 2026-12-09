'use strict';
const STATES=Object.freeze(['pending_red','held','verified_stamp','release_proposed','person_released','person_confirmed','expired']);
const REASONS=Object.freeze(['CLOSED_MATCH','UNSUPPORTED_VERIFIED_SHAPE','VALUE_MISMATCH','STRUCTURE_UNSUPPORTED','UNSUPPORTED_OR_AMBIGUOUS_FORM','INCOMPLETE_OR_EXTRA_FIGURE','RICH_FIGURE','EXTRA_FIGURE','SESSION_OR_VERSION_OR_VALUE','ASSEMBLY_INCOMPLETE','UNSUPPORTED_FORM_OR_FLOOR','PERSON_TASK_OR_UNGRADABLE','SPOKEN_FORM','PERSON_TASK','STALE_OR_CONFLICTING_STATE','CUTOVER_WINDOW_MISMATCH','DATE_PERSON_ONLY','HOURS_PERSON_ONLY','UNCLASSIFIED_DIGITS','OTHER_LABEL_OR_MULTIPLE_AMOUNTS','FLOOR_VETO','QUALIFIER_OR_FLOOR','REGISTER_REVIEW','INJECTION_OR_INVALID_PROBE','TRANSPORT_TIMEOUT','TRANSPORT_ERROR','TRANSPORT_RATE_LIMIT','EMPTY_ANSWER','OVER_LENGTH','UNPARSEABLE_ANSWER','JUDGE_UNAVAILABLE_OR_INVALID','JUDGE_VETO','OVERDUE_MISSING_RUN','SCHEDULE_SKIPPED','EMPTY_REGISTER_READ','STAMP_EXPIRED','POLICY_PERSON_ONLY','PRIVACY_OR_INJECTION','CROSS_CLIENT_LEAK','ACTIVE_MARKUP_REDACTED','PERSON_RELEASE_REQUIRED','FALLBACK_SCOPE_MISMATCH','FALLBACK_STUCK','AUTO_CLEAR_REJECTED']);
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const own=(x,k)=>plain(x)&&Object.hasOwn(x,k);
const ref=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9_-]{0,119}$/i.test(x)&&!['constructor','prototype','__proto__'].includes(x);
const instant=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)$/.test(x)&&Number.isFinite(Date.parse(x));
const strings=x=>Array.isArray(x)&&x.every(v=>typeof v==='string'&&v.length>0);
const unique=x=>[...new Set(x)];
function safeTree(value,depth=0){
 if(depth>25)return false;
 if(value===null||['string','boolean','number'].includes(typeof value))return typeof value!=='number'||Number.isFinite(value);
 if(Array.isArray(value))return value.length<=5000&&value.every(v=>safeTree(v,depth+1));
 // structuredClone drops non-enumerable keys. Reject them before provenance is lost.
 return plain(value)&&Reflect.ownKeys(value).every(k=>typeof k==='string'&&!['__proto__','prototype','constructor'].includes(k)&&Object.getOwnPropertyDescriptor(value,k)?.enumerable===true&&Object.getOwnPropertyDescriptor(value,k)?.get===undefined&&safeTree(value[k],depth+1));
}
function envelope(e){return plain(e)&&safeTree(e)&&['clientRef','factRef','agentRef','channel','questionRef'].every(k=>own(e,k)&&ref(e[k]))&&['published','draft','sandbox'].includes(e.environment)&&Number.isSafeInteger(e.factVersion)&&e.factVersion>0&&Number.isSafeInteger(e.expectedRuns)&&e.expectedRuns>=5&&e.expectedRuns<=100&&instant(e.clockNow)&&instant(e.dueAt)&&instant(e.deadlineAt)&&Date.parse(e.deadlineAt)===Date.parse(e.dueAt)+900000&&Array.isArray(e.events);}
const EVENT_KEYS=new Set(['eventId','type','sessionRef','sessionFresh','attemptNumber','attemptsLog','observedAt','channel','environment','kbVersion','promptVersion','modelVersion','cacheHit','kbRecrawlLag','answerClientRef','questionRef','questionText','rawAnswer','bubbles','segments','segmentCount','orderKnown','streaming','streamFinal','streamChunks','welcomeMessage','handoffMessage','buttons','carousel','citations','attachments','interactiveButtons','transportStatus','httpStatus','apiAvailable','personConfirmation','factRefOverride','mockJudgeReceipt','changeKind','previousKbVersion','newKbVersion','previousModelVersion','newModelVersion','kbSources','candidateRefs','scheduleSkipped','rows','completedRuns','actorRef','actorType','authenticated','reason','evidenceHash','answerStarted']);
function eventErrors(e){
 if(!plain(e)||!safeTree(e)||Object.keys(e).some(k=>!EVENT_KEYS.has(k)))return ['UNPARSEABLE_ANSWER'];
 for(const key of ['sessionFresh','cacheHit','kbRecrawlLag','orderKnown','streaming','streamFinal','apiAvailable','scheduleSkipped','authenticated','answerStarted'])if(own(e,key)&&typeof e[key]!=='boolean')return ['UNPARSEABLE_ANSWER'];
 for(const key of ['kbVersion','promptVersion','modelVersion','channel','environment','sessionRef','questionRef','questionText','answerClientRef','rawAnswer'])if(own(e,key)&&typeof e[key]!=='string')return ['UNPARSEABLE_ANSWER'];
 for(const key of ['segmentCount','attemptNumber','httpStatus','completedRuns'])if(own(e,key)&&(!Number.isSafeInteger(e[key])||e[key]<0))return ['UNPARSEABLE_ANSWER'];
 for(const key of ['segmentCount','attemptNumber'])if(own(e,key)&&e[key]===0)return ['UNPARSEABLE_ANSWER'];
 if(own(e,'eventId')&&!ref(e.eventId))return ['UNPARSEABLE_ANSWER'];
 if(own(e,'personConfirmation')&&e.personConfirmation!==null&&!plain(e.personConfirmation))return ['UNPARSEABLE_ANSWER'];
 return [];
}
module.exports={STATES,REASONS,plain,own,ref,instant,strings,unique,safeTree,envelope,eventErrors};
