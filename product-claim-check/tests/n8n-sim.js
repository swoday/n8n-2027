'use strict';
// Simulated n8n runner for the exported graph. It never contacts n8n or any network.
// Modelled behaviour: Code node bodies run inside an async function; Data Table nodes run
// once per input item unless executeOnce is set; columns hold strings; inserts return the
// stored row with a numeric system id; workflow static data is absent, as in manual runs.
const vm=require('node:vm'),workflow=require('../workflow.json'),{products}=require('./helpers');
const codeOf=name=>workflow.nodes.find(n=>n.name===name).parameters.jsCode;
const runCode=(source,context)=>vm.runInNewContext('(async()=>{'+source+'\n})()',{require,setTimeout,clearTimeout,...context});
function createTables(){
 return {nextId:1,fail:new Set(),rows:{
  sourcecheck_products:products.products.map((p,i)=>({id:i+1,createdAt:'2026-12-01T00:00:00.000Z',...p,aliases:JSON.stringify(p.aliases),linesJson:JSON.stringify(p.linesJson)})),
  sourcecheck_runs:[],sourcecheck_statements:[],sourcecheck_queue:[]}};
}
async function execute(tables,{id,envelope,env={SOURCECHECK_PAUSED:'false'}}){
 const outputs={},errors={},visited=[];
 const resolve=(value,json)=>vm.runInNewContext(value.replace(/^=\{\{|\}\}$/g,''),{$json:json,JSON});
 async function body(n,items){
  if(n.type.endsWith('.manualTrigger'))return [{json:envelope?{envelope}:{}}];
  if(n.type==='n8n-nodes-base.code')return runCode(n.parameters.jsCode,{$input:{all:()=>items,first:()=>items[0]},$execution:{id},$env:env,$:name=>{if(!outputs[name])throw Error('node_not_executed '+name);return {all:()=>outputs[name],first:()=>outputs[name][0]};}});
  if(!n.type.endsWith('.dataTable'))throw Error('unexpected_enabled_node '+n.name);
  const table=n.parameters.dataTableId.value,out=[];
  if(tables.fail.has(n.name))throw Error('simulated_storage_failure');
  for(const item of n.executeOnce?items.slice(0,1):items){
   if(n.parameters.operation==='get'){out.push(...tables.rows[table].map(json=>({json:structuredClone(json)})));continue;}
   const row={id:tables.nextId++};
   for(const [column,value]of Object.entries(n.parameters.columns.value)){row[column]=resolve(value,item.json);if(typeof row[column]!=='string')throw Error('column_type '+column);}
   tables.rows[table].push(row);out.push({json:structuredClone(row)});
  }
  return out;
 }
 async function visit(name,items){
  const n=workflow.nodes.find(x=>x.name===name);visited.push(name);
  let branch=0;
  try{outputs[name]=await body(n,items);if(!outputs[name].length&&n.alwaysOutputData)outputs[name]=[{json:{}}];}
  catch(error){
   errors[name]=error.message;outputs[name]=[{json:{error:error.message}}];
   if(n.onError==='continueErrorOutput')branch=1;else if(n.onError!=='continueRegularOutput')throw error;
  }
  if(outputs[name].length)for(const next of workflow.connections[name]?.main[branch]??[])await visit(next.node,outputs[name]);
 }
 await visit('Manual showcase start',[]);
 return {outputs,errors,visited,last:outputs[visited.at(-1)][0].json,lastNode:visited.at(-1)};
}
module.exports={createTables,execute,runCode,codeOf};
