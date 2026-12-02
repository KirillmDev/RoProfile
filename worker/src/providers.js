import {UpstreamError} from "./cache.js";
// Explicit opt-in, fixed public GET routes only. No credentials or caller-supplied headers.
export function proxyURL(endpoint){
 const u=new URL(endpoint);
 if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash)return null;
 const valid=(u.hostname==="users.roblox.com"&&/^\/v1\/users\/\d+$/.test(u.pathname)&&!u.search)
 ||(u.hostname==="friends.roblox.com"&&/^\/v1\/users\/\d+\/(friends|followers|followings)\/count$/.test(u.pathname)&&!u.search)
 ||(u.hostname==="thumbnails.roblox.com"&&/^\/v1\/users\/(avatar|avatar-headshot)$/.test(u.pathname)&&/^\d+$/.test(u.searchParams.get("userIds")||"")&&u.searchParams.get("size")==="420x420"&&u.searchParams.get("format")==="Png"&&u.searchParams.get("isCircular")==="false"&&[...u.searchParams.keys()].length===4);
 const market=(u.hostname==="apis.roblox.com"&&/^\/marketplace-sales\/v1\/item\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/resale-data$/i.test(u.pathname)&&!u.search)||(u.hostname==="catalog.roblox.com"&&/^\/v1\/catalog\/items\/\d+\/details$/.test(u.pathname)&&u.search==="?itemType=Asset");
 if(!valid&&!market)return null;
 u.hostname=u.hostname.replace(".roblox.com",".rotunnel.com");return u.href;
}
export function createProviders(request,clock=Date.now){
 let blockedUntil=0;
 return async function publicGet(endpoint,env={},officialFallback=null,validate=x=>x){
  try{return validate(await request(endpoint,{redirect:"manual"}));}
  catch(primary){
   if(primary.status===429||!primary.transient||primary.retryAfter>0)throw primary;
   if(officialFallback){try{return await officialFallback();}catch(e){if(e.status===429||e.retryAfter>0)throw e;}}
   if(env.ROTUNNEL_ENABLED!=="true"||clock()<blockedUntil)throw primary;
   const proxy=proxyURL(endpoint);if(!proxy)throw primary;
   try{const value=validate(await request(proxy,{redirect:"manual"},clock()+5000));console.info("provider_fallback_success rotunnel");return value;}
   catch(e){blockedUntil=clock()+Math.max(60000,e.retryAfter||0);console.warn("provider_fallback_failed rotunnel",e.status||503);if(e.status===429)throw e;throw primary;}
  }
 };
}
export function validUser(d,id){if(String(d?.id)!==String(id)||typeof d.name!=="string"||typeof d.displayName!=="string"||!Number.isFinite(Date.parse(d.created)))throw new UpstreamError(503);return d;}
export function validCount(d){if(!Number.isSafeInteger(d?.count)||d.count<0)throw new UpstreamError(503);return d;}
export function validThumbnail(d,id){const item=d?.data?.[0];if(String(item?.targetId)!==String(id)||item.state!=="Completed"||typeof item.imageUrl!=="string")throw new UpstreamError(503);const u=new URL(item.imageUrl);if(u.protocol!=="https:"||!u.hostname.endsWith(".rbxcdn.com")||u.username||u.password||u.port)throw new UpstreamError(503);return d;}
