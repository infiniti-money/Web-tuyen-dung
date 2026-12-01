// Pure transport functions with injected providers. No network in tests.
export async function deliverEmail(send:()=>Promise<{ok:boolean,status:number}>){
 const result=await send();
 if(!result.ok)throw Error("email_provider_http_"+result.status);
}
export async function deliverPush<T>(subs:T[],allowed:(sub:T)=>boolean,send:(sub:T)=>Promise<unknown>,onError:(error:unknown)=>void){
 let success=0;
 for(const sub of subs.slice(0,8)){
  if(!allowed(sub))continue;
  try{await send(sub);success++}catch(error){onError(error)}
 }
 if(!success)throw Error("push_no_active_subscriptions");
 return success;
}

// A duplicate atomic claim never invokes the outbound provider.
export async function claimDelivery<T>(claim:()=>PromiseLike<{data:T|null,error:{code?:string}|null}>):Promise<T|null>{
 const result=await claim();if(result.error){if(result.error.code==="23505")return null;throw Error("delivery_claim_failed")}if(!result.data)throw Error("delivery_claim_empty");return result.data;
}
