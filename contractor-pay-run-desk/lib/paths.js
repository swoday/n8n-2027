'use strict';
const CLASSES=Object.freeze(['currency_maths','rate_source','period','sign_adjustment','identity','sheet_integrity','output','clean_control','path']);
const entry=(actions,authentication)=>Object.freeze({actions:Object.freeze(actions),authentication,classes:CLASSES,guard:'payrun-v1'});
const PATH_REGISTRY=Object.freeze({timesheet_attachment:entry(['attach','lock','draft'],'operator'),contract_sheet:entry(['contract_update'],'operator'),rate_fetch:entry(['rate_update'],'operator'),manual_rate_entry:entry(['rate_update'],'operator'),slack_interaction:entry(['approve'],'slack_hmac'),rerun:entry(['rerun'],'operator'),void:entry(['void'],'operator')});
function gate(envelope){if(typeof envelope?.path!=='string'||typeof envelope?.action!=='string'||!Object.hasOwn(PATH_REGISTRY,envelope.path))return false;const p=PATH_REGISTRY[envelope.path];return p.guard==='payrun-v1'&&p.actions.includes(envelope.action);}
module.exports={PATH_REGISTRY,CLASSES,gate};
