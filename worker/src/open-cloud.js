import {UpstreamError} from "./cache.js";
// Official GET long-running operation; credentials are sent only to apis.roblox.com.
export async function cloudHeadshot(id,key,request,wait=ms=>new Promise(r=>setTimeout(r,ms))){
 if(!/^\d+$/.test(String(id)))throw new UpstreamError(400);
 const base="https://apis.roblox.com/cloud/v2/";
 const opts={headers:{"x-api-key":key},redirect:"manual"};
 const deadline=Date.now()+6500;
 let op=await request(base+"users/"+id+":generateThumbnail?shape=SQUARE&format=PNG",opts,deadline);
 for(let n=0;!op.done&&n<4;n++){
  if(typeof op.path!=="string"||!new RegExp("^users/"+id+"/operations/[A-Za-z0-9_-]+$").test(op.path))throw new UpstreamError(503);
  await wait(500*(n+1));op=await request(base+op.path,opts,deadline);
 }
 if(!op.done||op.error||!op.response?.imageUri)throw new UpstreamError(503);
 const url=new URL(op.response.imageUri);
 if(url.protocol!=="https:"||!url.hostname.endsWith(".rbxcdn.com"))throw new UpstreamError(503);
 return url.href;
}

export function normalizeCloudUser(d,id){
 if(String(d?.id)!==String(id)||typeof d.name!=="string"||typeof d.displayName!=="string"||!Number.isFinite(Date.parse(d.createTime)))throw new UpstreamError(503);
 return {id:Number(id),name:d.name,displayName:d.displayName,created:d.createTime,description:typeof d.about==="string"?d.about:"",hasVerifiedBadge:typeof d.hasVerifiedBadge==="boolean"?d.hasVerifiedBadge:null,isBanned:typeof d.isBanned==="boolean"?d.isBanned:null};
}
export async function cloudUser(id,key,request){
 if(!/^\d+$/.test(String(id)))throw new UpstreamError(400);
 return normalizeCloudUser(await request("https://apis.roblox.com/cloud/v2/users/"+id,{headers:{"x-api-key":key},redirect:"manual"}),id);
}
