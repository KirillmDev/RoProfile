import test from "node:test";import assert from "node:assert/strict";import {classify} from "../../docs/assets/search-core.mjs";import {createExplorer} from "../src/explorer.js";
test("search routing is explicit and rejects external URLs",()=>{assert.deepEqual(classify("@Roblox"),{kind:"profile",username:"Roblox"});assert.equal(classify("123").ambiguous,true);assert.equal(classify("https://www.roblox.com/games/123").kind,"game");assert.equal(classify("https://www.roblox.com/games/123","universe").kind,"universe");assert.ok(classify("https://evil.test/games/123").error);assert.ok(classify("https://www.roblox.com/badges/123","game").error);});
test("universe converter makes only mapping request",async()=>{let calls=0;const store={read:async(k,fn)=>({value:await fn(),storedAt:0,stale:false}),request:async u=>{calls++;assert.equal(u,"https://apis.roblox.com/universes/v1/places/123/universe");return {universeId:456};}};const d=await createExplorer(store)("universe","123");assert.equal(d.fields["Universe ID"],456);assert.equal(calls,1);});

import {recommendedTool,assetTypes} from "../../docs/assets/explorer-presentation.mjs";
import {tr} from "../../docs/assets/locales.mjs";
test("known link namespaces give actionable suggestions without guessing numeric IDs",()=>{
 assert.deepEqual(classify("https://www.roblox.com/games/123","asset").suggestion,{kind:"game",id:"123"});
 assert.deepEqual(classify("https://www.roblox.com/communities/123","profile").suggestion,{kind:"group",id:"123"});
 assert.deepEqual(classify("https://www.roblox.com/bundles/123","asset").suggestion,{kind:"bundle",id:"123"});
 assert.deepEqual(classify("https://create.roblox.com/store/asset/123/Test","asset"),{kind:"asset",id:"123"});
 assert.equal(classify("123","asset").suggestion,undefined);
});
test("verified asset type routes places, passes, badges and collectibles but leaves ordinary assets alone",()=>{
 for(const [type,kind] of [[9,"game"],[21,"badge"],[34,"gamepass"]])assert.deepEqual(recommendedTool("asset",{id:123,fields:{"Asset type ID":type}}),{kind,id:"123"});
 assert.deepEqual(recommendedTool("asset",{id:123,fields:{Limited:true}}),{kind:"limited",id:"123"});
 assert.deepEqual(recommendedTool("asset",{id:123,collectibleItemId:"12345678-abcd-1234-abcd-123456789abc"}),{kind:"limited",id:"123"});
 assert.equal(recommendedTool("limited",{id:123,fields:{Limited:true}}),null);
 for(const type of [3,10,13,8,41])assert.equal(recommendedTool("asset",{id:123,fields:{"Asset type ID":type,Limited:false}}),null);
 assert.equal(assetTypes[3],"Audio");assert.equal(assetTypes[13],"Decal");
});
test("new core trading and routing UI has Ukrainian and Russian translations",()=>{
 for(const lang of ["uk","ru"])for(const key of ["This resource belongs in another explorer.","Open correct explorer","Search by name or asset ID","Load inventory","Known RAP subtotal","Reported daily sales volume","Showing {start}–{end} of {total} loaded assets"])assert.notEqual(tr(lang,key),key);
});
