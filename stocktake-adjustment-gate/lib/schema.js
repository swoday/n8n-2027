'use strict';
const N=require('./normalise'),A=require('./audit'),channels=require('./channels');
const defaultConfig={catalogue:require('../config/catalogue.json'),contract:require('../config/contract.json'),gate:require('../config/gate.json'),reasons:require('../config/reasons.json')};
const pinnedConfigDigest='a15edf8f61bfcf51c74508ccd2b80b53f332eb4fcc43a0e75fbd83071f43d8eb';
const collections=['scope','snapshots','counts','movements','recounts','previousAdjustments','roles'];
const itemFields=['handle','option1','option2','option3','location'];
const required={envelope:['schemaVersion','channel',...collections,'note','memo','Other'],item:itemFields,snapshots:['item','qty','unit','at'],counts:['countId','item','qty','unit','at','applied','countReason','note','memo','Other'],movements:['movementId','item','qty','unit','at','direction'],recounts:['countId','item','qty','unit','at','recounter','note','memo','Other'],previousAdjustments:['adjustmentId','countId','item','qty','unit','at','direction'],roles:['countId','counter','approver','poster']};
const submitted=new Set(['status','approval','approvalStatus','waiver','override','output','codeWritten']);
const stock=new Set(['snapshots','counts','movements','recounts','previousAdjustments']);
function configValid(config){try{return N.object(config)&&A.digest(config)===pinnedConfigDigest&&A.canonical(channels.list())===A.canonical(config.contract.channels);}catch{return false;}}
function itemKey(v){return N.object(v)&&itemFields.every(k=>typeof N.get(v,k)==='string')?JSON.stringify(itemFields.map(k=>v[k])):null;}
function validate(input,config){const reasons=[],add=r=>reasons.push(r),validPaths={root:N.object(input),config:configValid(config),lists:{},expected:new Map()};if(!validPaths.root)return {validPaths,reasons:['INPUT_INVALID']};if(!validPaths.config)add('CONFIG_INVALID');
 const catalogue=new Map();if(validPaths.config)for(const row of config.catalogue.items)catalogue.set(itemKey(row),row.unit);
 function walk(v,context,depth=0){if(depth>8){add('FIELD_INVALID');return;}if(v===null||typeof v!=='object')return;if(Array.isArray(v)){for(const child of v.slice(0,501))walk(child,context,depth+1);return;}const allowed=new Set(N.own(required,context)?required[context]:[]);if(stock.has(context)){allowed.add('title');allowed.add('binName');}for(const key of Object.keys(v)){if(submitted.has(key))add('SUBMITTED_DECISION');else if(!allowed.has(key))add('UNKNOWN_KEY');const child=context==='envelope'&&collections.includes(key)?key==='scope'?'item':key:key==='item'&&stock.has(context)?'item':'unknown';walk(v[key],child,depth+1);}}
 walk(input,'envelope');
 // This size check adds a hold after key traversal; canonicalisation and receipt
 // hashing still process the full input and are not bounded by the 1 MB limit.
 // No ambient clock or external state.
 try{if(N.utf8Length(A.canonical(input))>1048576)add('FIELD_INVALID');}catch{add('FIELD_INVALID');}
 if(N.get(input,'schemaVersion')!=='STOCKTAKE_V1')add('FIELD_INVALID');if(!channels.list().includes(N.get(input,'channel')))add('UNKNOWN_CHANNEL');
 function text(row){let valid=true;for(const k of ['note','memo','Other']){const v=N.get(row,k);if(!N.own(row,k)||v!==null&&typeof v!=='string'){add('FIELD_INVALID');valid=false;}else if(!N.blank(v)){add('FREE_TEXT');valid=false;}}return valid;}
 text(input);
 function item(v){if(!N.object(v)){add('ITEM_INVALID');return {key:null,known:false};}const key=itemKey(v);if(key===null)add('FIELD_INVALID');else if(validPaths.config&&!catalogue.has(key))add('UNKNOWN_IDENTIFIER');return {key,known:catalogue.has(key),value:v,catalogueUnit:catalogue.get(key)};}
 for(const name of collections){const rows=N.get(input,name);if(!Array.isArray(rows)||name==='scope'&&rows.length===0){add('COLLECTION_INVALID');validPaths.lists[name]=null;continue;}if(rows.length>500)add('COLLECTION_INVALID');validPaths.lists[name]=Array.from(rows.slice(0,500),row=>{if(name==='scope')return {item:item(row)};if(!N.object(row)){add('FIELD_INVALID');return null;}const d={row,ok:true};const flag=(k,valid,code)=>{d[k]=valid;if(!valid){add(code);d.ok=false;}};
  if(name!=='roles'){
   d.item=item(N.get(row,'item'));if(!d.item.key||!d.item.known)d.ok=false;
   flag('qty',N.integer(N.get(row,'qty')),'QTY_INVALID');flag('unit',['EA','PACK'].includes(N.get(row,'unit')),'UNIT_INVALID');d.time=N.timestamp(N.get(row,'at'));flag('at',d.time!==null,'TIME_INVALID');
   if(d.item.known&&d.unit&&row.unit!==d.item.catalogueUnit)add('UNIT_MISMATCH');
   if(name==='counts'||name==='recounts')if(!text(row))d.ok=false;
   for(const key of ['title','binName'])if(N.own(row,key)&&typeof row[key]!=='string'){add('FIELD_INVALID');d.ok=false;}
   if(name==='movements'||name==='previousAdjustments')flag('direction',['IN','OUT'].includes(N.get(row,'direction')),'FIELD_INVALID');
  }
  for(const key of ['countId','movementId','adjustmentId'])if(required[name].includes(key))flag(key,N.id(N.get(row,key))!==null,'ID_INVALID');
  if(name==='counts'){if(N.get(row,'applied')==='APPLIED')add('ALREADY_APPLIED');else if(N.get(row,'applied')!=='NOT_APPLIED')add('APPLIED_STATE_INVALID');flag('countReason',['NONE','COUNT_VARIANCE','DAMAGE','LOSS'].includes(N.get(row,'countReason')),'FIELD_INVALID');}
  for(const key of name==='roles'?['counter','approver']:name==='recounts'?['recounter']:[]){d[key]=N.role(N.get(row,key));if(d[key]===null){add('ROLE_INVALID');d.ok=false;}}
  if(name==='roles'){d.poster=null;if(!N.own(row,'poster')){add('FIELD_INVALID');d.ok=false;}else if(row.poster!==null){d.poster=N.role(row.poster);if(d.poster===null){add('ROLE_INVALID');d.ok=false;}}}
  const allowed=new Set(required[name]);if(stock.has(name)){allowed.add('title');allowed.add('binName');}if(Object.keys(row).some(k=>!allowed.has(k)))d.ok=false;
  if(d.item&&d.item.value&&Object.keys(d.item.value).some(k=>!itemFields.includes(k)))d.ok=false;
  return d;
 });}
 return {validPaths,reasons:[...new Set(reasons)].sort()};}
// Validate key uniqueness before using JSON.parse, including decoded key spellings.
function parse(text){if(typeof text!=='string'||text.length>16777216)throw Error('JSON input');let i=0;const space=()=>{while(/\s/.test(text[i]||'')&&i<text.length)i++;};function string(){const start=i++;for(;i<text.length;i++){if(text[i]==='\\'){i++;continue;}if(text[i]==='"'){i++;return JSON.parse(text.slice(start,i));}}throw Error('JSON string');}
 function value(depth){if(depth>64)throw Error('JSON depth');space();if(text[i]==='{'){i++;space();const keys=new Set();if(text[i]==='}'){i++;return;}while(i<text.length){space();if(text[i]!=='"')throw Error('JSON key');const k=string();if(keys.has(k))throw Error('Duplicate JSON key');keys.add(k);space();if(text[i++]!==':')throw Error('JSON colon');value(depth+1);space();if(text[i]==='}'){i++;return;}if(text[i++]!==',')throw Error('JSON comma');}throw Error('JSON object');}if(text[i]==='['){i++;space();if(text[i]===']'){i++;return;}while(i<text.length){value(depth+1);space();if(text[i]===']'){i++;return;}if(text[i++]!==',')throw Error('JSON comma');}throw Error('JSON array');}if(text[i]==='"'){string();return;}const start=i;while(i<text.length&&!/[\s,}\]]/.test(text[i]))i++;if(start===i)throw Error('JSON value');JSON.parse(text.slice(start,i));}
 value(0);space();if(i!==text.length)throw Error('JSON suffix');return JSON.parse(text);}
module.exports={validate,parse,configValid,defaultConfig,pinnedConfigDigest,itemKey,itemFields,collections,required};
