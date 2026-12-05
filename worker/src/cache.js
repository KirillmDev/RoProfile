// Public data only. No credentials, Discord interactions or fictional reports.
export class UpstreamError extends Error {
 constructor(status,retryAfter=0,transient=false){super("API "+status);this.status=status;this.retryAfter=retryAfter;this.transient=transient;}
}
export function retryDelay(value,now=Date.now()){
 if(!value)return 0;
 const n=Number(value);return Math.max(0,Number.isFinite(n)?n*1000:Date.parse(value)-now||0);
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export function createCache({fetcher=(url,options)=>globalThis.fetch(url,options),clock=Date.now,wait=sleep,shared=()=>globalThis.caches?.default,limit=256}={}){
 const memory=new Map(),pending=new Map(),cooldowns=new Map();let active=0;
 const put=(key,entry)=>{memory.delete(key);memory.set(key,entry);while(memory.size>limit)memory.delete(memory.keys().next().value);};
 const validEntry=e=>e?.value!=null&&Number.isFinite(e.storedAt)&&Number.isFinite(e.freshUntil)&&Number.isFinite(e.expiresAt)&&e.storedAt<=e.freshUntil&&e.freshUntil<=e.expiresAt&&e.expiresAt>clock();
 const cacheKey=key=>new Request("https://roprofile.robloxtop1742.workers.dev/_internal-cache/v1/"+encodeURIComponent(key));
 async function request(endpoint,opts={},deadline=clock()+10000){
  const host=new URL(endpoint).hostname; const started=clock();
  for(let attempt=0;attempt<2;attempt++){
   if((cooldowns.get(host)||0)>clock())throw new UpstreamError(429,cooldowns.get(host)-clock());
   for(let n=0;active>=16&&n<8&&deadline-clock()>350;n++)await wait(100);
   if(active>=16)throw new UpstreamError(503);
   if((cooldowns.get(host)||0)>clock())throw new UpstreamError(429,cooldowns.get(host)-clock());
   const remaining=deadline-clock();if(remaining<100)throw new UpstreamError(503);
   let response,error,failure;
   active++;
   try{response=await fetcher(endpoint,{...opts,signal:AbortSignal.timeout(Math.min(4500,remaining))});if(response.ok){const value=await response.json();console.info(JSON.stringify({event:"upstream_success",host,durationMs:clock()-started}));return value;}error=new UpstreamError(response.status,retryDelay(response.headers.get("Retry-After"),clock()),[500,502,503,504].includes(response.status));try{await response.body?.cancel()}catch{}}
   catch(e){
    failure=e?.name;
    error=e instanceof UpstreamError?e:new UpstreamError(503,0,true);
   }
   finally{active--;}
   if(error.status===429){console.warn(JSON.stringify({event:"roblox_rate_limit",host,operation:new URL(endpoint).pathname.replace(/\d+/g,":id"),status:429,retryAfterMs:error.retryAfter}));error.retryAfter=Math.max(1000,error.retryAfter||30000)+500;cooldowns.set(host,clock()+error.retryAfter);throw error;}
   console.warn(JSON.stringify({event:"upstream_failure",host,status:error.status,httpStatus:response?.status,failure,attempt:attempt+1,durationMs:clock()-started}));if(attempt||![500,502,503,504].includes(error.status))throw error;
   const delay=Math.max(300+Math.floor(Math.random()*200),error.retryAfter||0);
   if(delay>1500||clock()+delay+100>=deadline)throw error;
   await wait(delay);
  }
 }
 async function read(key,loader,{ttl=300,stale=3600,kv=null}={}){
  let entry=memory.get(key),now=clock();
  if(entry&&entry.freshUntil>now){console.info("cache_hit memory");return {...entry,stale:false};}
  if(pending.has(key)){console.info("cache_hit coalesced");return pending.get(key);}
  const task=(async()=>{
   let store;try{store=shared();if(store){const res=await store.match(cacheKey(key));if(res){const disk=await res.json();if(validEntry(disk)&&(!validEntry(entry)||disk.storedAt>entry.storedAt))entry=disk;}}}catch{}
   now=clock();if(entry&&entry.freshUntil>now){put(key,entry);console.info("cache_hit shared");return {...entry,stale:false};}
   if(kv)try{const disk=await kv.get("rp:v1:"+key,"json");if(validEntry(disk)&&(!validEntry(entry)||disk.storedAt>entry.storedAt))entry=disk;}catch{}
   if(entry&&entry.freshUntil>clock()){put(key,entry);return {...entry,stale:false};}
   try{
    console.info("cache_miss");const value=await loader();
    if(value==null)throw new UpstreamError(503);
    const storedAt=clock();const actualTTL=value?.missing?30:ttl, actualStale=value?.missing?0:stale;const fresh={value,storedAt,freshUntil:storedAt+actualTTL*1000,expiresAt:storedAt+(actualTTL+actualStale)*1000};
    put(key,fresh);
    if(store)try{await store.put(cacheKey(key),Response.json(fresh,{headers:{"Cache-Control":"public, max-age="+(actualTTL+actualStale)}}));}catch{}
    if(kv && !value?.missing)try{await kv.put("rp:v1:"+key,JSON.stringify(fresh),{expirationTtl:Math.max(60,ttl+stale)});}catch{}
    return {...fresh,stale:false};
   }catch(e){
    if(entry&&entry.expiresAt>clock()&&(e instanceof UpstreamError)&&[429,500,502,503,504].includes(e.status)){console.info("cache_hit stale");return {...entry,stale:true};}
    throw e;
   }
  })();pending.set(key,task);try{return await task;}finally{pending.delete(key);}
 }
 return {request,read};
}
