'use strict';
const registry=Object.freeze(['INTAKE_FORM','SPREADSHEET_IMPORT','API_DRAFT','AI_AGENT_DRAFT']);
module.exports={list:()=>[...registry]};
