'use strict';
const S=require('./schema');
function enter(rawJSON,runtime){const parsed=S.parse(rawJSON);return {input:parsed.value,runtime,findings:parsed.findings};}
module.exports={enter};
