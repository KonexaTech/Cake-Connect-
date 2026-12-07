export function privateAccessReady(env,now=Date.now()){
 let origin;try{origin=new URL(env.DELIVERY_SERVICE_URL).origin;}catch{return false;}
 if(origin!=='https://konexa-delivery-private-staging.pages.dev')return typeof env.DELIVERY_API?.fetch!=='function';
 if(typeof env.DELIVERY_API?.fetch==='function')return true;
 const expiry=Date.parse(env.DELIVERY_ACCESS_EXPIRES_AT||'');
 return [env.DELIVERY_CF_ACCESS_CLIENT_ID,env.DELIVERY_CF_ACCESS_CLIENT_SECRET].every(x=>typeof x==='string'&&x.length>=16)&&Number.isFinite(expiry)&&expiry>now+30000;
}
const encode=value=>new TextEncoder().encode(value);
const hex=value=>[...new Uint8Array(value)].map(x=>x.toString(16).padStart(2,'0')).join('');
export async function deliveryRequest(env,path,domain,payload){
 if(!privateAccessReady(env))throw Error('Private delivery access unavailable or expired');
 const protocols={'/v1/delivery/jobs':'konexa-delivery-v1','/v1/delivery/source-verification':'konexa-delivery-proof-v1','/v1/delivery/source-tracking':'konexa-delivery-tracking-v1'};
 if(protocols[path]!==domain)throw Error('Invalid delivery protocol');
 const target=new URL(env.DELIVERY_SERVICE_URL);
 if(target.protocol!=='https:'||target.username||target.password||target.pathname!=='/'||target.search||target.hash)throw Error('Invalid private delivery origin');
 if(typeof env.DELIVERY_INTAKE_SECRET!=='string'||encode(env.DELIVERY_INTAKE_SECRET).length<32)throw Error('Missing delivery signing credential');
 const origin=new URL(env.DELIVERY_SERVICE_URL).origin,body=JSON.stringify(payload),timestamp=String(Math.floor(Date.now()/1000));
 const digest=hex(await crypto.subtle.digest('SHA-256',encode(body)));
 const canonical=[domain,'POST',path,'cake',timestamp,digest].join('\n');
 const key=await crypto.subtle.importKey('raw',encode(env.DELIVERY_INTAKE_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const headers={'content-type':'application/json','x-konexa-source':'cake','x-konexa-timestamp':timestamp,'x-konexa-signature':'v1='+hex(await crypto.subtle.sign('HMAC',key,encode(canonical)))};
 const bound=typeof env.DELIVERY_API?.fetch==='function';
 if(bound&&origin!=='https://konexa-delivery-private-staging.pages.dev')throw Error('Unexpected private delivery binding origin');
 if(!bound&&env.DELIVERY_CF_ACCESS_CLIENT_ID&&env.DELIVERY_CF_ACCESS_CLIENT_SECRET){headers['CF-Access-Client-Id']=env.DELIVERY_CF_ACCESS_CLIENT_ID;headers['CF-Access-Client-Secret']=env.DELIVERY_CF_ACCESS_CLIENT_SECRET;}
 const options={method:'POST',redirect:'manual',signal:AbortSignal.timeout(8000),headers,body};
 const response=bound?await env.DELIVERY_API.fetch(new Request(origin+path,options)):await fetch(origin+path,options);
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Invalid delivery response type');
 const reader=response.body?.getReader();let bytes=new Uint8Array();
 if(reader)try{for(;;){const {done,value}=await reader.read();if(done)break;if(bytes.length+value.length>4096)throw Error('Unbounded delivery acknowledgement');const next=new Uint8Array(bytes.length+value.length);next.set(bytes);next.set(value,bytes.length);bytes=next;}}finally{await reader.cancel().catch(()=>{});}
 return {status:response.status,body:JSON.parse(new TextDecoder().decode(bytes))};
}
