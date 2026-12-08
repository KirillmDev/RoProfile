import {cache} from "./roblox.js";
import {UpstreamError} from "./cache.js";

const assetId=value=>{
 if(typeof value!=="string"&&!Number.isSafeInteger(value))return "";
 return /^[1-9]\d{0,17}$/.test(String(value))?String(value):"";
};

export async function creatorStoreImages(params,store=cache){
 const listing=params.get("listingId");
 if(listing!==null){
  const id=assetId(listing);
  if(!id||params.size!==1)throw new UpstreamError(400);
  const result=await store.read("creator-store-image:v2:"+id,async()=>{
   const data=await store.request("https://apis.roblox.com/toolbox-service/v2/assets/"+id,{method:"GET",redirect:"manual"});
   const asset=data?.asset;
   if(assetId(asset?.id)!==id||asset.assetTypeId!==13)throw new UpstreamError(503);
   const imageId=assetId(asset.textureId);
   return {imageId,missing:!imageId};
  },{ttl:300,stale:0});
  return {imageId:result.value.imageId};
 }
 const query=(params.get("query")??"").trim(),sort=params.get("sort")??"Relevance";
 const verified=params.get("verified")??"false",pageToken=params.get("pageToken")??"";
 if(query.length<2||query.length>80||pageToken.length>2048||
  !["Relevance","Trending","UpdatedTime"].includes(sort)||!["true","false"].includes(verified))throw new UpstreamError(400);
 const search=new URLSearchParams({searchCategoryType:"Decal",query,maxPageSize:"16",maxPriceCents:"0",
  sortCategory:sort,includeOnlyVerifiedCreators:verified});
 if(pageToken)search.set("pageToken",pageToken);
 const result=await store.read("creator-store-images:v3:"+search,async()=>{
  const data=await store.request("https://apis.roblox.com/toolbox-service/v2/assets:search?"+search,{
   method:"GET",redirect:"manual"
  });
  if(!Array.isArray(data?.creatorStoreAssets)){
   console.warn(JSON.stringify({event:"creator_store_response_shape",hasAssets:typeof data?.creatorStoreAssets}));
   throw new UpstreamError(503);
  }
  const items=data.creatorStoreAssets.slice(0,16).flatMap(item=>{
   const {asset,creator,creatorStoreProduct}=item??{};
   const id=assetId(asset?.id);
   if(!id||asset.assetTypeId!==13||creatorStoreProduct?.purchasePrice?.quantity?.significand!==0||
    (verified==="true"&&creator?.verified!==true))return [];
   const identity=/^(user|group)\/([1-9]\d{0,17})$/.exec(creator?.creator??"");
   return [{value:"https://create.roblox.com/store/asset/"+id,imageId:assetId(asset.textureId),
    name:typeof asset.name==="string"?asset.name.slice(0,120):"",
    author:typeof creator?.name==="string"?creator.name.slice(0,120):"",
    creatorType:identity?.[1]??"",creatorId:identity?.[2]??""}];
  });
  const next=typeof data.nextPageToken==="string"&&data.nextPageToken.length<=2048?data.nextPageToken:"";
  return {items,next};
 },{ttl:90,stale:0});
 return result.value;
}
