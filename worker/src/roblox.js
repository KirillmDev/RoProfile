import {cloudHeadshot,cloudUser} from "./open-cloud.js";
import {createCache,UpstreamError} from "./cache.js";
import {createProviders,validUser,validCount,validThumbnail} from "./providers.js";
export const cache=createCache();
const publicGet=createProviders(cache.request);
export function username(n){const x=String(n||"").trim().replace(/^@/,"");if(!/^[a-z0-9_]{1,20}$/i.test(x))throw Error("Invalid Roblox username");return x;}
const opts={ttl:1800,stale:86400};
export async function resolveUserId(n,env={}){
 const name=username(n);
 const alias=await cache.read("username:"+name.toLowerCase(),async()=>{
  const d=await cache.request("https://users.roblox.com/v1/usernames/users",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({usernames:[name],excludeBannedUsers:false})});
  if(!Array.isArray(d?.data))throw new UpstreamError(503);
  if(!d.data.length)return {missing:true};
  if(!Number.isSafeInteger(d.data[0].id)||d.data[0].id<=0)throw new UpstreamError(503);
  return {id:d.data[0].id};
 },{ttl:3600,stale:86400,kv:env.ROPROFILE_CACHE});
 if(alias.value.missing)throw Error("User not found");
 return alias.value.id;
}
export async function user(n,env={}){return userById(await resolveUserId(n,env),env);}
export async function userById(id,env={}){
 if(!Number.isSafeInteger(id)||id<=0)throw new UpstreamError(400);
 const data=await cache.read("user:"+id,async()=>{
  return publicGet("https://users.roblox.com/v1/users/"+id,env,env.ROBLOX_OPEN_CLOUD_API_KEY?()=>cloudUser(id,env.ROBLOX_OPEN_CLOUD_API_KEY,cache.request):null,d=>validUser(d,id));
 },{...opts,kv:env.ROPROFILE_CACHE});
 return {...data.value,_cache:{stale:data.stale,updatedAt:new Date(data.storedAt).toISOString()}};
}
export async function thumbnail(id,full=false,env={}){
 const kind=full?"avatar":"avatar-headshot";
 return cache.read(kind+":"+id,async()=>{
  const endpoint="https://thumbnails.roblox.com/v1/users/"+kind+"?userIds="+id+"&size=420x420&format=Png&isCircular=false";
  const d=await publicGet(endpoint,env,!full&&env.ROBLOX_OPEN_CLOUD_API_KEY?async()=>({data:[{targetId:id,state:"Completed",imageUrl:await cloudHeadshot(id,env.ROBLOX_OPEN_CLOUD_API_KEY,cache.request)}]}):null,d=>validThumbnail(d,id));
  return d.data[0].imageUrl;
 },{ttl:900,stale:86400,kv:env.ROPROFILE_CACHE});
}
export async function stats(id,env={}){
 const b="https://friends.roblox.com/v1/users/"+id;
 const results=await Promise.allSettled([...["friends","followers","followings"].map(k=>cache.read(k+":"+id,async()=>{const d=await publicGet(b+"/"+k+"/count",env,null,validCount);return d.count;},{ttl:600,stale:86400,kv:env.ROPROFILE_CACHE})),thumbnail(id,false,env)]);
 const v=i=>results[i].status==="fulfilled"?results[i].value:null;
 const entries=results.filter(x=>x.status==="fulfilled").map(x=>x.value);
 return {connections:v(0)?.value??null,followers:v(1)?.value??null,following:v(2)?.value??null,avatar:v(3)?.value??null,cache:{stale:entries.some(x=>x.stale),partial:entries.length<4,updatedAt:entries.length?new Date(Math.min(...entries.map(x=>x.storedAt))).toISOString():null}};
}
export function freshness(u,s){
 const dates=[u?._cache?.updatedAt,s?.cache?.updatedAt].filter(Boolean).sort();
 return {stale:!!(u?._cache?.stale||s?.cache?.stale),partial:!!s?.cache?.partial||u?.hasVerifiedBadge==null||u?.isBanned==null,updatedAt:dates[0]||null};
}
