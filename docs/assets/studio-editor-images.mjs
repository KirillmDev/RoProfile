export function parseImageAsset(value){
 const input=value.trim();
 const id=input.match(/^(?:rbxassetid:\/\/)?([1-9]\d{0,17})$/i)?.[1];
 if(id)return {id,store:false};
 try{
  const url=new URL(input);
  if(url.origin!=="https://create.roblox.com"||url.username||url.password)return null;
  const id=url.pathname.match(/^\/store\/asset\/([1-9]\d{0,17})(?:\/[^/]+)?\/?$/)?.[1];
  return id?{id,store:true}:null;
 }catch{return null;}
}

export function thumbnailLoader(fetcher=fetch){
 const entries=new Map(),pending=new Map();
 let timer;
 async function flush(){
  const batch=[...pending].slice(0,8);
  for(const [id] of batch)pending.delete(id);
  let images={},ttl=60_000;
  try{
   const response=await fetcher("https://api.roprofile.fun/api/asset-thumbnails?ids="+batch.map(([id])=>id).join(","),{
    credentials:"omit",signal:AbortSignal.timeout(8000)
   });
   if(response.ok){images=(await response.json()).images??{};ttl=300_000;}
   else if(response.status===429)ttl=Math.max(ttl,(Number(response.headers.get("Retry-After"))||0)*1000);
  }catch{}
  for(const [id,resolve] of batch){
   let href=null;
   try{
    const url=new URL(images[id]);
    if(url.protocol==="https:"&&url.hostname.endsWith(".rbxcdn.com")&&!url.username&&!url.password&&!url.port)href=url.href;
   }catch{}
   entries.get(id).expires=Date.now()+ttl;
   resolve(href);
  }
  if(pending.size)timer=setTimeout(flush,25);else timer=undefined;
 }
 return id=>{
  if(!/^[1-9]\d{0,15}$/.test(id)||!Number.isSafeInteger(Number(id)))return Promise.resolve(null);
  const entry=entries.get(id);
  if(entry?.expires>Date.now())return entry.promise;
  if(entries.size>=160){
   const oldest=[...entries].find(([,value])=>value.expires!==Infinity);
   if(!oldest)return Promise.resolve(null);
   entries.delete(oldest[0]);
  }
  const promise=new Promise(resolve=>pending.set(id,resolve));
  entries.set(id,{promise,expires:Infinity});
  if(!timer)timer=setTimeout(flush,25);
  return promise;
 };
}
