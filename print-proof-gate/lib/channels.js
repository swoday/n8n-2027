'use strict';
const registry=require('../config/channels.json');
const list=()=>registry.intakeChannels.map(v=>v.id);
const allowedForReady=id=>registry.intakeChannels.some(v=>v.id===id&&v.allowedForReady===true);
module.exports={list,allowedForReady};
