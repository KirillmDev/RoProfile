import assert from "node:assert/strict";
import test from "node:test";
import {creatorStoreImages} from "../src/creator-store-images.js";

test("creator search uses the anonymous GET contract and returns verified texture IDs separately",async()=>{
 const listing=(id,textureId,verified=true,significand=0)=>({
  asset:{id,textureId,name:"A frame",assetTypeId:13},
  creator:{name:"Artist",creator:"user/26",verified},
  creatorStoreProduct:{purchasePrice:{quantity:{significand}}}
 });
 const store={
  read:async(key,load)=>({value:await load()}),
  request:async(url,options)=>{
   const endpoint=new URL(url);
   assert.equal(endpoint.origin+endpoint.pathname,"https://apis.roblox.com/toolbox-service/v2/assets:search");
   assert.deepEqual(options,{method:"GET",redirect:"manual"});
   assert.deepEqual(Object.fromEntries(endpoint.searchParams),{
    searchCategoryType:"Decal",query:"frame",maxPageSize:"16",maxPriceCents:"0",
    sortCategory:"Trending",includeOnlyVerifiedCreators:"true",pageToken:"cursor&private=false"
   });
   return {nextPageToken:"next",creatorStoreAssets:[
    listing(13,675),{...listing("41",0),creator:{name:"Community",creator:"group/42",verified:true}},listing(14,9,false),listing(15,9,true,75),
    {...listing(16,9),asset:{id:16,assetTypeId:10}},null
   ]};
  }
 };
 const params=new URLSearchParams({query:"frame",sort:"Trending",verified:"true",pageToken:"cursor&private=false"});
 const result=await creatorStoreImages(params,store);
 assert.deepEqual(result,{items:[
  {value:"https://create.roblox.com/store/asset/13",imageId:"675",name:"A frame",author:"Artist",creatorType:"user",creatorId:"26"},
  {value:"https://create.roblox.com/store/asset/41",imageId:"",name:"A frame",author:"Community",creatorType:"group",creatorId:"42"}
 ],next:"next"});
 await assert.rejects(creatorStoreImages(new URLSearchParams("query=frame&sort=Other"),store),{status:400});
});

test("listing lookup returns only the matching decal's verified Image ID",async()=>{
 const params=new URLSearchParams("listingId=123");
 const run=asset=>creatorStoreImages(params,{
  read:async(key,load)=>({value:await load()}),
  request:async url=>{
   assert.equal(url,"https://apis.roblox.com/toolbox-service/v2/assets/123");
   return {asset};
  }
 });
 assert.deepEqual(await run({id:123,assetTypeId:13,textureId:456}),{imageId:"456"});
 assert.deepEqual(await run({id:124,assetTypeId:13,textureId:456}),{imageId:""});
 assert.deepEqual(await run({id:123,assetTypeId:13,textureId:0}),{imageId:""});
});
