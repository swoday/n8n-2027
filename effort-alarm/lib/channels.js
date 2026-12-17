'use strict';
// Registry pattern adapted from agent-caller-desk; all adapters enter handleEvent.
const entries=Object.freeze(require('../config/channels.json').map(x=>Object.freeze({...x})));
const registry=()=>entries;
const resolve=channel=>entries.find(x=>x.channel===channel)||null;
module.exports={registry,resolve};
