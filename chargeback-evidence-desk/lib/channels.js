'use strict';
const registry=()=>require('../config/channels.json').channels.map(x=>({...x}));
module.exports={registry};
