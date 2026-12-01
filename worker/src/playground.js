import {endpointURL} from "../../docs/assets/playground-catalog.mjs";
import {cache} from "./roblox.js";
export async function playground(kind,id,env){
 const url=endpointURL(kind,id);
 const entry=await cache.read("playground:"+url,()=>cache.request(url,{redirect:"manual",headers:{Accept:"application/json"}}),{ttl:60,stale:300,kv:env.ROPROFILE_CACHE});
 return {url,data:entry.value,cache:{stale:entry.stale,updatedAt:new Date(entry.storedAt).toISOString()}};
}
