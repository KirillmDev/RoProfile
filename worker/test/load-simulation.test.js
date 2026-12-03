import test from "node:test";
import assert from "node:assert/strict";
import {createCache,UpstreamError} from "../src/cache.js";
import {createLimiter} from "../src/traffic.js";
for(const clients of [10,25,50])test("mock traffic: "+clients+" simultaneous clients",async()=>{
 let now=Date.UTC(2026,11,3),calls=0,active=0,peak=0;
 const limit=createLimiter(()=>now);
 const cache=createCache({clock:()=>now,shared:()=>null,fetcher:async()=>{calls++;active++;peak=Math.max(peak,active);await Promise.resolve();active--;return Response.json({ok:true})}});
 const run=()=>Promise.all(Array.from({length:clients},async(_,i)=>{
  const gate=limit({lane:"web",actor:"mock-"+i});
  if(!gate.ok)return {status:429,retry:gate.retry};
  const result=await cache.read("mock-public-resource",()=>cache.request("https://users.roblox.com/v1/users/1"),{ttl:60,stale:120});
  return {status:200,value:result.value};
 }));
 const started=performance.now(),rows=await run(),accepted=rows.filter(r=>r.status===200).length,rejected=rows.length-accepted;
 assert.equal(accepted,Math.min(clients,30));assert.equal(rejected,Math.max(0,clients-30));assert.equal(calls,1);assert.equal(peak,1);
 assert.ok(rows.filter(r=>r.status===429).every(r=>r.retry>0));
 now+=60000;await cache.read("mock-public-resource",async()=>{throw new UpstreamError(503)},{ttl:60,stale:120}).then(r=>assert.equal(r.stale,true));
 console.info(JSON.stringify({simulation:true,clients,accepted,rejected,upstreamCalls:calls,peakUpstream:peak,elapsedMs:Math.round(performance.now()-started)}));
});
