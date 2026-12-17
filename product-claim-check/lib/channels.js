'use strict';
const channels=require('../config/channels.json');
function registry(){return channels.map(channel=>({channel,entryPoint:'engine.handle'}));}
function resolve(channel){return registry().find(x=>x.channel===channel)||null;}
module.exports={registry,resolve};

