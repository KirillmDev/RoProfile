import assert from "node:assert/strict";
import test from "node:test";
import {creatorStoreImages} from "../src/creator-store-images.js";

test("creator search uses a fixed anonymous Decal endpoint and normalizes listings",async()=>{
 const store={
  read:async(key,load)=>({value:await load()}),
  request:async(url,options)=>{
   assert.equal(url,"https://apis.roblox.com/toolbox-service/v2/assets:search");
   assert.equal(options.redirect,"error");
   assert.equal(options.credentials,"omit");
   assert.deepEqual(JSON.parse(options.body),{
    searchCategoryType:"Decal",query:"frame",maxPageSize:16,maxPriceCents:0,
    sortCategory:"Trending",includeOnlyVerifiedCreators:true
   });
   return {nextPageToken:"next",creatorStoreAssets:[
    {asset:{id:"13",name:"A frame",type:"Decal"},creator:{name:"Artist"}},
    {asset:{id:"14",type:"Model"}},null
   ]};
  }
 };
 const result=await creatorStoreImages(new URLSearchParams("query=frame&sort=Trending&verified=true"),store);
 assert.deepEqual(result,{items:[{value:"https://create.roblox.com/store/asset/13",name:"A frame",author:"Artist"}],next:"next"});
 await assert.rejects(creatorStoreImages(new URLSearchParams("query=frame&sort=Other"),store),{status:400});
});
