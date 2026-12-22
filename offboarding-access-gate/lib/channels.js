'use strict';
const registry=require('../config/channels.json').channels;
const channels=()=>[...registry];
const adapt=(channel,raw)=>({channel:typeof channel==='string'?channel.trim():channel,raw,known:registry.includes(typeof channel==='string'?channel.trim():channel)});
module.exports={channels,adapt};
