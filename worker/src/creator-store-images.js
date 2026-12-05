import {searchCreatorStore} from "../../docs/assets/studio-editor-images.mjs";
import {cache} from "./roblox.js";
import {UpstreamError} from "./cache.js";

export async function creatorStoreImages(params,store=cache){
 const query=(params.get("query")??"").trim(),sort=params.get("sort")??"Relevance";
 const verified=params.get("verified")??"false",pageToken=params.get("pageToken")??"";
 if(query.length<2||query.length>80||pageToken.length>2048||
  !["Relevance","Trending","UpdatedTime"].includes(sort)||!["true","false"].includes(verified))throw new UpstreamError(400);
 const options={query,sort,verified:verified==="true",pageToken};
 const result=await store.read("creator-store-images:v1:"+JSON.stringify(options),()=>{
  return searchCreatorStore(options,async(url,request)=>{
   const json=await store.request(url,{...request,redirect:"error"});
   return {ok:true,json:async()=>json};
  });
 },{ttl:90,stale:0});
 return result.value;
}
