'use strict';
const entries=require('../config/channels.json').channels;
function registry(){return entries.map(e=>({...e}));}
function resolve(key){return registry().find(e=>e.channel_key===key)||registry().find(e=>e.fallback_for_unrecognised);}
module.exports={registry,resolve};
