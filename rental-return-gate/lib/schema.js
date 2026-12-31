'use strict';
const N=require('./normalise'),D=require('./dates'),channels=require('./channels'),inputSchema=require('../SCHEMA.json');
const defaultConfig={gate:require('../config/gate.json'),requirements:require('../config/requirements.json'),reasons:require('../config/reasons.json'),'free-text':require('../config/free-text.json')};
const feeds=['rentals','returns','inspections','services','assets','staff','previousReleases'];
const primary={rentals:'rentalId',returns:'returnId',inspections:'inspectionId',services:'serviceId',assets:'assetId',staff:'staffId',previousReleases:'releaseId'};
const assertions=new Set(['status','release','approval','approved','waiver','override']);
const resolve=s=>s&&N.own(s,'$ref')?N.get(inputSchema.$defs,s.$ref.slice(8)):s;
function stable(v){N.bounded(v);function part(x){return x&&typeof x==='object'?Array.isArray(x)?'['+x.map(part).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+part(x[k])).join(',')+'}':JSON.stringify(x);}return part(v);}
function configValid(config){try{
 if(!N.object(config)||Object.keys(config).sort().join(',')!==Object.keys(defaultConfig).sort().join(','))return false;
 for(const k of ['gate','reasons','free-text'])if(stable(config[k])!==stable(defaultConfig[k]))return false;
 const q=N.get(config,'requirements'),base=defaultConfig.requirements;
 if(!N.object(q)||Object.keys(q).sort().join(',')!==Object.keys(base).sort().join(','))return false;
 for(const k of Object.keys(base))if(k!=='requiredAccessories'&&stable(q[k])!==stable(base[k]))return false;
 const counts=N.get(q,'requiredAccessories');return N.object(counts)&&Object.keys(counts).sort().join(',')===base.assetTypes.slice().sort().join(',')&&base.assetTypes.every(t=>N.integer(N.get(counts,t)));
 }catch{return false;}}
function validate(input,config){const reasons=[],add=r=>reasons.push(r),validity={root:N.object(input),config:configValid(config),lists:{},top:null};
 if(!validity.root)return {reasons:['INPUT_INVALID'],validity};
 if(!validity.config)add('CONFIG_INVALID');
 if(N.utf8Length(stable(input))>262144)add('TYPE_INVALID');
 function extras(v,allowed,depth=0){if(depth>32){add('TYPE_INVALID');return;}if(!v||typeof v!=='object')return;for(const k of Object.keys(v)){if(!allowed.has(k)){add(assertions.has(k)?'SUBMISSION_ASSERTION':'UNKNOWN_KEY');extras(v[k],new Set(),depth+1);}}}
 function record(row,shape,feed){if(!N.object(row)){add('TYPE_INVALID');if(row&&typeof row==='object')extras(row,new Set());return null;}const out={row,ok:{},keys:{},times:{}};extras(row,new Set(Object.keys(shape.properties)));
  for(const [key,raw]of Object.entries(shape.properties)){
   const s=resolve(raw),present=N.own(row,key),v=N.get(row,key),required=shape.required.includes(key);let ok=true;
   const code=raw.$ref==='#/$defs/id'?'ID_INVALID':raw.$ref==='#/$defs/versionInt'?'VERSION_INVALID':key==='accessoriesReturned'||key==='accessoriesMissing'?'ACCESSORY_COUNT_INVALID':key==='usageHours'?'USAGE_INVALID':key==='serviceDueUsage'?'SERVICE_DUE_USAGE_INVALID':key==='serviceDueAt'?'SERVICE_DUE_TIME_INVALID':key==='status'?(feed==='rentals'?'RENTAL_STATUS':feed==='returns'?'RETURN_STATUS':'SERVICE_STATUS'):key==='condition'?'INSPECTION_CONDITION':key==='role'||key==='type'?'ENUM_INVALID':key==='channel'?'CHANNEL_INVALID':null;
   if(!present&&!required){out.ok[key]=true;continue;}
   if(raw.$ref==='#/$defs/id'){ok=N.id(v);if(ok)out.keys[key]=N.staffKey(v);}
   else if(raw.$ref==='#/$defs/versionInt')ok=N.integer(v,1);
   else if(raw.$ref==='#/$defs/nonNegInt')ok=N.integer(v);
   else if(raw.$ref==='#/$defs/isoTimestamp'){const t=D.parseISO(v);ok=t!==null;if(ok)out.times[key]=t;else add(key==='serviceDueAt'?'SERVICE_DUE_TIME_INVALID':present?'TIME_INVALID':'TIME_MISSING');}
   else if(Array.isArray(s.type)&&s.type.includes('null')){ok=v===null||typeof v==='string';if(ok&&!N.blank(v))add('HELD_TEXT');}
   else if(s.enum)ok=s.enum.includes(v);
   else if(s.type==='array')ok=Array.isArray(v);
   else ok=present&&typeof v===s.type;
   out.ok[key]=ok;
   if(!ok&&raw.$ref!=='#/$defs/isoTimestamp')add(code||(!present?'FIELD_MISSING':'TYPE_INVALID'));
   if(!ok&&v&&typeof v==='object')extras(v,new Set());
  }
  return out;
 }
 const rootShape={...inputSchema,properties:{...inputSchema.properties}};for(const f of feeds)delete rootShape.properties[f];delete rootShape.properties.targetRentalIds;
 // Root keys have their own container handling below.
 const topRow={};for(const k of Object.keys(rootShape.properties))if(N.own(input,k))topRow[k]=input[k];
 validity.top=record(topRow,rootShape,'root');extras(input,new Set(Object.keys(inputSchema.properties)));
 if(!channels.list().includes(N.get(input,'channel')))add('CHANNEL_INVALID');
 validity.targets=[];const targets=N.get(input,'targetRentalIds');if(!Array.isArray(targets)||targets.length===0||targets.length>50){add('TARGET_INVALID');if(targets&&typeof targets==='object'&&!Array.isArray(targets))extras(targets,new Set());}else{
  const seen=new Set();for(const value of targets){const k=N.staffKey(value);if(k===null){add('ID_INVALID');add('TARGET_INVALID');if(value&&typeof value==='object')extras(value,new Set());}else{if(seen.has(k))add('TARGET_INVALID');else validity.targets.push(k);seen.add(k);}}
 }
 for(const f of feeds){if(!N.own(input,f)){add('FEED_MISSING');validity.lists[f]=null;continue;}const rows=input[f];if(!Array.isArray(rows)){add('TYPE_INVALID');if(rows&&typeof rows==='object')extras(rows,new Set());validity.lists[f]=null;continue;}if(rows.length>500)add('TYPE_INVALID');validity.lists[f]=rows.slice(0,500).map(row=>record(row,resolve(inputSchema.properties[f].items),f));}
 return {reasons:[...new Set(reasons)].sort(),validity};
}
module.exports={validate,defaultConfig,configValid,feeds,primary,inputSchema,resolve,stable};
