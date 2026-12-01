import test from "node:test";
import assert from "node:assert/strict";
import {createCache} from "../src/cache.js";
import {cloudHeadshot,cloudUser} from "../src/open-cloud.js";
test("KV shares cached public data between instances",async()=>{
 const map=new Map();const kv={get:async k=>map.get(k),put:async(k,v)=>map.set(k,JSON.parse(v))};
 await createCache({shared:()=>null}).read("x",async()=>42,{kv});
 const result=await createCache({shared:()=>null}).read("x",async()=>{throw Error("unexpected upstream");},{kv});
 assert.equal(result.value,42);
});
test("KV failure does not prevent successful requests",async()=>{
 const kv={get:async()=>{throw Error("quota");},put:async()=>{throw Error("quota");}};
 assert.equal((await createCache({shared:()=>null}).read("x",async()=>42,{kv})).value,42);
});
test("Open Cloud validates and polls operation",async()=>{
 let calls=0;const result=await cloudHeadshot(1,"test-key",async(url,opts)=>{
 assert.equal(new URL(url).hostname,"apis.roblox.com");assert.equal(opts.headers["x-api-key"],"test-key");
 return ++calls===1?{path:"users/1/operations/abc",done:false}:{done:true,response:{imageUri:"https://tr.rbxcdn.com/test/AvatarHeadshot/Png"}};
 },async()=>{});
 assert.equal(calls,2);assert.match(result,/AvatarHeadshot/);
});
test("Open Cloud rejects foreign operation paths",async()=>{
 await assert.rejects(cloudHeadshot(1,"test-key",async()=>({path:"https://example.com",done:false}),async()=>{}));
});

test("Cloud user preserves unknown status and validates identity",async()=>{
 const u=await cloudUser(1,"test-key",async(url,opts)=>{assert.equal(url,"https://apis.roblox.com/cloud/v2/users/1");assert.equal(opts.redirect,"manual");return {id:"1",name:"Roblox",displayName:"Roblox",createTime:"2006-02-27T00:00:00Z"};});
 assert.equal(u.hasVerifiedBadge,null);assert.equal(u.isBanned,null);assert.equal(u.id,1);
 await assert.rejects(cloudUser(1,"test-key",async()=>({id:"2"})));
});
