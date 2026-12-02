import test from "node:test";
import assert from "node:assert/strict";
import {createExplorer,parseExplorerId,compactResult,explorerCommands} from "../src/explorer.js";
test("strict ID and link parsing",()=>{assert.equal(parseExplorerId("game","https://www.roblox.com/games/123/Test"),123);assert.equal(parseExplorerId("group","https://www.roblox.com/communities/42/Test"),42);assert.equal(parseExplorerId("asset","123"),123);for(const v of ["https://evil.test/games/1","https://www.roblox.com/catalog/1","-1","1e4","9007199254740993"])assert.throws(()=>parseExplorerId("game",v));});
const fixture=responses=>({request:async u=>{for(const [part,value] of responses)if(u.includes(part))return value;throw Error("unexpected endpoint");},read:async(k,fn)=>({value:await fn(),stale:false,storedAt:0})});
test("game resolves place then normalizes universe and votes",async()=>{const get=createExplorer(fixture([["/universe",{universeId:12}],["/v1/games?",{data:[{id:12,rootPlaceId:1,name:"Example",playing:0,visits:100}]}],["/icons?",{data:[{targetId:12,state:"Completed",imageUrl:"https://tr.rbxcdn.com/example"}]}],["/votes?",{data:[{id:12,upVotes:4,downVotes:1}]}]]));const d=await get("game","1");assert.equal(d.fields.Playing,0);assert.equal(d.fields.Likes,4);assert.equal(d.id,12);assert.equal(d.cache.partial,false);});
test("community preserves missing owner and zero members",async()=>{const d=await createExplorer(fixture([["groups/42",{id:42,name:"Example",memberCount:0,owner:null}],["/icons?",{data:[]}]]))("group","42");assert.equal(d.fields.Members,0);assert.equal(d.fields.Owner,null);assert.equal(d.cache.partial,true);});
test("asset preserves zero price and rejects external image",async()=>{const d=await createExplorer(fixture([["/details",{AssetId:1,Name:"Item",PriceInRobux:0,IsForSale:false}],["/v1/assets?",{data:[{targetId:1,state:"Completed",imageUrl:"https://evil.test/image"}]}]]))("asset","1");assert.equal(d.fields["Price (Robux)"],0);assert.equal(d.fields["For sale"],false);assert.equal(d.image,null);});

test("compact is optional and filters only presentation",()=>{const d={kind:"game",description:"Full",fields:{Playing:0,"Universe ID":4},cache:{stale:true}};assert.equal(compactResult(d),d);const c=compactResult(d,true);assert.deepEqual(c.fields,{Playing:0});assert.equal(c.description,null);assert.equal(c.cache.stale,true);assert.equal(explorerCommands.length,8);assert.ok(explorerCommands.every(c=>c.options.some(o=>o.name==="compact"&&!o.required&&o.type===5)));});
test("bundle fields",async()=>{const d=await createExplorer(fixture([["/details",{id:1,name:"Bundle",items:[{name:"Head"}],product:{priceInRobux:0,isForSale:true}}],["/thumbnails?",{data:[]}]]))("bundle","1");assert.equal(d.fields["Item count"],1);assert.equal(d.fields["Price (Robux)"],0);});
test("badge fields",async()=>{const d=await createExplorer(fixture([["/v1/badges/1",{id:1,name:"Badge",statistics:{awardedCount:5,winRatePercentage:12.5}}],["/icons?",{data:[]}]]))("badge","1");assert.equal(d.fields.Awarded,5);assert.equal(d.fields["Win rate"],"12.50%");});
test("gamepass fields",async()=>{const d=await createExplorer(fixture([["/product-info",{Name:"Pass",TargetId:1,PriceInRobux:0,IsForSale:false}],["/v1/game-passes?",{data:[]}]]))("gamepass","1");assert.equal(d.fields["Price (Robux)"],0);assert.equal(d.fields["For sale"],false);});
test("limited missing RAP stays unknown",async()=>{const d=await createExplorer(fixture([["/details",{AssetId:1,Name:"Limited",IsLimited:true}],["/resale-data",{sales:4}],["/v1/assets?",{data:[]}]]))("limited","1");assert.equal(d.fields["Recent average price (RAP)"],null);assert.equal(d.fields.Sales,4);assert.equal(d.kind,"limited");});

test("collectibles resolve modern resale by UUID and preserve fractional RAP",async()=>{const uuid="12345678-abcd-1234-abcd-123456789abc",calls=[];const store={read:async(k,fn)=>({value:await fn(),stale:false,storedAt:Date.now()}),request:async url=>{calls.push(url);if(url.includes("economy.roblox.com/v2"))return {AssetId:14559645454,Name:"Dollar Balloon",CollectibleItemId:uuid};if(url.includes("catalog.roblox.com"))return {id:14559645454,itemRestrictions:["Collectible"],collectibleItemId:uuid,lowestResalePrice:17000,totalQuantity:1000};if(url.includes("/marketplace-sales/"))return {recentAveragePrice:11733.25,volumeDataPoints:[{date:new Date().toISOString(),value:3}]};if(url.includes("thumbnails."))return {data:[]};throw Error("unexpected")}};const d=await createExplorer(store)("limited","14559645454");assert.equal(d.fields["Recent average price (RAP)"],11733.25);assert.equal(d.fields["Lowest resale price"],17000);assert.equal(d.fields["Sales (last 30 days)"],3);assert.equal(d.fields["Sales"],null);assert.ok(calls.some(x=>x.includes(uuid+"/resale-data")));assert.ok(!calls.some(x=>x.includes("economy.roblox.com/v1/assets/")));});
test("catalog resolves collectible UUID even for classic flagged items",async()=>{const uuid="12345678-abcd-1234-abcd-123456789abc";const d=await createExplorer(fixture([["economy.roblox.com/v2",{AssetId:1,Name:"Migrated",IsLimited:true}],["catalog.roblox.com",{id:1,collectibleItemId:uuid,lowestResalePrice:123}],["marketplace-sales",{recentAveragePrice:99.5}],["thumbnails.",{data:[]}]]))("limited","1");assert.equal(d.fields["Recent average price (RAP)"],99.5);assert.equal(d.fields["Lowest resale price"],123)});

import {creatorRelation,ownerRelation,bundleRelations,experienceRelation} from "../src/explorer.js";
import {relationHref,fieldRelation,relatedToolLinks} from "../../docs/assets/explorer-presentation.mjs";
import {tr} from "../../docs/assets/locales.mjs";
test("typed creators preserve verified identity without guessing namespaces",()=>{
 assert.deepEqual(creatorRelation({id:42,type:"Group",name:"Studio",hasVerifiedBadge:true}),{kind:"group",id:42,name:"Studio",verified:true});
 assert.deepEqual(creatorRelation({Id:5,CreatorType:"User",Name:"Builder"}),{kind:"profile",id:5,name:"Builder",verified:null});
 assert.equal(creatorRelation({id:5,name:"Unknown"}),null);
 assert.equal(creatorRelation({id:0,type:"Group"}),null);
 assert.deepEqual(ownerRelation({userId:9,username:"Owner"}),{kind:"profile",id:9,name:"Owner",verified:null});
 assert.equal(ownerRelation(null),null);
});
test("community API preserves owner link and game API accepts explicit universe identifiers",async()=>{
 const group=await createExplorer(fixture([["groups/42",{id:42,name:"Studio",memberCount:100,hasVerifiedBadge:true,owner:{userId:9,username:"Owner"}}],["/icons?",{data:[]}]]))("group","42");
 assert.equal(relationHref(group.relations.Owner),"/explorer/profile/?id=9");
 const game=await createExplorer(fixture([["/v1/games?",{data:[{id:12,rootPlaceId:1,name:"Example",creator:{id:42,type:"Group",name:"Studio"},genre:"Adventure",price:0,copyingAllowed:false}]}],["/icons?",{data:[]}],["/votes?",{data:[{id:12,upVotes:4,downVotes:1}]}]]))("game","12",{},{universe:true});
 assert.equal(relationHref(game.relations.Creator),"/explorer/group/?id=42");
 assert.equal(game.fields["Approval rating"],"80.0%");
 assert.equal(game.fields["Access price (Robux)"],0);
 assert.equal(game.fields["Copying allowed"],false);
 assert.equal(relationHref(fieldRelation("game","Root Place ID",1,game)),"/explorer/universe/?id=1");
});
test("badge links, bundle assets and cross-tool routes preserve namespaces",()=>{
 assert.equal(relationHref(experienceRelation({id:12,rootPlaceId:1,name:"Game"})),"/explorer/game/?id=1");
 assert.equal(relationHref(experienceRelation({id:12,name:"Game"})),"/explorer/game/?universeId=12");
 assert.deepEqual(bundleRelations([{id:1,type:"Asset",name:"Hat"},{id:2,type:"UserOutfit",name:"Outfit"}]),[{kind:"asset",id:1,name:"Hat"}]);
 assert.equal(relationHref(fieldRelation("universe","Place ID",5,{})),"/explorer/game/?id=5");
 assert.equal(relationHref(fieldRelation("badge","Universe ID",8,{})),"/explorer/game/?universeId=8");
 assert.equal(relationHref({kind:"https://evil.test",id:1}),null);
 assert.equal(relationHref({kind:"group",id:"1&other=2"}),null);
 assert.equal(fieldRelation("asset","Product ID",100,{}),null);
 assert.equal(relatedToolLinks("limited",{id:123})[0].href,"/trading/?id=123#history");
 assert.equal(relatedToolLinks("profile",{fields:{"User ID":42}})[0].href,"/trading/?user=42#inventory");
});
test("connected Explorer labels are localized",()=>{
 for(const lang of ["uk","ru"])for(const key of ["Search by","Open related explorer","Additional details temporarily unavailable","Included assets","Approval rating","Genre","Access price (Robux)","Copying allowed"])assert.notEqual(tr(lang,key),key);
});

import {normalizeSaleLocation,mergeSaleLocations} from "../src/explorer.js";
test("sale locations normalize explicit economy and catalog game IDs without guessing",()=>{
 assert.deepEqual(normalizeSaleLocation({SaleLocation:{SaleLocationType:6,UniverseIds:[12,12,0,-1,"4",15]}}),{type:"In-game only",universeIds:[12,15]});
 assert.deepEqual(normalizeSaleLocation({saleLocationType:"ExperiencesDevApiOnly",universeIds:[12]}),{type:"In-game only",universeIds:[12]});
 assert.deepEqual(normalizeSaleLocation({saleLocation:{type:999,universeIds:[12]}}),{type:null,universeIds:[12]});
 assert.equal(normalizeSaleLocation({}),null);
 assert.equal(normalizeSaleLocation({saleLocationType:"constructor"}),null);
 assert.deepEqual(normalizeSaleLocation({collectibleItemDetail:{saleLocation:{type:999,universeIds:[12,14],enabledUniverseIds:[14]}}}),{type:null,universeIds:[14]});
 assert.deepEqual(mergeSaleLocations({type:"In-game only",universeIds:[]},{type:null,universeIds:[12]}),{type:"In-game only",universeIds:[12]});
});
test("sale-location universe links use verified root place IDs, preserving unresolved games",async()=>{
 const d=await createExplorer(fixture([["economy.roblox.com/v2",{AssetId:1,Name:"UGC",AssetTypeId:43,SaleLocation:{SaleLocationType:6,UniverseIds:[12,15]}}],["/v1/assets?",{data:[]}],["/v1/games?",{data:[{id:12,rootPlaceId:4,name:"Example"},{id:999,rootPlaceId:99,name:"Unrelated"}]}]]))("asset","1");
 assert.deepEqual(d.saleLocation.games,[{universeId:12,rootPlaceId:4,name:"Example"},{universeId:15,rootPlaceId:null,name:null}]);
 assert.equal(relationHref({kind:"game",universeId:12}),"/explorer/game/?universeId=12");
});
test("sale location labels localized",()=>{for(const lang of ["uk","ru"])for(const key of ["Sale Location","In-game only","Sale location type unavailable","Roblox did not return a list of eligible experiences."])assert.notEqual(tr(lang,key),key)});
