import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {normalizeSavedRequests} from "../docs/assets/playground-inspector.mjs";
import {endpointURL} from "../docs/assets/playground-catalog.mjs";
import {replaceReleaseBlock} from "./render-changelog.mjs";
const docs=new URL("../docs/",import.meta.url);
const read=path=>readFileSync(new URL(path,docs),"utf8");
test("sitemap pages have matching canonical, one heading, unique IDs and aligned shared versions",()=>{
 const sitemap=read("sitemap.xml"),urls=[...sitemap.matchAll(/<loc>(https:\/\/roprofile\.fun\/[^<]*)<\/loc>/g)].map(m=>m[1]);
 assert.ok(urls.length>=29);assert.equal(new Set(urls).size,urls.length);
 for(const url of urls){
  const path=new URL(url).pathname.slice(1)+"index.html",html=read(path);
  assert.equal(html.match(/<link rel="canonical" href="([^"]+)"/)?.[1],url,path);
  assert.equal((html.match(/<h1\b/g)||[]).length,1,path);
  const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length,path);
  for(const [asset,version] of [["app.js","3.2"],["preferences.js","2.4.1"],["interface.css","3.2"],["i18n.js","2.4.9"]])assert.ok(html.includes("/assets/"+asset+"?v="+version),path+" "+asset);
 }
});
test("saved request storage drops malformed and duplicate records and canonicalizes IDs",()=>{
 assert.deepEqual(normalizeSavedRequests(null,endpointURL),[]);
 assert.deepEqual(normalizeSavedRequests([null,{kind:"user",id:1},{kind:"user",id:"0001"},{kind:"user",id:"1"},{kind:"invalid",id:"1"},{kind:"user",id:"0"},{kind:"user",id:"9007199254740992"},{kind:"asset",id:"1365767"}],endpointURL),[{kind:"user",id:"1"},{kind:"asset",id:"1365767"}]);
 assert.equal(normalizeSavedRequests(Array.from({length:45},(_,i)=>({kind:"user",id:String(i+1)})),endpointURL).length,40);
});
test("public release history remains synchronized",()=>{
 const html=read("changelog/index.html"),md=readFileSync(new URL("../CHANGELOG.md",import.meta.url),"utf8");
 assert.equal(replaceReleaseBlock(html,md),html);
});

test("all 38 catalog entries resolve to existing local pages, tab keys and icons",()=>{
 const catalog=read("catalog/index.html"),cards=[...catalog.matchAll(/<a class="catalog-card" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
 assert.equal(cards.length,38);assert.equal(new Set(cards.map(m=>m[1])).size,38);
 for(const [,href,body] of cards){
  const url=new URL(href,"https://roprofile.fun"),path=url.pathname.slice(1)+"index.html",html=read(path);
  assert.equal(url.origin,"https://roprofile.fun");
  if(url.hash&&url.pathname==="/studio/")assert.ok(html.includes('data-studio-tool="'+url.hash.slice(1)+'"'),href);
  else if(url.hash&&url.pathname==="/trading/")assert.ok(html.includes('data-trade-tool="'+url.hash.slice(1)+'"'),href);
  else if(url.searchParams.has("tool")){assert.ok(html.includes('data-tool="'+url.searchParams.get("tool")+'"'),href);assert.ok(html.includes('id="lookup"'),href)}
  else if(url.hash)assert.ok(html.includes('id="'+url.hash.slice(1)+'"'),href);
  const icon=body.match(/<img src="\/assets\/([^"]+)"/)?.[1];assert.ok(icon,href);assert.ok(readFileSync(new URL("assets/"+icon,docs)).length>0,href);
 }
});
test("all six calculators share updated UI and CSS; directory does not run unused calculator code",()=>{
 for(const k of ["tax","reversetax","devex","split","revenue","ugcprofit"]){const h=read("tools/"+k+"/index.html");assert.ok(h.includes('data-calculator="'+k+'"'));assert.ok(h.includes("calculator-ui.mjs?v=2.3"));assert.ok(h.includes("calculators.css?v=2.2"))}
 assert.doesNotMatch(read("tools/index.html"),/src="[^"]*calculator-ui\.mjs/);
});

import {historyPoints,assetId,inventorySummary} from "../docs/assets/trading-core.mjs";
import {recommendedTool,relationHref,fieldRelation,safeRobloxUrl} from "../docs/assets/explorer-presentation.mjs";
import {marketGaps} from "../docs/assets/workspace-charts.mjs";
test("market history preserves recorded fractions, zeroes and missing UTC days",()=>{
 const now=Date.parse("2026-12-03T12:00:00Z");
 const pts=historyPoints({price:[{date:"2026-11-26",value:99},{date:"2026-11-27T08:00:00Z",value:10},{date:"2026-11-27T12:00:00Z",value:10.25},{date:"2026-12-01",value:0},{date:"2026-12-02",value:null},{date:"2026-12-04",value:20}]}, "price",7,now);
 assert.deepEqual(pts,[{t:Date.parse("2026-11-27"),v:10.25},{t:Date.parse("2026-12-01"),v:0}]);assert.equal(marketGaps(pts,86400000).length,1);
});
test("canonical asset IDs and unknown RAP remain distinct from known zero",()=>{
 assert.equal(assetId("000123"),"123");assert.throws(()=>assetId("https://www.roblox.com/games/123"));
 const s=inventorySummary([{id:"001",rap:null},{id:1,rap:0},{id:2,rap:null},{id:0,rap:100}]);assert.equal(s.copies,3);assert.equal(s.unique,2);assert.equal(s.known,1);assert.equal(s.total,0);
});
test("explorer links preserve verified kinds and reject fake collectible IDs and URLs",()=>{
 assert.deepEqual(recommendedTool("asset",{id:10,fields:{"Asset type ID":9}}),{kind:"game",id:"10"});
 assert.equal(recommendedTool("asset",{id:10,collectibleItemId:"invalid",fields:{}}),null);
 assert.deepEqual(recommendedTool("asset",{id:10,collectibleItemId:"12345678-abcd-1234-abcd-123456789abc",fields:{}}),{kind:"limited",id:"10"});
 assert.equal(relationHref(fieldRelation("game","Universe ID",42,{})),"/explorer/game/?universeId=42");
 assert.equal(safeRobloxUrl("https://tr.rbxcdn.com.evil.test/item",true),null);
});
test("all explorer routes share updated interface assets",()=>{
 for(const k of ["","game/","group/","asset/","limited/","bundle/","badge/","gamepass/","profile/","universe/"]){const h=read("explorer/"+k+"index.html");assert.ok(h.includes("explorer.css?v=3.4"),k);assert.ok(h.includes("explorer.mjs?v=3.7"),k);}
});

test("Design System 3.0 exposes shared spacing, card, focus and theme tokens",()=>{const css=read("assets/interface.css");for(const key of ["--rp-design-version:3","--rp-card-padding","--rp-control-radius","--rp-action-bg","--rp-focus","--rp-selected-bg","data-density=compact","prefers-reduced-motion"])assert.ok(css.includes(key),key)});

import {tools as navigationTools} from "../docs/assets/tool-index.mjs";
test("quick navigation index matches the original catalog entries",()=>{
 const cards=[...read("catalog/index.html").matchAll(/<a class="catalog-card" href="([^"]+)" data-category="([^"]+)" data-keywords="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(([,href,category,keywords,html])=>({href,category,keywords,title:html.match(/<h2>(.*?)<\/h2>/)?.[1],description:html.match(/<p>(.*?)<\/p>/)?.[1],icon:html.match(/<img src="([^"]+)"/)?.[1]}));
 assert.deepEqual(navigationTools,cards);
});

import {comparisonInput,validateExperience,metricValue,rating} from "../docs/assets/experience-compare-core.mjs";
test("comparison uses explicit typed identifiers and preserves unknown statistics",()=>{
 assert.deepEqual(comparisonInput("https://www.roblox.com/games/123/test","place"),{type:"place",id:"123"});
 assert.deepEqual(comparisonInput("00042","universe"),{type:"universe",id:"42"});
 assert.throws(()=>comparisonInput("https://www.roblox.com/games/42","universe"));
 assert.throws(()=>comparisonInput("https://www.roblox.com/catalog/42","place"));
 const game={kind:"game",id:42,name:"Audit",fields:{"Universe ID":42,Likes:1,Dislikes:3}};
 assert.equal(validateExperience(game,{type:"universe",id:"42"}),game);
 assert.throws(()=>validateExperience(game,{type:"universe",id:"43"}));
 assert.equal(metricValue(null),null);assert.equal(metricValue(0),0);assert.equal(rating(game.fields),25);
 assert.equal(rating({Likes:0,Dislikes:0}),null);assert.equal(rating({Likes:1,Dislikes:null}),null);
});

test("offline allowlist contains only existing public static files and local tool pages",()=>{
 const manifest=JSON.parse(read("manifest.webmanifest")),source=read("assets/offline-assets.js");
 const paths=JSON.parse(source.match(/self\.RP_OFFLINE_ASSETS=(\[[\s\S]*?\]);/)[1]);
 const routes=["/app/","/studio/","/tools/devex/","/tools/tax/","/tools/reversetax/","/tools/revenue/","/tools/split/","/tools/ugcprofit/"];
 assert.equal(manifest.start_url,"/app/");assert.equal(manifest.scope,"/");assert.equal(manifest.display,"standalone");
 assert.equal(new Set(paths).size,paths.length);
 for(const p of paths){const u=new URL(p,"https://roprofile.fun");assert.equal(u.origin,"https://roprofile.fun");assert.ok(routes.includes(p)||u.pathname.startsWith("/assets/")||["/favicon.png","/manifest.webmanifest"].includes(p),p);assert.doesNotThrow(()=>read(u.pathname.slice(1)+(u.pathname.endsWith("/")?"index.html":"")),p)}
 for(const route of routes){assert.ok(paths.includes(route));const html=read(route.slice(1)+"index.html");for(const [,src] of html.matchAll(/(?:src|href)="([^"]+)"/g)){const u=new URL(src,"https://roprofile.fun"+route);if(u.origin==="https://roprofile.fun"&&(u.pathname.startsWith("/assets/")||["/favicon.png","/manifest.webmanifest"].includes(u.pathname)))assert.ok(paths.includes(u.pathname+u.search),route+" "+src)}}
 assert.ok(paths.includes(manifest.icons[0].src));
 const sw=read("sw.js");assert.match(sw,/req\.method!=="GET"/);assert.match(sw,/url\.origin!==self\.location\.origin/);assert.match(sw,/allowed\.has\(url\.pathname\+url\.search\)/);assert.match(sw,/credentials:"omit"/);
 assert.ok(read("index.html").includes('href="/app/"'));assert.ok(read("catalog/index.html").includes('href="/app/"'));
});
