'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),X=require('./cross-node.cjs'),D=require('../scripts/source-digest');
const root=D.root;
function artifact(name,t){try{fs.lstatSync(path.join(root,name));return true;}catch(e){if(e.code==='ENOENT'){t.skip(name+' is withheld');return false;}throw e;}}
function read(t){return artifact('workflow.json',t)?JSON.parse(fs.readFileSync(path.join(root,'workflow.json'),'utf8')):null;}
function execute(node,items,{limited=false,store={},code=node.parameters.jsCode}={}){
 X.checkCode(code,{root,node:node.name});const context=vm.createContext({$input:{all:()=>items},$json:items[0]?.json,$:X.harnessLookup({root,node:node.name,lookup(){throw Error('unavailable');}}),$getWorkflowStaticData:()=>store,console:{log(){}}});
 if(limited)new vm.Script('Object.getPrototypeOf=()=>({});Reflect.getPrototypeOf=()=>({});Object.defineProperty=()=>{throw Error("restricted");};Object.setPrototypeOf=()=>{throw Error("restricted");};').runInContext(context,{timeout:1000});
 return JSON.parse(JSON.stringify(new vm.Script('(function(){'+code+'\n})()').runInContext(context,{timeout:2000})));
}
function pipeline(wf,row,{limited=false,passthrough,forceError,gateEnabled=true,store={}}={}){
 let items=[{json:{}}];for(const node of wf.nodes.slice(1,9)){
  try{if(forceError===node.name)throw Error('synthetic');items=execute(node,items,{limited,store,code:passthrough===node.name?'return $input.all();':node.parameters.jsCode});
   if(node.name==='Synthetic Runtime'&&row&&passthrough!==node.name){const H=require('../scripts/run-holdout'),D=require('../scripts/source-digest');items=[{json:{stage:'synthetic',input:row.input,runtime:H.runtimeFor(row,gateEnabled,D.metadata('test',gateEnabled)),findings:[]}}];}
  }catch{const failure=wf.nodes.find(x=>x.name==='Failure Guard'),terminal=wf.nodes.find(x=>x.name==='Last Resort Hold');try{items=execute(failure,items,{limited,store,code:passthrough==='Failure Guard'?'return $input.all();':failure.parameters.jsCode});}catch{return execute(terminal,items,{limited,store});}const output=wf.nodes.find(x=>x.name==='Output');try{return execute(output,items,{limited,store});}catch{return execute(terminal,items,{limited,store});}}
 }
 return items;
}
module.exports={root,artifact,read,execute,pipeline};
