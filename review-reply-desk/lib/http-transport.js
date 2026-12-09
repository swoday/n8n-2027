'use strict';
module.exports=async(body,{signal})=>{
 const key=process.env.TYPESAFE_API_KEY;if(!key)throw Error('JUDGE_UNAVAILABLE');
 const response=await fetch('https://api.typesafe.ai/v1/systemone',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),signal});
 if(!response.ok)throw Error('JUDGE_UNAVAILABLE');return response.json();
};
