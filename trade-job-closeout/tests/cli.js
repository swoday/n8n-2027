'use strict';
// Exercise the actual CLI entry points without child processes.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),D=require('../scripts/source-digest');
function loader(entry,args=[],runtimeOnly=false){const cache=new Map(),logs=[],errors=[],processShim={argv:['node',entry,...args],env:{},exitCode:0},context=vm.createContext({process:processShim,console:{log:(...v)=>logs.push(v.join(' ')),error:(...v)=>errors.push(v.join(' '))}});let main;
 function load(file){if(runtimeOnly&&/answer-key|labels\.json/.test(file))throw Error('boundary');if(cache.has(file))return cache.get(file).exports;const module={exports:{}};cache.set(file,module);if(!main)main=module;if(file.endsWith('.json')){module.exports=JSON.parse(fs.readFileSync(file,'utf8'));return module.exports;}
  const local=name=>{if(!name.startsWith('.')){if(runtimeOnly)throw Error('host dependency');return require(name);}let resolved=path.resolve(path.dirname(file),name);if(!/\.(?:js|json)$/.test(resolved))resolved+='.js';return load(resolved);};local.main=main;
  context.__args={require:local,module,file,dir:path.dirname(file)};new vm.Script('(function(require,module,exports,__filename,__dirname){'+fs.readFileSync(file,'utf8')+'\n})(__args.require,__args.module,__args.module.exports,__args.file,__args.dir);').runInContext(context,{timeout:5000});return module.exports;
 }
 const exported=load(path.resolve(D.root,entry));return {exported,processShim,logs,errors};
}
function cli(file,args=[]){const r=loader(file,args);return {status:r.processShim.exitCode,stdout:r.logs.join('\n'),stderr:r.errors.join('\n'),gateEnabled:r.processShim.env.GATE_ENABLED};}
module.exports={cli,loader};
