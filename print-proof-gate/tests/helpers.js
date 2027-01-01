'use strict';
const E=require('../lib/engine'),D=require('../scripts/source-digest'),H=require('../lib/sha256');
const clone=v=>JSON.parse(JSON.stringify(v));
const meta=D.metadata('test',true);
function clean(i=0){const jobId='J'+(i+1),fileId='F'+(i+1),approvalId='A'+(i+1),customerId='C'+(i+1),staffId='S'+(i+1),revision='R'+(i+1),bytes=Array.from(Buffer.from('%PDF-1.4\n% synthetic '+['menu','business-card','poster','flyer'][i%4]+' '+i+'\n%%EOF\n')),checksum=H.bytes(bytes),size=['A4','business_card_85x55','A3','DL','A5'][i%5],quantity=[500,250,100,1200,100000,1,72,2400,50,300,900,1800][i%12],version=i+1;
 const approvedAt='2027-01-01T'+String(10+i%2).padStart(2,'0')+':'+String(i*3%60).padStart(2,'0')+':00Z';
 const input={schemaVersion:'print-proof-v1',jobId,channel:['drive_export','file_drop','api_export'][i%3],jobs:[{jobId,status:'open',customerId,orderVersion:version,quantity,size}],files:[{id:fileId,jobId,mimeType:'application/pdf',sha256Checksum:checksum,headRevisionId:revision,createdTime:'2027-01-01T07:00:00Z',modifiedTime:'2027-01-01T09:00:00Z',trashed:false,uploadedBy:staffId,name:['menu.pdf','cards.pdf','poster.pdf','flyer.pdf'][i%4],description:null}],approvals:[{approvalId,fileId,jobId,approverId:customerId,decision:'approved',state:'active',channel:'approval_form',approvedChecksum:checksum,approvedRevisionId:revision,orderVersion:version,quantity,size,approvedAt,comment:''}],releases:[],staff:[{staffId}],laterEventsManifest:{coverageStart:approvedAt,cutoff:'2027-01-01T12:00:00Z',capturedAt:'2027-01-01T12:00:00Z',feeds:{},events:[]},properties:{}};
 const runtime={gateEnabled:true,trustedNow:'2027-01-01T12:00:00Z',fileBytes:[{fileId,bytes}],expectedManifest:null,ref:'TEST-'+i,sourceDigest:meta.sourceDigest,configDigest:meta.configDigest,harnessFault:'NONE',previousHash:null};const c={input,runtime};pin(c);return c;
}
function pin(c){const m=c.input.laterEventsManifest;for(const f of ['jobs','files','approvals','releases','staff','events'])m.feeds[f]={complete:true,count:(f==='events'?m.events:c.input[f]).length};c.runtime.expectedManifest=clone(m);return c;}
function release(c,time='2027-01-01T09:30:00Z'){c.input.releases.push({releaseId:'REL1',jobId:'J1',fileId:'F1',releasedAt:time,releasedBy:'S1'});return pin(c);}
function event(c,extra={}){const row={eventId:'EV1',jobId:'J1',kind:'order_change',recordId:'J1',status:'draft',startedAt:'2027-01-01T11:00:00Z',createdTime:'2027-01-01T11:00:00Z',modifiedTime:'2027-01-01T11:00:00Z',...extra};c.input.laterEventsManifest.events.push(row);pin(c);return row;}
const run=c=>E.run(c.input,c.runtime);
module.exports={clean,clone,pin,release,event,run,meta};
