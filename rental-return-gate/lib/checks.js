'use strict';
const N=require('./normalise'),D=require('./dates'),S=require('./schema');
function run(input,context,validity){if(!validity.root)return ['INPUT_INVALID'];const reasons=[],add=r=>reasons.push(r),L=validity.lists,indices=new Map(),now=D.parseISO(N.get(context,'now'));
 if(N.get(context,'enabled')!==true)add('KILL_SWITCH');if(now===null)add('CLOCK_INVALID');
 for(const f of S.feeds){const rows=L[f];if(rows===null){indices.set(f,null);continue;}const m=new Map();for(const d of rows){const k=d&&N.get(d.keys,S.primary[f]);if(k){if(!m.has(k))m.set(k,[]);m.get(k).push(d);}}for(const group of m.values())if(group.length>1)add('DUPLICATE_KEY');indices.set(f,rows.some(d=>!d)?null:m);}
 const one=(feed,key)=>{const m=indices.get(feed);return key&&m&&m.has(key)&&m.get(key).length===1?m.get(key)[0]:null;};
 function join(feed,key){const m=indices.get(feed);if(key&&m&&!m.has(key))add('ORPHAN_RECORD');return one(feed,key);}
 const differs=(a,b,key)=>a&&b&&a.ok[key]&&b.ok[key]&&a.keys[key]!==b.keys[key];
 const mismatch=(a,b,keys)=>{for(const key of keys)if(differs(a,b,key))add('CROSS_LIST_MISMATCH');};
 const compareVersions=(a,b)=>{if(a&&b)for(const k of ['rentalVersion','policyVersion'])if(a.ok[k]&&b.ok[k]&&a.row[k]!==b.row[k])add('VERSION_MISMATCH');};
 for(const f of S.feeds)for(const d of L[f]||[]){if(!d)continue;
  for(const [k,t]of Object.entries(d.times))if(k!=='serviceDueAt'&&now!==null&&t>now)add('TIME_FUTURE');
  if(f!=='assets'&&f!=='staff')join('assets',d.keys.assetId);
  if(['returns','inspections','previousReleases'].includes(f)){
   const rental=join('rentals',d.keys.rentalId);mismatch(d,rental,['assetId']);if(f!=='previousReleases')compareVersions(d,rental);
   if(f==='returns'&&rental&&d.ok.returnedAt&&rental.ok.startAt&&d.times.returnedAt<rental.times.startAt)add('RETURN_BEFORE_START');
  }
  if(f==='inspections'||f==='previousReleases'){
   const ret=join('returns',d.keys.returnId);mismatch(d,ret,['rentalId','assetId']);
  }
  if(f==='returns')join('staff',d.keys.checkedInBy);
  if(f==='inspections'){
   const staff=join('staff',d.keys.inspectedBy);if(staff&&staff.ok.role&&d.ok.role&&staff.row.role!==d.row.role)add('CROSS_LIST_MISMATCH');
  }
  if(f==='previousReleases')join('staff',d.keys.releasedBy);
 }
 join('staff',validity.top.keys.releaserStaffId);
 const targetAssets=new Set(),targetReturns=new Set();
 for(const key of validity.targets){const rentals=indices.get('rentals');if(rentals&&!rentals.has(key)){add('TARGET_INVALID');continue;}const rental=one('rentals',key);if(!rental)continue;
  if(rental.row.status!=='returned')add('RENTAL_STATUS');
  const assetKey=rental.keys.assetId,asset=one('assets',assetKey);
  if(assetKey){if(targetAssets.has(assetKey))add('ASSET_BATCH_CONFLICT');targetAssets.add(assetKey);
   for(const other of L.rentals||[])if(other&&other!==rental&&other.keys.assetId===assetKey&&other.row.status==='active')add('ACTIVE_RENTAL');}
  const select=(feed,missing,count)=>{if(L[feed]===null||L[feed].some(d=>!d))return null;const group=L[feed].filter(d=>d.keys.rentalId===key);if(!group.length)add(missing);else if(group.length>1)add(count);return group.length===1&&one(feed,group[0].keys[S.primary[feed]])?group[0]:null;};
  const ret=select('returns','RETURN_MISSING','RETURN_COUNT'),ins=select('inspections','INSPECTION_MISSING','INSPECTION_COUNT');
  // All target rows receive independent choice checks, even when cardinality fails.
  for(const r of L.returns||[])if(r&&r.keys.rentalId===key){if(r.row.status!=='returned')add('RETURN_STATUS');if(r.keys.returnId)targetReturns.add(r.keys.returnId);
   if(r.ok.accessoriesMissing&&r.row.accessoriesMissing!==0)add('ACCESSORIES_MISSING');
   if(r.ok.accessoriesReturned&&asset&&asset.ok.type&&validity.config&&r.row.accessoriesReturned<context.config.requirements.requiredAccessories[asset.row.type])add('ACCESSORIES_SHORT');
  }
  for(const i of L.inspections||[])if(i&&i.keys.rentalId===key){if(i.row.condition!=='good')add('INSPECTION_CONDITION');const staff=one('staff',i.keys.inspectedBy);if(i.ok.role&&!['technician','warehouse'].includes(i.row.role)||staff&&staff.ok.role&&!['technician','warehouse'].includes(staff.row.role))add('INSPECTOR_ROLE');}
  if(ret&&ins){mismatch(ins,ret,['returnId','assetId','rentalId']);if(ret.ok.returnedAt&&ins.ok.inspectedAt&&ins.times.inspectedAt<=ret.times.returnedAt)add('INSPECTION_ORDER');}
  const people=[ret&&ret.keys.checkedInBy,ins&&ins.keys.inspectedBy,validity.top.keys.releaserStaffId].filter(Boolean);if(new Set(people).size!==people.length)add('STAFF_COLLISION');
  if(assetKey&&L.services!==null&&!L.services.some(d=>!d)){const services=L.services.filter(d=>d.keys.assetId===assetKey);if(!services.length)add('SERVICE_MISSING');for(const s of services){if(s.row.status!=='completed')add('SERVICE_STATUS');if(now!==null&&s.ok.serviceDueAt&&now>=s.times.serviceDueAt)add('SERVICE_DUE_TIME');if(ret&&ret.ok.usageHours&&s.ok.serviceDueUsage&&ret.row.usageHours>=s.row.serviceDueUsage)add('SERVICE_DUE_USAGE');}}
 }
 for(const p of L.previousReleases||[])if(p&&p.keys.returnId&&targetReturns.has(p.keys.returnId))add('PREVIOUS_RELEASE');
 return [...new Set(reasons)].sort();
}
module.exports={run};
