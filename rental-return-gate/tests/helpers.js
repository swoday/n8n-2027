'use strict';
const S=require('../lib/schema');
const clone=v=>JSON.parse(JSON.stringify(v));
function clean(n=1){const s=String(n),r='R'+s,t='T'+s,a='A'+s;
 return {batchId:'B'+s,channel:['APP_EXPORT','FILE_DROP','API_EXPORT'][(n-1)%3],targetRentalIds:[r],releaserStaffId:'S3',customText:null,
 rentals:[{rentalId:r,assetId:a,customerId:'C'+s,rentalVersion:1,policyVersion:1,status:'returned',startAt:'2026-12-29T08:00:00Z'}],
 returns:[{returnId:t,rentalId:r,assetId:a,rentalVersion:1,policyVersion:1,status:'returned',returnedAt:'2026-12-30T09:00:00Z',checkedInBy:'S1',accessoriesReturned:2,accessoriesMissing:0,usageHours:10,notes:''}],
 inspections:[{inspectionId:'I'+s,rentalId:r,returnId:t,assetId:a,rentalVersion:1,policyVersion:1,inspectedBy:'S2',role:'technician',condition:'good',inspectedAt:'2026-12-30T10:00:00Z',comments:null}],
 services:[{serviceId:'V'+s,assetId:a,status:'completed',serviceDueAt:'2027-01-31T12:00:00Z',serviceDueUsage:100,description:''}],assets:[{assetId:a,type:'generator'}],
 staff:[{staffId:'S1',role:'driver'},{staffId:'S2',role:'technician'},{staffId:'S3',role:'coordinator'}],previousReleases:[]};}
const context=()=>({enabled:true,now:'2026-12-31T12:00:00Z',config:clone(S.defaultConfig),sourceDigest:'a'.repeat(64),harnessFault:'NONE'});
const released=r=>r.status==='READY_FOR_STOCK_RELEASE_SIGNOFF';
module.exports={clean,context,clone,released};
