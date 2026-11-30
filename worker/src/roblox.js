import {cloudHeadshot} from "./open-cloud.js";
import {createCache,UpstreamError} from "./cache.js";
export const cache=createCache();
export function username(n){const x=String(n||"").trim().replace(/^@/,"");if(!/^[a-z0-9_]{1,20}$/i.test(x))throw Error("Invalid Roblox username");return x;}
const opts={ttl:1800,stale:86400};
export async function user(n,env={}){
 const name=username(n);
 const alias=await cache.read("username:"+name.toLowerCase(),async()=>{
  const d=await cache.request("https://users.roblox.com/v1/usernames/users",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({usernames:[name],excludeBannedUsers:false})});
  if(!d.data?.length)return {missing:true};
  return {id:d.data[0].id};
 },{ttl:3600,stale:86400,kv:env.ROPROFILE_CACHE});
 if(alias.value.missing)throw Error("User not found");
 const data=await cache.read("user:"+alias.value.id,()=>cache.request("https://users.roblox.com/v1/users/"+alias.value.id),{...opts,kv:env.ROPROFILE_CACHE});
 return {...data.value,_cache:{stale:data.stale,updatedAt:new Date(data.storedAt).toISOString()}};
}
export async function thumbnail(id,full=false,env={}){
 const kind=full?"avatar":"avatar-headshot";
 return cache.read(kind+":"+id,async()=>{
  if(!full&&env.ROBLOX_OPEN_CLOUD_API_KEY){try{return await cloudHeadshot(id,env.ROBLOX_OPEN_CLOUD_API_KEY,cache.request);}catch(err){console.warn("Open Cloud headshot unavailable",err?.status||"invalid-response");}}
  const d=await cache.request("https://thumbnails.roblox.com/v1/users/"+kind+"?userIds="+id+"&size=420x420&format=Png&isCircular=false");
  const item=d.data?.[0];if(!item?.imageUrl||item.state!=="Completed")throw new UpstreamError(503);
  const url=new URL(item.imageUrl);if(url.protocol!=="https:"||!url.hostname.endsWith(".rbxcdn.com"))throw new UpstreamError(503);
  return item.imageUrl;
 },{ttl:900,stale:86400,kv:env.ROPROFILE_CACHE});
}
export async function stats(id,env={}){
 const b="https://friends.roblox.com/v1/users/"+id;
 const results=await Promise.allSettled([...["friends","followers","followings"].map(k=>cache.read(k+":"+id,async()=>{const d=await cache.request(b+"/"+k+"/count");if(!Number.isFinite(d.count))throw new UpstreamError(503);return d.count;},{ttl:600,stale:86400,kv:env.ROPROFILE_CACHE})),thumbnail(id,false,env)]);
 const v=i=>results[i].status==="fulfilled"?results[i].value:null;
 const entries=results.filter(x=>x.status==="fulfilled").map(x=>x.value);
 return {connections:v(0)?.value??null,followers:v(1)?.value??null,following:v(2)?.value??null,avatar:v(3)?.value??null,cache:{stale:entries.some(x=>x.stale),partial:entries.length<4,updatedAt:entries.length?new Date(Math.min(...entries.map(x=>x.storedAt))).toISOString():null}};
}
export function freshness(u,s){
 const dates=[u?._cache?.updatedAt,s?.cache?.updatedAt].filter(Boolean).sort();
 return {stale:!!(u?._cache?.stale||s?.cache?.stale),partial:!!s?.cache?.partial,updatedAt:dates[0]||null};
}
