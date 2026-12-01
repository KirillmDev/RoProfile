import test from "node:test";
import assert from "node:assert/strict";
import {createCache,UpstreamError,retryDelay} from "../src/cache.js";
test("deduplicates concurrent reads and reuses fresh entries",async()=>{
 let calls=0;const c=createCache({shared:()=>null});const load=async()=>{calls++;return 42;};
 const result=await Promise.all(Array.from({length:20},()=>c.read("same",load)));
 assert.equal(calls,1);assert.equal(result[0].value,42);await c.read("same",load);assert.equal(calls,1);
});
test("stale fallback is bounded and labeled",async()=>{
 let now=1000;const c=createCache({clock:()=>now,shared:()=>null});
 await c.read("x",async()=>1,{ttl:1,stale:3});now=3000;
 const v=await c.read("x",async()=>{throw new UpstreamError(429);});assert.equal(v.stale,true);assert.equal(v.value,1);
 now=6000;await assert.rejects(c.read("x",async()=>{throw new UpstreamError(429);}));
});
test("429 honors cooldown without retrying",async()=>{
 let now=1000,calls=0;const c=createCache({clock:()=>now,shared:()=>null,fetcher:async()=>{calls++;return new Response("",{status:429,headers:{"Retry-After":"10"}});}});
 await assert.rejects(c.request("https://users.roblox.com/test"),{status:429});await assert.rejects(c.request("https://users.roblox.com/other"),{status:429});assert.equal(calls,1);
 assert.equal(retryDelay("10"),10000);
});
test("transient errors retry once",async()=>{
 let calls=0;const c=createCache({shared:()=>null,wait:async()=>{},fetcher:async()=>++calls===1?new Response("",{status:503}):Response.json({ok:true})});
 assert.deepEqual(await c.request("https://users.roblox.com/test"),{ok:true});assert.equal(calls,2);
});
test("does not cache failed or null results",async()=>{
 const c=createCache({shared:()=>null});await assert.rejects(c.read("x",async()=>null));assert.equal((await c.read("x",async()=>7)).value,7);
});

test("cooldown expires after Retry-After plus safety margin",async()=>{
 let now=1000,calls=0;const c=createCache({clock:()=>now,shared:()=>null,fetcher:async()=>++calls===1?new Response("",{status:429,headers:{"Retry-After":"5"}}):Response.json({ok:true})});
 await assert.rejects(c.request("https://users.roblox.com/test"),{status:429});now=6400;await assert.rejects(c.request("https://users.roblox.com/test"),{status:429});now=6500;assert.deepEqual(await c.request("https://users.roblox.com/test"),{ok:true});
});
for(const count of [10,50,100,500,1000])test("mock concurrent cached reads: "+count,async()=>{
 let calls=0;const c=createCache({shared:()=>null});
 const results=await Promise.all(Array.from({length:count},()=>c.read("same",async()=>{calls++;return 42;})));
 assert.equal(calls,1);assert.equal(results.length,count);
});
