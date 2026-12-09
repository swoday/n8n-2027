'use strict';
const policy=require('../config/channel-policy.json');
const REGISTRY=Object.freeze(Object.fromEntries(Object.entries(policy).map(([k,v])=>[k,Object.freeze({...v,entry:'engine.dispatch'})])));
const get=key=>typeof key==='string'&&Object.hasOwn(REGISTRY,key)?REGISTRY[key]:null;
module.exports={REGISTRY,get};
