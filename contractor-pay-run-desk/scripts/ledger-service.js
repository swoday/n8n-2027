'use strict';
// Reference service: inject real trusted source/session adapters for deployment.
// The command-line mode is explicitly synthetic and refuses to start by default.
const http=require('node:http'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const {dispatch}=require('../lib/engine'),{hash}=require('../lib/snapshot'),{openRepository}=require('./sqlite-repository'),{loadData,adapterFor}=require('./fixture-runner');
function same(a,b){if(typeof a!=='string'||typeof b!=='string')return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&crypto.timingSafeEqual(x,y);}
function handler({repo,policy,adaptersFor,authenticate,signingSecret,clock=()=>new Date().toISOString(),env=()=>process.env,sourceHash}){
 return async(req,res)=>{
  const reply=(status,body)=>{res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(body));};
  if(req.method!=='POST'||req.url!=='/dispatch')return reply(404,{code:'UNKNOWN_PATH'});
  try{
   let body='',bytes=0;for await(const chunk of req){bytes+=chunk.length;if(bytes>1024*1024)return reply(413,{code:'SCHEMA_INVALID'});body+=chunk;}
   let e;try{e=JSON.parse(body);}catch{return reply(400,{code:'SCHEMA_INVALID'});}
   if(!e||e.buildSha256!==sourceHash)return reply(409,{code:'BUILD_MISMATCH'});
   const envelope=e.envelope;if(!envelope?.payload?.runRef)return reply(400,{code:'SCHEMA_INVALID'});
   const adapters=adaptersFor(envelope.payload.runRef);if(!adapters)return reply(503,{code:'TRUSTED_SOURCE_ADAPTER_REQUIRED'});
   const identity=await authenticate(req);if(envelope.action!=='approve'&&!identity)return reply(401,{code:'AUTHENTICATION_REQUIRED'});
   const trusted={...adapters,authenticateOperator:()=>identity};
   const got=await dispatch(envelope,{repo,policy,adapters:trusted,clock,env,signingSecret});
   return reply(200,{...got,buildSha256:sourceHash});
  }catch{return reply(503,{code:'SERVICE_FAILURE'});}
 };
}
function main(){if(process.env.PAYRUN_REFERENCE_FIXTURES!=='true')throw Error('SYNTHETIC_MODE_REQUIRED');const file=process.env.PAYRUN_LEDGER_FILE;if(!file||!process.env.PAYRUN_OPERATOR_SESSIONS)throw Error('CONFIGURATION_REQUIRED');const sessions=JSON.parse(process.env.PAYRUN_OPERATOR_SESSIONS);if(!Array.isArray(sessions)||sessions.some(s=>typeof s.token!=='string'||s.token.length<32||typeof s.identityRef!=='string'))throw Error('CONFIGURATION_REQUIRED');const secret=process.env.PAYRUN_SLACK_SIGNING_SECRET;if(!secret||secret.length<16)throw Error('CONFIGURATION_REQUIRED');
 const data=loadData(),cases=JSON.parse(fs.readFileSync(path.join(__dirname,'../tests/fixtures/inputs.json'),'utf8')).cases,selected=cases.find(c=>c.caseRef===process.env.PAYRUN_REFERENCE_CASE);if(!selected)throw Error('SYNTHETIC_CASE_REQUIRED');const repo=openRepository(file),sources=new Map();repo.driver.seed(selected.initialState);sources.set(selected.orderedActions[0].payload.runRef,adapterFor(selected,data));
 const {runtimeHash}=require('./build-workflow');const server=http.createServer(handler({repo,policy:data.policy,adaptersFor:ref=>sources.get(ref),authenticate:req=>{const s=sessions.find(s=>same(req.headers.authorization,'Bearer '+s.token));return s?.identityRef||null;},signingSecret:secret,sourceHash:runtimeHash()}));const port=Number(process.env.PAYRUN_LEDGER_PORT||8787);if(!Number.isInteger(port)||port<1024||port>65535)throw Error('CONFIGURATION_REQUIRED');server.listen(port,'127.0.0.1');server.on('error',()=>{process.stderr.write('SERVICE_START_FAILED\n');process.exitCode=1;repo.close();});for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>{repo.close();process.exit(0);}));
}
if(require.main===module){try{main();}catch{console.error('SERVICE_NOT_STARTED: trusted configuration and explicit synthetic mode required.');process.exitCode=1;}}
module.exports={handler,same};
