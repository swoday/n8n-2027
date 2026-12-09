'use strict';
const fields=require('../config/document-fields.json');
const currencyCodes=require('../config/currency-codes.json'),D=require('./decimal');
const FALLBACK='Please review the attached statement and contact the finance team with any questions.';
const coverTemplates=Object.freeze(require('../config/cover-templates.json'));
function norm(s){const confusables={'а':'a','е':'e','і':'i','р':'p','ѕ':'s','т':'t','ԁ':'d','ո':'n','ο':'o','ρ':'p','υ':'u','α':'a'};return String(s).normalize('NFKC').normalize('NFD').replace(/\p{M}|\p{Cf}/gu,'').toLowerCase().replace(/[аеірѕтԁոορυα]/gu,c=>confusables[c]);}
function bankText(s){const t=norm(s),compact=t.replace(/[^\p{L}\p{Nd}]/gu,'');if(/\p{Nd}{8,}/u.test(compact)||/vfpsha256/i.test(compact))return true;
 // Preserve the original word boundary while testing every separator-free
 // candidate, including overlapping candidates after ordinary prose.
 const offsets=[];let offset=0;for(const char of t){if(/[\p{L}\p{Nd}]/u.test(char))for(let i=0;i<char.length;i++)offsets.push(offset+i);offset+=char.length;}
 for(const match of compact.matchAll(/(?=([a-z]{2}\d{2}[a-z0-9]{10,30}))/giu)){const at=offsets[match.index];if(at===0||!/[\p{L}\p{Nd}]/u.test(t[at-1]))return true;}return false;
}
function bankInput(x,policy={}){policy=policy||{};if(!x||typeof x!=='object')return false;for(const [k,v]of Object.entries(x)){if((policy.bankDetailScan?.rejectKeys||['iban','accountNumber','sortCode','bankAccount','swift','bic','bankDetails']).some(a=>a.toLowerCase()===k.toLowerCase()))return true;if(v&&typeof v==='object'&&bankInput(v,policy))return true;
 // Financial, date and opaque reference fields have their own strict schemas.
 if(typeof v==='string'&&['description','reasonCode','note','filename','comment','coverCandidate','displayName','email','text','subject'].includes(k)&&bankText(v))return true;
 }return false;}
function formula(text){return /^[\s\p{Cc}\p{Cf}]*[=+@\-−]/u.test(String(text).normalize('NFKC'));}
function cover(text){const n=norm(text||''),words=n.replace(/[^\p{L}]+/gu,'').replace(/(.)\1+/g,'$1');const currency=currencyCodes.some(code=>new RegExp('(?:^|[^a-z])'+code.toLowerCase().split('').join('[^a-z]*')+'(?:$|[^a-z])').test(n));const bad=typeof text!=='string'||!text||text.length>2000||!([FALLBACK,...coverTemplates].includes(text))||/[\p{N}\p{Sc}]/u.test(String(text)+n)||currency||/(?:paid|sent|transferred|payed|paymentcomplete)/.test(n.replace(/[^\p{L}]+/gu,''))||/(?:paid|sent|transfered)/.test(words)||bankText(text)||formula(text);return {text:bad?FALLBACK:text,replaced:bad};}
function typedReference(x){const doc=/^(?:STM|INV|CRN)-(PL-[A-Za-z0-9-]+)-(\d{4}-\d{2})$/.exec(x);return doc?!bankText(doc[1]):/^(?:PL|CT|CL)-[A-Za-z0-9-]+$/.test(x)&&!bankText(x);}
function egress(type,payload){const spec=fields[type];if(!spec||!payload||typeof payload!=='object')throw Error('CROSS_DOCUMENT_LEAK');for(const k of Object.keys(payload))if(!spec.fields.includes(k))throw Error('CROSS_DOCUMENT_LEAK');
 function walk(x,key=''){if(typeof x==='string'){
  const financial=['lineMinorStrings','totalMinorString','amount'].includes(key),typedDate=['dueDate','periodRef'].includes(key)&&/^\d{4}-\d{2}(?:-\d{2})?$/.test(x),typedRef=['ref','placementRef','contractorRef','clientRef','documentRef'].includes(key)&&typedReference(x),typedHash=['artifactHash','refs','hashes','refHash'].includes(key)&&/^[a-f0-9]{64}$/.test(x);
  if(financial&&!/^-?\d+$/.test(x))throw Error('FORMULA_INJECTION');
  if(!financial&&!typedDate&&!typedRef&&!typedHash&&bankText(x))throw Error('BANK_DETAIL_REJECTED');if(!financial&&formula(x))throw Error('FORMULA_INJECTION');}
 else if(Array.isArray(x))for(const v of x)walk(v,key);else if(x&&typeof x==='object')for(const [k,v]of Object.entries(x)){if(!spec.fields.includes(k)&&!spec.lineFields?.includes(k))throw Error('CROSS_DOCUMENT_LEAK');walk(v,k);}}
 walk(payload);return payload;
}
function paused(policy,env=process.env,capability){try{
 if(!policy?.policyVersion||!policy.iso4217?.tableVersion||!policy.iso4217.minorUnits||!Object.keys(policy.iso4217.minorUnits).length||Object.entries(policy.iso4217.minorUnits).some(([k,v])=>!/^[A-Z]{3}$/.test(k)||!Number.isInteger(v)||v<0||v>6))return true;
 if(policy.rounding?.mode!=='ROUND_HALF_UP'||policy.rounding?.order!=='per_line_then_sum'||!policy.provider?.sourceId||!Number.isInteger(policy.provider.minDecimalPlaces)||policy.provider.minDecimalPlaces<4||!Number.isFinite(policy.provider.maxQuoteAgeHours)||policy.provider.maxQuoteAgeHours<=0)return true;
 if(!Array.isArray(policy.secondSource?.sources)||!policy.secondSource.sources.length||policy.secondSource.sources.some(s=>!s.sourceId||!Array.isArray(s.coverage)||s.sourceId===policy.provider.sourceId)||D.cmp(D.parse(policy.secondSource.bandMaxRelativeDeviation),D.rational(0))<0||D.cmp(D.parse(policy.secondSource.bandMaxRelativeDeviation),D.rational(1))>0)return true;
 if(!Array.isArray(policy.calendars?.TARGET)||!Array.isArray(policy.sanctions?.closedCountryList)||!Array.isArray(policy.sanctions?.closedRegionList)||!Array.isArray(policy.approvers?.identities)||!policy.approvers.identities.length||!Array.isArray(policy.approvers.allowListedApprovers)||!policy.slack?.workspaceId||!policy.slack.appId||!Number.isSafeInteger(policy.slack.maxTimestampAgeSeconds)||policy.slack.maxTimestampAgeSeconds<=0||D.cmp(D.parse(policy.variance?.threshold),D.parse('0.25'))!==0)return true;
 if(env.PAYRUN_PAUSED!=='false')return true;if(capability&&env['PAYRUN_'+capability.toUpperCase()+'_ENABLED']!==undefined&&env['PAYRUN_'+capability.toUpperCase()+'_ENABLED']!=='true')return true;return false;
 }catch{return true;}}
module.exports={norm,bankText,bankInput,formula,cover,egress,paused,FALLBACK};
