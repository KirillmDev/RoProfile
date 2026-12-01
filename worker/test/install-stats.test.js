import test from "node:test";
import assert from "node:assert/strict";
import {createInstallStats,publicCounts} from "../src/install-stats.js";
test("only aggregate fields are exposed",()=>{assert.deepEqual(publicCounts({approximate_guild_count:3,approximate_user_install_count:7,secret:"private"},0),{servers:3,userInstalls:7,updatedAt:"1970-01-01T00:00:00.000Z",approximate:true});assert.equal(publicCounts({}).servers,null);});
test("cache and coalesce Discord requests",async()=>{let calls=0;const get=createInstallStats({clock:()=>1000000,fetcher:async()=>{calls++;return Response.json({id:"1576901721110609971",approximate_guild_count:3});}});const env={DISCORD_BOT_TOKEN:"test"};const results=await Promise.all([get(env),get(env),get(env)]);assert.equal(calls,1);assert.equal(results[0].servers,3);assert.equal((await get(env)).userInstalls,null);assert.equal(calls,1);});
test("wrong app and unavailable credentials never invent counts",async()=>{const get=createInstallStats({fetcher:async()=>Response.json({id:"wrong",approximate_guild_count:999})});assert.equal(await get({}),null);assert.equal(await get({DISCORD_BOT_TOKEN:"test"}),null);});

test("KV binding synchronous failure does not prevent Discord lookup",async()=>{
 const get=createInstallStats({fetcher:async()=>Response.json({id:"1576901721110609971",approximate_guild_count:4})});
 assert.equal((await get({DISCORD_BOT_TOKEN:"test",ROPROFILE_CACHE:{get(){throw new TypeError("binding failure");}}})).servers,4);
});
test("default fetch retains global receiver",async()=>{
 const original=globalThis.fetch;
 try{globalThis.fetch=function(){assert.equal(this,globalThis);return Promise.resolve(Response.json({id:"1576901721110609971",approximate_guild_count:4}));};
 assert.equal((await createInstallStats()({DISCORD_BOT_TOKEN:"test"})).servers,4);
 }finally{globalThis.fetch=original;}
});

test("authenticated requests use compatible manual redirect mode and never follow redirects",async()=>{
 let calls=0;
 const get=createInstallStats({fetcher:async(url,options)=>{calls++;assert.equal(url,"https://discord.com/api/v10/applications/@me");assert.equal(options.redirect,"manual");return new Response(null,{status:302,headers:{Location:"https://example.com/"}});}});
 assert.equal(await get({DISCORD_BOT_TOKEN:"test"}),null);assert.equal(calls,1);
});
test("manual redirect mode allows successful Discord response",async()=>{
 const get=createInstallStats({fetcher:async(url,options)=>{assert.equal(options.redirect,"manual");return Response.json({id:"1576901721110609971",approximate_guild_count:12,approximate_user_install_count:34});}});
 const result=await get({DISCORD_BOT_TOKEN:"test"});assert.equal(result.servers,12);assert.equal(result.userInstalls,34);
});
