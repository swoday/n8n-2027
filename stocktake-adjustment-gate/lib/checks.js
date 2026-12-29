'use strict';
const N=require('./normalise');
function run(input,validPaths,config){const reasons=[],add=r=>reasons.push(r),L=validPaths.lists;if(!validPaths.root)return ['INPUT_INVALID'];
 const key=d=>d&&d.item&&d.item.known?d.item.key:null;
 function index(name,fn){if(L[name]===null)return null;const m=new Map();for(const d of L[name]||[]){const k=fn(d);if(k!==null&&k!==undefined){if(!m.has(k))m.set(k,[]);m.get(k).push(d);}}for(const rows of m.values())if(rows.length>1){add('DUPLICATE_KEY');for(const d of rows)d.ambiguous=true;}return m;}
 const byId=(d,k)=>d&&d[k]?d.row[k]:null,tuple=d=>d&&d.item?d.item.key:null;
 const scope=index('scope',tuple),snapshots=index('snapshots',tuple),counts=index('counts',tuple),countIds=index('counts',d=>byId(d,'countId')),movements=index('movements',d=>byId(d,'movementId')),recounts=index('recounts',d=>byId(d,'countId')),history=index('previousAdjustments',d=>byId(d,'adjustmentId')),roles=index('roles',d=>byId(d,'countId'));
 const one=(m,k)=>m&&m.has(k)&&m.get(k).length===1?m.get(k)[0]:null;
 // Valid individual attributes still establish a conflict when another attribute is invalid.
 for(const map of [movements,history])if(map)for(const rows of map.values())for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){const a=rows[i],b=rows[j],different=['handle','option1','option2','option3','location'].some(k=>typeof N.get(a.item.value,k)==='string'&&typeof N.get(b.item.value,k)==='string'&&a.item.value[k]!==b.item.value[k]);if(different||a.qty&&b.qty&&a.row.qty!==b.row.qty)add('CONFLICTING_HISTORY');}
 if(scope){for(const name of ['snapshots','counts','movements','recounts','previousAdjustments'])for(const d of L[name]||[]){const k=key(d);if(k&&!scope.has(k))add('CROSS_LIST_KEY');}}
 const needs=new Set((L.scope||[]).map(key).filter(k=>k!==null));
 for(const name of ['counts','movements','recounts','previousAdjustments'])for(const d of L[name]||[]){const k=key(d);if(k)needs.add(k);}
 for(const k of needs){if(snapshots&&!snapshots.has(k))add('MISSING_SNAPSHOT');if(counts&&!counts.has(k))add('MISSING_COUNT');}
 for(const name of ['roles','recounts','previousAdjustments'])for(const d of L[name]||[]){if(!d||!d.countId||!countIds)continue;const id=d.row.countId;if(!countIds.has(id)){add('CROSS_LIST_KEY');continue;}if(name==='previousAdjustments')add('PRIOR_ADJUSTMENT');const c=one(countIds,id);if(name!=='roles'&&c&&key(c)&&key(d)&&key(c)!==key(d))add('CROSS_LIST_KEY');}
 for(const c of L.counts||[]){if(!c)continue;const k=key(c),id=c.countId?c.row.countId:null,role=id?one(roles,id):null;let recount=id?one(recounts,id):null;
  if(id&&roles&&!roles.has(id))add('MISSING_ROLES');
  if(recount&&k&&key(recount)&&k!==key(recount))recount=null;
  const participating=role?[role.counter,role.approver,role.poster]:[];if(recount)participating.push(recount.recounter);const validRoles=participating.filter(v=>v!==null&&v!==undefined);const collision=new Set(validRoles).size!==validRoles.length;if(collision)add('ROLE_COLLISION');
  let confirmation=!!(role&&role.ok&&!role.ambiguous&&recount&&recount.ok&&!recount.ambiguous&&!collision&&key(recount)===k&&c.qty&&recount.qty&&c.unit&&recount.unit&&c.at&&recount.at&&recount.row.qty===c.row.qty&&recount.row.unit===c.row.unit&&recount.time>=c.time&&recount.row.unit===recount.item.catalogueUnit);
  if(recount&&key(recount)===k&&k){if(recount.at&&c.at&&recount.time<c.time)add('RECOUNT_BEFORE_COUNT');if(recount.qty&&c.qty&&recount.row.qty!==c.row.qty||recount.unit&&c.unit&&recount.row.unit!==c.row.unit)add('RECOUNT_MISMATCH');if(recount.unit&&c.unit&&recount.row.unit!==c.row.unit)add('UNIT_MISMATCH');}
  if(!k||scope&&!scope.has(k)||c.ambiguous)continue;
  const snapshot=one(snapshots,k),matching=(L.movements||[]).filter(d=>key(d)===k&&!d.ambiguous);
  if(snapshot&&snapshot.unit&&c.unit&&snapshot.row.unit!==c.row.unit)add('UNIT_MISMATCH');
  for(const m of matching){if(m.at&&c.at&&m.time>c.time)add('MOVEMENT_AFTER_COUNT');if(m.unit&&c.unit&&m.row.unit!==c.row.unit)add('UNIT_MISMATCH');}
  if(snapshot&&snapshot.at&&c.at&&snapshot.time>c.time){add('SNAPSHOT_AFTER_COUNT');continue;}
  if(!validPaths.config||!snapshot||snapshot.ambiguous||!snapshot.qty||!snapshot.unit||snapshot.row.unit!==snapshot.item.catalogueUnit||!snapshot.at||!c.at||!c.unit||c.row.unit!==c.item.catalogueUnit||L.movements===null)continue;
  let computable=true;const groups=new Map();
  for(const m of L.movements||[]){if(key(m)!==k)continue;if(m.ambiguous||!m.at){computable=false;continue;}if(m.time<=snapshot.time||m.time>c.time)continue;if(!m.qty||!m.unit||!m.direction||m.row.unit!==c.row.unit){computable=false;continue;}const signed=BigInt(m.row.qty)*(m.row.direction==='IN'?1n:-1n);groups.set(m.time,(groups.get(m.time)||0n)+signed);}
  if(!computable)continue;let expected=BigInt(snapshot.row.qty),good=true;for(const t of [...groups.keys()].sort((a,b)=>a-b)){expected+=groups.get(t);if(expected<0n||expected>BigInt(Number.MAX_SAFE_INTEGER)){add('EXPECTED_INVALID');good=false;}}
  if(!good)continue;validPaths.expected.set(c,Number(expected));if(c.qty&&c.row.qty!==Number(expected)&&!confirmation)add('DIFFERENCE_UNCONFIRMED');
 }
 return [...new Set(reasons)].sort();}
module.exports={run};
