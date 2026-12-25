'use strict';
const vm=require('node:vm'),wf=require('../workflow.json'),dev=require('../fixtures/dev/cases.json');
const loaded=row=>({stage:'loaded',runRef:row.ref,input:row.input,harnessFault:row.harness_fault});
// n8n resolves an omitted output index through the current node's connection.
// Output and Person Review Failure are connected to both Loader branches; the
// error connection selects branch 1 even when that branch has no items.
function connectedBranch(graph,source,current) {
  function reaches(name,seen=new Set()) {
    if(name===current)return true;
    if(seen.has(name))return false;seen.add(name);
    return (graph.connections[name]?.main||[]).flat().some(e=>reaches(e.node,new Set(seen)));
  }
  const branches=graph.connections[source]?.main||[];
  for(let i=branches.length-1;i>=0;i--)if(branches[i].some(e=>reaches(e.node)))return i;
  return 0;
}
function exec(name,items,limited=false,code,options={}) {
  const graph=options.graph||wf,node=graph.nodes.find(n=>n.name===name);
  const history=options.history||new Map([['Synthetic Fixture Loader',[options.originals||[{json:loaded(dev[0])}],[]]]]);
  const context=vm.createContext({$input:{all:()=>items},$:(source)=>{
    const all=(branch,runIndex=0)=>{
      if(options.lookupError)throw Error('lookup unavailable');
      if(!history.has(source))throw Error('node has not executed');
      if(runIndex!==0)throw Error('run unavailable');
      return history.get(source)[branch===undefined?connectedBranch(graph,source,name):branch]||[];
    };
    return {all,first:(branch,runIndex)=>all(branch,runIndex)[0]};
  }});
  if(limited)vm.runInContext('Object.getPrototypeOf=()=>({});Reflect.getPrototypeOf=()=>({});Object.defineProperty=()=>{throw Error("disabled")};Object.setPrototypeOf=()=>{throw Error("disabled")};',context,{timeout:1000});
  return JSON.parse(JSON.stringify(vm.runInContext('(function(){'+(code||node.parameters.jsCode)+'})()',context,{timeout:1500})));
}
function runGraph({limited=false,graph=wf,codes={},fixture='CLEAN',inputs={}}={}) {
  const history=new Map(),visited=[];
  let name='Manual Trigger',items=[{json:{}}];
  for(let guard=0;guard<20;guard++) {
    const node=graph.nodes.find(n=>n.name===name);let branch=0;
    if(Object.prototype.hasOwnProperty.call(inputs,name))items=inputs[name];
    visited.push(name);
    try {
      if(node.type.endsWith('.code')) {
        const code=codes[name]||node.parameters.jsCode.replace('const FIXTURE = "CLEAN";','const FIXTURE = '+JSON.stringify(fixture)+';');
        items=exec(name,items,limited,code,{graph,history});
      }
    } catch(error) {
      if(node.onError!=='continueErrorOutput')throw error;
      branch=1;
      // The error output retains the input; error text is not used as evidence.
    }
    const outputs=[[],[]];outputs[branch]=items;history.set(name,outputs);
    const edges=graph.connections[name]?.main?.[branch]||[];
    if(!edges.length)return {node:name,items,history,visited};
    if(edges.length!==1)throw Error('harness expects one active successor');
    name=edges[0].node;
  }
  throw Error('graph did not terminate');
}
module.exports={exec,runGraph,loaded,connectedBranch};
