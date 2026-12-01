'use strict';
// Supplied policy disables live calls. Ledger implementation must coordinate all projects.
function createJev({policy,budget,transport=globalThis.fetch,environment=process.env,recordCost}={}) {
 return async request=>{
  if(!policy?.liveEnabled)throw Error('JUDGE_UNAVAILABLE');
  if(!budget?.reserve || !budget?.settle || typeof recordCost!=='function')throw Error('BUDGET');
  if(!environment.TYPESAFE_API_KEY || !environment.BILLCHECK_JEV_URL)throw Error('JUDGE_UNAVAILABLE');
  const url=new URL(environment.BILLCHECK_JEV_URL);
  if(url.protocol!=='https:'||url.hostname!=='api.typesafe.ai'||url.pathname!=='/v1/systemone'||url.username||url.password||url.search)throw Error('JUDGE_UNAVAILABLE');
  const body=JSON.stringify(request);
  // UTF-8 bytes upper-bound text tokens, with shared state charged for both questions.
  if(Buffer.byteLength(body,'utf8')*2>60000)throw Error('BUDGET');
  const reservation=await budget.reserve(policy.reservationUsd);if(!reservation)throw Error('BUDGET');
  let costUsd=policy.reservationUsd,known=false;
  try{
   const response=await transport(url.toString(),{method:'POST',headers:{Authorization:`Bearer ${environment.TYPESAFE_API_KEY}`,'Content-Type':'application/json'},body,signal:AbortSignal.timeout(10000),redirect:'error'});
   if(!response.ok)throw Error('JUDGE_UNAVAILABLE');
   const raw=await response.json();const tokens=raw?.usage?.input_tokens;
   if(!Number.isSafeInteger(tokens)||tokens<0||raw.model!==policy.model)throw Error('JUDGE_INVALID');
   costUsd=tokens*0.042/1000000;known=true;
   await budget.settle(reservation,costUsd);
   await recordCost({reservation,costUsd,known:true,model:raw.model});return raw;
  }catch{
   // Unknown usage retains its full reservation. No automatic retry.
   await recordCost({reservation,costUsd,known,model:policy.model});throw Error('JUDGE_UNAVAILABLE');
  }
 };
}
module.exports={createJev};
