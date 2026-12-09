'use strict';
const S=require('./schema');
class Repository{
 constructor(){this.partitions=new Map();this.busy=false;this.anchors=new Map();}
 partition(clientRef,requester=clientRef){if(!S.ref(clientRef)||requester!==clientRef)throw Error('CROSS_CLIENT_LEAK');if(!this.partitions.has(clientRef))this.partitions.set(clientRef,{clientRef,version:0,records:new Map(),holds:new Map(),alerts:new Map(),manifests:new Map(),audit:[],attempts:[],releases:[],tasks:new Map(),receiptRefs:new Set()});return this.partitions.get(clientRef);}
 async transaction(clientRef,fn,expectedVersion){if(this.busy)throw Error('STALE_OR_CONFLICTING_STATE');this.busy=true;
  try{const original=this.partition(clientRef);if(expectedVersion!==undefined&&original.version!==expectedVersion)throw Error('STALE_OR_CONFLICTING_STATE');const draft=structuredClone(original),result=await fn(draft);draft.version++;this.partitions.set(clientRef,draft);this.anchors.set(clientRef,draft.audit.at(-1)?.hash||null);return result;}finally{this.busy=false;}
 }
 inspect(clientRef,requester=clientRef){return structuredClone(this.partition(clientRef,requester));}
 export(){return JSON.stringify({partitions:this.partitions,anchors:this.anchors},(_key,value)=>value instanceof Map?{container:'Map',entries:[...value]}:value instanceof Set?{container:'Set',entries:[...value]}:value);}
 static restore(serialised){const repo=new Repository();if(serialised===undefined)return repo;
  const decoded=JSON.parse(serialised,(_key,value)=>S.plain(value)&&value.container==='Map'&&Array.isArray(value.entries)?new Map(value.entries):S.plain(value)&&value.container==='Set'&&Array.isArray(value.entries)?new Set(value.entries):value);
  if(!(decoded.partitions instanceof Map)||!(decoded.anchors instanceof Map))throw Error('STALE_OR_CONFLICTING_STATE');
  for(const [client,partition] of decoded.partitions)if(!S.ref(client)||partition.clientRef!==client||!(partition.holds instanceof Map)||!require('./audit').verify(partition.audit,decoded.anchors.get(client)))throw Error('STALE_OR_CONFLICTING_STATE');
  repo.partitions=decoded.partitions;repo.anchors=decoded.anchors;return repo;
 }
}
module.exports={Repository};
