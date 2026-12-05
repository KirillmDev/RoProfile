import assert from "node:assert/strict";
import test from "node:test";
import {creatorStoreImages} from "../src/creator-store-images.js";

test("creator search uses the anonymous GET contract and returns verified texture IDs separately",async()=>{
 const listing=(id,textureId,verified=true,significand=0)=>({
  asset:{id,textureId,name:"A frame",assetTypeId:13},
  creator:{name:"Artist",verified},
  creatorStoreProduct:{purchasePrice:{quantity:{significand}}}
 });
 const store={
  read:async(key,load)=>({value:await load()}),
  request:async(url,options)=>{
   const endpoint=new URL(url);
   assert.equal(endpoint.origin+endpoint.pathname,"https://apis.roblox.com/toolbox-service/v2/assets:search");
   assert.deepEqual(options,{method:"GET",credentials:"omit",redirect:"error"});
   assert.deepEqual(Object.fromEntries(endpoint.searchParams),{
    searchCategoryType:"Decal",query:"frame",maxPageSize:"16",maxPriceCents:"0",
    sortCategory:"Trending",includeOnlyVerifiedCreators:"true",pageToken:"cursor&private=false"
   });
   return {nextPageToken:"next",creatorStoreAssets:[
    listing(13,675),listing("41",0),listing(14,9,false),listing(15,9,true,75),
    {...listing(16,9),asset:{id:16,assetTypeId:10}},null
   ]};
  }
 };
 const params=new URLSearchParams({query:"frame",sort:"Trending",verified:"true",pageToken:"cursor&private=false"});
 const result=await creatorStoreImages(params,store);
 assert.deepEqual(result,{items:[
  {value:"https://create.roblox.com/store/asset/13",imageId:"675",name:"A frame",author:"Artist"},
  {value:"https://create.roblox.com/store/asset/41",imageId:"",name:"A frame",author:"Artist"}
 ],next:"next"});
 await assert.rejects(creatorStoreImages(new URLSearchParams("query=frame&sort=Other"),store),{status:400});
});
