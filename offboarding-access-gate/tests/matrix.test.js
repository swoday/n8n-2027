'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{run}=require('../lib/engine'),{clean,sync,deps,iso}=require('./helpers');
function admin(){const v=clean();v.registry[0].admin_role='SOLE_ADMIN';v.readbacks[0].replacement_admin={employee_id:'person-b',activity:'ACTIVE',source_system:'APPS',read_at:iso(-60000)};return sync(v);}
function put(v,path,value){let o=v;for(const key of path.slice(0,-1))o=o[key];if(value===undefined)delete o[path.at(-1)];else o[path.at(-1)]=value;}
// Literal expectations from Runner contract notes: independent metadata mismatch,
// attribution and schema findings accumulate alongside each field's specific reason.
const rows=[
 [['channel'],['UNKNOWN_CHANNEL']],
 [['worker_type'],['WORKER_TYPE_INVALID']],
 [['legal_hold_status'],['LEGAL_HOLD']],
 [['employees',0,'activity'],['SCHEMA_INVALID']],
 [['registry',0,'source_system'],['ADMIN_REPLACEMENT_MISSING','EXPORTED_UNREGISTERED','READBACK_INVALID','SCHEMA_INVALID']],
 [['registry',0,'kind'],['SCHEMA_INVALID','SOURCE_COVERAGE_INVALID']],
 [['registry',0,'admin_role'],['ADMIN_REPLACEMENT_MISSING','SOURCE_COVERAGE_INVALID']],
 [['exports',0,'source_system'],['SOURCE_COVERAGE_INVALID']],
 [['exports',0,'coverage'],['SOURCE_COVERAGE_INVALID']],
 [['exports',1,'items',0,'source_system'],['EXPORTED_UNREGISTERED','SCHEMA_INVALID','SOURCE_COVERAGE_INVALID']],
 [['exports',1,'items',0,'kind'],['SCHEMA_INVALID','SOURCE_COVERAGE_INVALID']],
 [['exports',1,'items',0,'admin_role'],['ADMIN_REPLACEMENT_MISSING','SOURCE_COVERAGE_INVALID']],
 [['readbacks',0,'source_system'],['READBACK_INVALID']],
 [['readbacks',0,'status'],['ITEM_NOT_CLEARED']],
 [['readbacks',0,'rotation_status'],['ROTATION_REQUIRED']],
 [['readbacks',0,'replacement_admin','activity'],['ADMIN_REPLACEMENT_MISSING']],
 [['readbacks',0,'replacement_admin','source_system'],['ADMIN_REPLACEMENT_MISSING']]
];
const bad=[['missing',undefined],['null',null],['empty',''],['wrong-case',null],['unknown','UNLISTED'],['array',[]],['object',{}],['number',12],['true',true],['false',false],['done','done'],['pending','pending'],['approved','approved'],['string-true','true']];
for(const [path,reasons]of rows)for(const [label,value]of bad)test('exact enum '+path.join('.')+' '+label,async()=>{
 const v=admin();let current=v;for(const key of path)current=current[key];put(v,path,label==='wrong-case'?current.toLowerCase():value);
 const d=await run(v,deps());assert.deepEqual(d.reasons,reasons);assert.equal(d.status,reasons.some(r=>['READBACK_INVALID','SCHEMA_INVALID','SOURCE_COVERAGE_INVALID','EXPORTED_UNREGISTERED','UNKNOWN_CHANNEL','WORKER_TYPE_INVALID','LEGAL_HOLD'].includes(r))?'HOLD_PERSON_REVIEW':'HOLD_ACTIVE_TOKEN_OR_ADMIN');
});
// Required non-enum examples. Null on nullable/inapplicable fields is valid and
// is covered by clean/branch tests, rather than counted as a malformed row.
for(const [path,reasons,status]of [
 [['ref'],['SCHEMA_INVALID'],'HOLD_PERSON_REVIEW'],
 [['requested_at'],['SCHEMA_INVALID'],'HOLD_PERSON_REVIEW'],
 [['employee_id'],['IDENTITY_INVALID'],'HOLD_PERSON_REVIEW'],
 [['text'],['SCHEMA_INVALID'],'HOLD_PERSON_REVIEW'],
 [['exports'],['SOURCE_COVERAGE_INVALID'],'HOLD_PERSON_REVIEW'],
 [['readbacks'],['READBACK_MISSING','SCHEMA_INVALID'],'HOLD_PERSON_REVIEW'],
 [['readbacks',0,'new_owner_id'],['SCHEMA_INVALID'],'HOLD_PERSON_REVIEW'],
 [['readbacks',0,'reassigned_at'],['SCHEMA_INVALID'],'HOLD_PERSON_REVIEW'],
 [['readbacks',0,'rotated_at'],['SCHEMA_INVALID'],'HOLD_PERSON_REVIEW'],
 [['readbacks',0,'replacement_admin'],['ADMIN_REPLACEMENT_MISSING'],'HOLD_ACTIVE_TOKEN_OR_ADMIN']
])test('exact missing required '+path.join('.'),async()=>{const v=admin();put(v,path,undefined);const d=await run(v,deps());assert.deepEqual(d.reasons,reasons);assert.equal(d.status,status);});
module.exports={admin,bad};
