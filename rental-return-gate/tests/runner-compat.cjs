'use strict';
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),cross=require('./cross-node.cjs'),D=require('../scripts/source-digest'),A=require('../lib/audit'),N=require('../lib/normalise');
function exists(file){try{fs.lstatSync(path.join(D.root,file));return true;}catch(e){if(e.code==='ENOENT')return false;throw e;}}
function workflow(){return D.readJSON(path.join(D.root,'workflow.json'));}
function execute(node,items,{limited=false,store={},code=node.parameters.jsCode}={}){
 cross.checkCode(code,{root:D.root,node:node.name});const sandbox=vm.createContext({$input:{all:()=>items},$json:items[0]&&items[0].json,$:cross.harnessLookup({root:D.root,node:node.name,lookup:()=>{throw Error('lookup');}}),$getWorkflowStaticData:()=>store,console:{log:()=>{}}});
 if(limited)vm.runInContext('Object.getPrototypeOf=()=>({});Reflect.getPrototypeOf=()=>({});Object.defineProperty=()=>{throw Error("unavailable")};Object.setPrototypeOf=()=>{throw Error("unavailable")};',sandbox,{timeout:1000});
 return JSON.parse(JSON.stringify(vm.runInContext('(function(){\n'+code+'\n})()',sandbox,{timeout:1500})));
}
function flow({row,limited=false,bypass,gateEnabled=true,syntheticCase='CLEAN',edit,fail,workflowOverride}={}){const wf=workflowOverride||workflow(),nodes=new Map(wf.nodes.map(n=>[n.name,n])),store={};let items=[{json:{}}],name='Synthetic Batch',steps=0;
 while(name){if(++steps>20)throw Error('cycle');const node=nodes.get(name);let outputIndex=0,code=node.parameters.jsCode;
  if(name==='Synthetic Batch')code=code.replace('const CASE="CLEAN";','const CASE='+JSON.stringify(syntheticCase)+';').replace('const GATE_ENABLED=true;','const GATE_ENABLED='+JSON.stringify(gateEnabled)+';');
  if(name===bypass)code='return $input.all();';if(name===fail)code='throw Error("synthetic detail");';
  if(edit)items=edit(name,items)||items;
  try{items=execute(node,items,{limited,store,code});}catch{outputIndex=1;}
  if(name==='Synthetic Batch'&&row&&bypass!==name&&fail!==name){let input;try{input=N.parse(row.input);}catch{input=null;}items=[{json:{stage:'synthetic',input,inputHash:A.digest(input),gateEnabled,harnessFault:row.harness_fault}}];}
  const edges=wf.connections[name]&&wf.connections[name].main[outputIndex];if(outputIndex===1&&!edges)throw Error('unrouted error');name=edges&&edges[0]?edges[0].node:null;
 }
 return {result:items[0]&&items[0].json,store};
}
module.exports={exists,workflow,execute,flow};
