'use strict';
const registry=require('../config/channels.json').channels;
const channels=()=>registry.map(x=>({...x}));
function adapt(channel,request){const c=typeof channel==='string'?channel.trim():null;return {channel:c,request,known:registry.some(x=>x.id===c)};}
module.exports={channels,adapt};
