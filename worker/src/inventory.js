import {cache,resolveUserId} from "./roblox.js";
import {UpstreamError} from "./cache.js";
const validId=v=>/^\d{1,16}$/.test(String(v??""))&&Number.isSafeInteger(Number(v))&&Number(v)>0;
const positive=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER?v:null;
export function normalizeInventory(d,cursor=""){if(!Array.isArray(d?.data)||d.data.length>100)throw new UpstreamError(503);const items=[];let skipped=0;
 for(const item of d.data){if(!validId(item?.assetId)||typeof item.name!=="string"){skipped++;continue}items.push({id:String(item.assetId),name:item.name.slice(0,200),rap:positive(item.recentAveragePrice)})}
 const next=typeof d.nextPageCursor==="string"&&d.nextPageCursor.length<=1024&&d.nextPageCursor!==cursor?d.nextPageCursor:null;
 return {items,nextCursor:next,partial:skipped>0||!!d.nextPageCursor&&!next};
}
export async function publicInventory(q,env,request=(u,o)=>cache.request(u,o),resolve=(name,e)=>resolveUserId(name,e)){
 const raw=String(q.get("user")??"").trim(),cursor=q.get("cursor")||"";
 if(!raw||raw.length>500||cursor.length>1024)throw new UpstreamError(400);
 let id=raw;if(!validId(raw)){if(!/^@?[A-Za-z0-9_]{1,20}$/.test(raw))throw new UpstreamError(400);try{id=String(await resolve(raw,env))}catch(e){if(e.message==="User not found")throw new UpstreamError(404);throw e}}
 if(!validId(id))throw new UpstreamError(400);
 const params=new URLSearchParams({limit:"100",sortOrder:"Asc"});if(cursor)params.set("cursor",cursor);
 // Do not cache inventory ownership: a user may change their visibility at any moment.
 const response=await request("https://inventory.roblox.com/v1/users/"+id+"/assets/collectibles?"+params,{redirect:"manual"});
 return {...normalizeInventory(response,cursor),userId:id,updatedAt:new Date().toISOString()};
}
