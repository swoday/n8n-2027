'use strict';
const N=require('./normalise');
const notice='Proposal only. A person checks and releases every job.';
const limits='This is not customer approval and not a preflight pass: bleed, colour, resolution and fonts were not checked.';
function prepare(validated,decision){if(decision.status!=='READY_FOR_PRINT_RELEASE_SIGNOFF')return null;const v=validated.value,target=N.id(N.get(v,'jobId')),job=validated.feeds.jobs.find(x=>N.id(N.get(x,'jobId'))===target),file=validated.feeds.files.find(x=>N.id(N.get(x,'jobId'))===target);return {jobId:target,fileId:N.id(N.get(file,'id')),checksum:N.get(file,'sha256Checksum'),revisionId:N.id(N.get(file,'headRevisionId')),orderVersion:N.get(job,'orderVersion'),quantity:N.get(job,'quantity'),size:N.get(job,'size'),notice:notice+' '+limits};}
const escape=v=>String(v).replace(/[&<>"']/g,c=>new Map([['&','&amp;'],['<','&lt;'],['>','&gt;'],['"','&quot;'],["'",'&#39;']]).get(c));
function render(result){const p=N.get(result,'proposal');return '<p>'+escape(N.get(result,'status'))+'</p><p>'+escape(notice)+'</p><p>'+escape(limits)+'</p><p>Nothing was released or printed.</p>'+(p?'<dl>'+Object.keys(p).map(k=>'<dt>'+escape(k)+'</dt><dd>'+escape(N.get(p,k))+'</dd>').join('')+'</dl>':'<p>A person must check the job.</p><p>'+escape((N.get(result,'reasons')||[]).join(', '))+'</p>');}
module.exports={prepare,render,escape,notice,limits};
