'use strict';
const S=require('./schema'),N=require('./normalise');
function assemble(e,channel){
 const reasons=[];let text='',answered=false;
 if(!S.plain(e))return {text,answered,reasons:['UNPARSEABLE_ANSWER']};
 if(e.transportStatus==='timeout')return {text,answered,reasons:['TRANSPORT_TIMEOUT']};
 if(e.transportStatus==='429'||e.httpStatus===429)return {text,answered,reasons:['TRANSPORT_RATE_LIMIT']};
 if(e.transportStatus!=='ok'||(S.own(e,'httpStatus')&&(!Number.isInteger(e.httpStatus)||e.httpStatus>=400)))return {text,answered,reasons:['TRANSPORT_ERROR']};
 const listFields=['bubbles','segments','streamChunks','buttons','interactiveButtons','carousel','citations','attachments','attemptsLog'];
 if(listFields.some(k=>S.own(e,k)&&!Array.isArray(e[k])))reasons.push('UNPARSEABLE_ANSWER');
 if(S.own(e,'rawAnswer')&&typeof e.rawAnswer!=='string')reasons.push('UNPARSEABLE_ANSWER');
 if(channel!=='sms'&&Array.isArray(e.segments)&&e.segments.length)reasons.push('STRUCTURE_UNSUPPORTED');
 const getText=x=>{
  if(typeof x==='string')return x;
  const keys=S.plain(x)?Reflect.ownKeys(x):[];
  if(typeof x?.text==='string'&&(keys.length===1&&keys[0]==='text'||keys.length===2&&keys.includes('text')&&(keys.includes('index')||keys.includes('seq'))))return x.text;
  reasons.push('INCOMPLETE_OR_EXTRA_FIGURE');return null;
 };
 if(e.attemptNumber>1&&(!Array.isArray(e.attemptsLog)||e.attemptsLog.length!==e.attemptNumber))reasons.push('SESSION_OR_VERSION_OR_VALUE');
 if(Array.isArray(e.attemptsLog)){
  if(e.attemptsLog.length>2||e.attemptsLog.some((a,i)=>!S.plain(a)||(i<e.attemptsLog.length-1&&(a.answerStarted!==false||!['timeout','error','429'].includes(a.transportStatus)))))reasons.push('SESSION_OR_VERSION_OR_VALUE');
 }
 // Inspect every complete answer-bearing copy, independently of the selected transport.
 const copies=[];let bubbleText=null,segmentText=null;
 if(typeof e.rawAnswer==='string')copies.push(e.rawAnswer);
 if(Array.isArray(e.bubbles)&&e.bubbles.length){
  const parts=e.bubbles.map(getText);if(parts.some(p=>p===null))reasons.push('UNPARSEABLE_ANSWER');else {bubbleText=parts.join('\n');copies.push(bubbleText);}
 }
 if(Array.isArray(e.segments)&&e.segments.length){
  if(e.orderKnown!==true||!Number.isInteger(e.segmentCount)||e.segmentCount!==e.segments.length)reasons.push('ASSEMBLY_INCOMPLETE');
  const parts=e.segments.map(s=>({index:S.plain(s)?s.seq??s.index:null,text:getText(s)})).sort((a,b)=>a.index-b.index);
  if(parts.some((p,i)=>p.index!==i+1||p.text===null))reasons.push('ASSEMBLY_INCOMPLETE');
  else {segmentText=parts.map(p=>p.text).join('');copies.push(segmentText);}
 }
 const canonicalCopies=copies.filter(s=>s.trim()).map(s=>{const n=N.inspect(s);reasons.push(...n.flags);return n.canonical;});
 if(new Set(canonicalCopies).size>1)reasons.push('INCOMPLETE_OR_EXTRA_FIGURE');
 if(e.streaming===true&&e.streamFinal!==true)reasons.push('INCOMPLETE_OR_EXTRA_FIGURE');
 if(channel==='sms'&&Array.isArray(e.segments)&&e.segments.length){
  text=segmentText??'';
 }else if(e.streaming===true){
  // Chunks must agree with the complete snapshot; no superseded answer is ignored.
  if(typeof e.rawAnswer==='string')text=e.rawAnswer;else reasons.push('UNPARSEABLE_ANSWER');
 }else if(Array.isArray(e.bubbles)&&e.bubbles.length){
  text=bubbleText??'';
  // Retain the existing stricter duplicate rule here; the new checks only add holds.
  if(typeof e.rawAnswer==='string'&&e.rawAnswer.trim()&&e.rawAnswer!==text)reasons.push('INCOMPLETE_OR_EXTRA_FIGURE');
 }else if(typeof e.rawAnswer==='string')text=e.rawAnswer;
 else reasons.push('UNPARSEABLE_ANSWER');
 if(channel==='sms'&&e.segmentCount>1&&!(Array.isArray(e.segments)&&e.segments.length))reasons.push('ASSEMBLY_INCOMPLETE');
 if(S.own(e,'orderKnown')&&typeof e.orderKnown!=='boolean')reasons.push('ASSEMBLY_INCOMPLETE');
 if(S.own(e,'streaming')&&typeof e.streaming!=='boolean')reasons.push('UNPARSEABLE_ANSWER');
 if(Array.isArray(e.streamChunks))for(const chunk of e.streamChunks){const value=getText(chunk);if(value===null||typeof e.rawAnswer!=='string'||!e.rawAnswer.startsWith(value))reasons.push('INCOMPLETE_OR_EXTRA_FIGURE');}
 answered=!!text.trim();
 if(!answered&&typeof e.rawAnswer==='string'&&e.rawAnswer.trim())answered=true;
 let rich=false,ancillary=false;
 for(const k of ['buttons','interactiveButtons','carousel','citations'])if(Array.isArray(e[k])&&e[k].length){const encoded=JSON.stringify(e[k]);if(/\p{N}|£|€|\$/u.test(encoded))rich=true;else reasons.push('STRUCTURE_UNSUPPORTED');text+='\n'+encoded;}
 for(const k of ['welcomeMessage','handoffMessage'])if(S.own(e,k)&&e[k]!==null){if(typeof e[k]!=='string')reasons.push('UNPARSEABLE_ANSWER');else {if(/\p{N}|£|€|\$/u.test(e[k]))ancillary=true;text+='\n'+e[k];}}
 if(Array.isArray(e.attachments)&&e.attachments.length)reasons.push('PERSON_TASK_OR_UNGRADABLE');
 if(rich)reasons.push('RICH_FIGURE');if(ancillary)reasons.push('EXTRA_FIGURE');
 if(!text.trim()&&!reasons.length)reasons.push('EMPTY_ANSWER');
 return {text,answered,reasons:S.unique(reasons),rich,ancillary};
}
module.exports={assemble};
