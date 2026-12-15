import "./test-editor-animation.mjs";
import {nearestAlignment,resizeGeometry,rotateVector,wrappedRotation} from "../docs/assets/studio-editor-geometry.mjs";
import {branchNodes,decodeProject,dropBranch,encodeProject,encodeLuauProject,decodeLuauProject,insertBranch,parentSize,scaleNode} from "../docs/assets/studio-editor-projects.mjs";
import {exportLayout,logicalNodeSize,makeNode,removeNode,restoreNodes,moveInto,duplicateBranch} from "../docs/assets/studio-editor-core.mjs";
import {builtinTemplates} from "../docs/assets/studio-editor-templates.mjs";
import {studioRoutes,studioPath,canonicalToolHref,legacyToolHref} from "../docs/assets/studio-routes.mjs";
import {renderStudioPage,renderStudioGuide} from "./render-studio-pages.mjs";
import {tr as translateStudio} from "../docs/assets/locales.mjs";
import {cframeFromEuler,cframeToEuler,localizationAudit} from "../docs/assets/studio-extra-core.mjs";
import {udim2,fromPixels,sequence,tweenInfo,uiFrame,gradient} from "../docs/assets/studio-ui-core.mjs";
import {connectedLinks,workspaceIntent,playgroundIntent,calculatorIntent,calculatorHref} from "../docs/assets/connected-tools.mjs";
import {definitions} from "../docs/assets/calculators.mjs";
import {cleanWidgets,newWidget,duplicateWidget,defaultsFor,addPack} from "../docs/assets/workspace-widgets.mjs";
import {analyticsWindow,withinWindow,coverage,workspaceStats,portfolioSummary,collectionName,moveCandidates} from "../docs/assets/workspace-quality.mjs";
import {visibleResources,publicExport,cleanGuestItems,createResourceQueue,retryDelay,refreshResources} from "../docs/assets/workspace-resources.mjs";
import {makePreferenceSnapshot,validatePreferenceSnapshot,reconcilePreferences,CLOUD_FAVORITES,localOnlyFavorites} from "../docs/assets/preferences-sync-core.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {normalizeSavedRequests} from "../docs/assets/playground-inspector.mjs";
import {endpointURL} from "../docs/assets/playground-catalog.mjs";
import {replaceReleaseBlock} from "./render-changelog.mjs";
const docs=new URL("../docs/",import.meta.url);
const read=path=>readFileSync(new URL(path,docs),"utf8");
const international=read("sitemap.xml").includes("<loc>https://roprofile.fun/uk/</loc>");
const sourcePage=html=>html.replace(/<!-- RP-LOCALE-HEAD:START -->[\s\S]*?<!-- RP-LOCALE-HEAD:END -->/g,"");
const versions=international?[["app.js","3.4"],["preferences.js","2.4.3"],["interface.css","3.2"],["i18n.js","2.4.11"]]:[["app.js","3.4"],["preferences.js","2.4.1"],["interface.css","3.2"],["i18n.js","2.4.9"]];
test("sitemap pages have matching canonical, one heading, unique IDs and aligned shared versions",()=>{
 const sitemap=read("sitemap.xml"),urls=[...sitemap.matchAll(/<loc>(https:\/\/roprofile\.fun\/[^<]*)<\/loc>/g)].map(m=>m[1]);
 assert.ok(urls.length>=29);assert.equal(new Set(urls).size,urls.length);
 for(const url of urls){
  const path=new URL(url).pathname.slice(1)+"index.html",html=read(path);
  assert.equal(html.match(/<link rel="canonical" href="([^"]+)"/)?.[1],url,path);
  assert.equal((html.match(/<h1\b/g)||[]).length,1,path);
  const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length,path);
  for(const [asset,version] of versions)assert.ok(html.includes("/assets/"+asset+"?v="+(asset==="preferences.js"&&path.endsWith("studio/ui-editor/index.html")?"2.4.5":version)),path+" "+asset);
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

test("all 51 catalog entries resolve to existing local pages, tab keys and icons",()=>{
 const catalog=read("catalog/index.html"),cards=[...catalog.matchAll(/<a class="catalog-card" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
 assert.equal(cards.length,51);assert.equal(new Set(cards.map(m=>m[1])).size,51);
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
 for(const k of ["tax","reversetax","devex","split","revenue","ugcprofit"]){const h=read("tools/"+k+"/index.html");assert.ok(h.includes('data-calculator="'+k+'"'));assert.ok(h.includes("calculator-ui.mjs?v=2.6"));assert.ok(h.includes("calculators.css?v=2.3"))}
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
 for(const k of ["","game/","group/","asset/","limited/","bundle/","badge/","gamepass/","profile/","universe/"]){const h=read("explorer/"+k+"index.html");assert.ok(h.includes("explorer.css?v=3.6"),k);assert.ok(h.includes("explorer.mjs?v=3.14"),k);}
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

test("offline pack contains only static public local-tool files",()=>{
 const manifest=JSON.parse(read("manifest.webmanifest")),worker=read("service-worker.js");
 const pages=JSON.parse(worker.match(/const PAGES=new Set\((\[.*?\])\);/)[1]),assets=JSON.parse(worker.match(/const ASSETS=new Set\((\[.*?\])\);/)[1]);
 assert.equal(manifest.start_url,"/tools/");assert.equal(manifest.scope,"/");assert.equal(manifest.display,"standalone");assert.equal(pages.length,25);
 const packaged=worker.match(/EDITOR-LIBRARY:START\s*for\(const path of (\[.*?\])\)ASSETS/);
 if(packaged)assets.push(...JSON.parse(packaged[1]));
 if(international)for(const a of ["/assets/locale-navigation.js?v=2","/assets/preferences.js?v=2.4.3","/assets/i18n.js?v=2.4.11"])assets.push(a);
 for(const p of pages){assert.ok(/^\/(?:tools\/(?:devex\/|tax\/|reversetax\/|revenue\/|split\/|ugcprofit\/)?|studio\/)$/ .test(p)||p==="/studio/ui-editor/"||studioRoutes.some(t=>studioPath(t.id)===p),p);const html=read(p.slice(1)+"index.html");for(const m of html.matchAll(/(?:src|href)="([^"]+)"/g)){const u=new URL(m[1],"https://roprofile.fun"+p);if(u.origin==="https://roprofile.fun"&&/\.(?:css|m?js|svg|png|webp|ico|webmanifest)$/.test(u.pathname))assert.ok(assets.includes(u.pathname+u.search),p+" "+u.pathname+u.search)}}
 for(const p of assets){assert.match(p,/^\/(?:assets\/[A-Za-z0-9_.\/-]+\.(?:css|m?js|svg|png|webp)(?:\?v=[\d.]+)?|assets\/editor-library\/[A-Za-z0-9_.%\/-]+\.(?:json|txt)|assets\/editor-releases\.json|assets\/roprofile-assets\.json|favicon\.png|manifest\.webmanifest)$/);assert.ok(readFileSync(new URL(p.slice(1).split("?")[0],docs)).length>0,p)}
 assert.equal(new Set(assets).size,assets.length);
 for(const icon of manifest.icons){const png=readFileSync(new URL(icon.src.slice(1),docs));assert.equal(icon.sizes,png.readUInt32BE(16)+"x"+png.readUInt32BE(20))}
 assert.match(worker,/request\.method!=="GET"\|\|url\.origin!==self\.location\.origin/);
 assert.doesNotMatch(worker,/cache\.put\(/);
});

test("public sitemap pages retain crawlable metadata and valid structured data",()=>{
 const sitemap=read("sitemap.xml"),urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
 const dates=[...sitemap.matchAll(/<lastmod>(.*?)<\/lastmod>/g)].map(m=>m[1]);
 assert.equal(dates.length,urls.length);
 for(const date of dates){assert.match(date,/^\d{4}-\d{2}-\d{2}$/);assert.equal(new Date(date+"T00:00:00Z").toISOString().slice(0,10),date)}
 assert.match(read("robots.txt"),/^Sitemap:\s*https:\/\/roprofile\.fun\/sitemap\.xml\s*$/m);
 const titles=new Set(),descriptions=new Set();
 for(const url of urls){
  const u=new URL(url);assert.equal(u.origin,"https://roprofile.fun");assert.ok(u.pathname.endsWith("/"));assert.equal(u.search+u.hash,"");
  const path=u.pathname.slice(1)+"index.html",html=read(path),head=html.split("</head>")[0],meta=new Map();
  for(const match of head.matchAll(/<meta\s+([^>]+)>/g)){
   const attrs=match[1],key=attrs.match(/(?:name|property)="([^"]+)"/)?.[1],value=attrs.match(/content="([^"]*)"/)?.[1];
   if(key){assert.ok(!meta.has(key),path+" duplicate "+key);meta.set(key,value)}
  }
  const title=head.match(/<title>(.*?)<\/title>/)?.[1],desc=meta.get("description");
  assert.ok(title?.trim(),path+" title");assert.ok(desc?.trim(),path+" description");
  const locale=u.pathname.match(/^\/(uk|ru)\//)?.[1]||"en";
  assert.ok(!titles.has(locale+"\0"+title),path+" duplicate title");titles.add(locale+"\0"+title);
  assert.ok(!descriptions.has(locale+"\0"+desc),path+" duplicate description");descriptions.add(locale+"\0"+desc);
  const robots=(meta.get("robots")||"").split(",").map(v=>v.trim());
  assert.ok(robots.includes("index")&&robots.includes("follow")&&!robots.includes("noindex")&&!robots.includes("nofollow"),path+" robots");
  assert.equal(meta.get("og:url"),url,path);
  for(const key of ["og:title","og:description","og:image","og:image:alt","twitter:card","twitter:title","twitter:description","twitter:image","twitter:image:alt"])assert.ok(meta.get(key)?.trim(),path+" "+key);
  for(const key of ["og:image","twitter:image"]){const image=new URL(meta.get(key));assert.equal(image.origin,u.origin,path+" "+key);assert.ok(readFileSync(new URL(image.pathname.slice(1),docs)).length>0,path+" "+key)}
  const blocks=[...head.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(blocks.length,path+" JSON-LD");
  for(const [,raw] of blocks){const data=JSON.parse(raw);assert.equal(data["@context"],"https://schema.org",path);const nodes=data["@graph"]||[data];assert.ok(nodes.length,path);for(const node of nodes)assert.ok(node["@type"],path+" structured data type")}
 }
 assert.match(read("404.html"),/<meta name="robots" content="noindex,follow"/);
});

test("release translations are complete, preserve links and keep the English default",()=>{
 const html=read("changelog/index.html"),md=readFileSync(new URL("../CHANGELOG.md",import.meta.url),"utf8");
 const total=md.split(/\r?\n/).filter(line=>/^## |^- /.test(line)).length;
 for(const lang of ["en","uk","ru"]){assert.equal([...html.matchAll(new RegExp('data-release-lang="'+lang+'" lang="'+lang+'"'+(lang==="en"?"":" hidden"),"g"))].length,total)}
 assert.throws(()=>replaceReleaseBlock(html,"## Untranslated update\n- Missing translation"),/Missing changelog translations/);
 assert.match(html,/data-release-lang="ru" lang="ru" hidden>Локализация истории обновлений/);
 assert.match(html,/data-release-lang="uk" lang="uk" hidden>Локалізація історії оновлень/);
});

test("preference sync contract excludes private data and unknown tools",()=>{
 const local=makePreferenceSnapshot({theme:"light",language:"uk",accent:"teal",token:"secret",analytics:"allow"},"UAH",["/tools/devex/","https://example.com/","/tools/devex/","/explorer/profile/?id=1","/studio/#json"]);
 assert.deepEqual(local,{version:1,appearance:{theme:"light",accent:"teal",motion:"system",density:"comfortable",language:"uk"},currency:"UAH",favorites:["/tools/devex/","/studio/#json"]});
 assert.deepEqual(validatePreferenceSnapshot(local),local);
 assert.equal(validatePreferenceSnapshot({...local,history:[]}),null);
 assert.equal(validatePreferenceSnapshot({...local,appearance:{...local.appearance,language:"bad"}}),null);
 assert.equal(validatePreferenceSnapshot({...local,version:2}),null);
 assert.equal(validatePreferenceSnapshot({...local,currency:"bad"}),null);
 assert.equal(validatePreferenceSnapshot({...local,favorites:["/workspace/?private=1"]}),null);
 assert.equal(validatePreferenceSnapshot({...local,favorites:[...local.favorites,...local.favorites]}),null);
 assert.deepEqual(makePreferenceSnapshot(null,null,null),{version:1,appearance:{theme:"dark",accent:"blue",motion:"system",density:"comfortable",language:"en"},currency:"USD",favorites:[]});
});
test("preference sync conflict handling never silently replaces device settings",()=>{
 const a=makePreferenceSnapshot({theme:"dark"},"USD",[]);
 const b=makePreferenceSnapshot({theme:"light"},"EUR",["/tools/devex/"]);
 assert.equal(reconcilePreferences(a,null).state,"empty-cloud");
 assert.equal(reconcilePreferences(a,a).state,"identical");
 assert.deepEqual(reconcilePreferences(a,b),{state:"conflict",device:a,cloud:b});
 assert.deepEqual(reconcilePreferences(a,{version:999}),{state:"invalid-cloud",device:a});
 assert.equal(reconcilePreferences({},b).state,"invalid-local");
});

test("account preference storage allowlists match the current client catalog and currency list",()=>{
 const sql=readFileSync(new URL("../database/previews/account_preferences.sql",import.meta.url),"utf8");
 const urls=[...read("assets/tool-index.mjs").matchAll(/"href": "([^"]+)"/g)].map(m=>m[1]);
 const currencies=JSON.parse(read("assets/currency.mjs").match(/Object.freeze\((\[[^\]]+\])\)/)[1]);
 const arrays=[...sql.matchAll(/any\(array\[([^\]]+)\]\)/g)].map(m=>[...m[1].matchAll(/'([^']+)'/g)].map(x=>x[1]));
 assert.deepEqual(arrays,[currencies,CLOUD_FAVORITES]);assert.ok(CLOUD_FAVORITES.every(x=>urls.includes(canonicalToolHref(x))));
 assert.ok(sql.includes("jsonb_array_length(p->'favorites') <= "+CLOUD_FAVORITES.length));
});

test("workspace filters, stable sorts and export preserve identifier namespaces and missing values",()=>{
 const rows=[{kind:"game",id:"1",name:"Game 10",fields:{Playing:0,Visits:9}},{kind:"game",id:"2",name:"Game 2",fields:{Playing:20,Visits:null}},{kind:"group",id:"1",name:"Community",favorite:true,fields:{Playing:900},rowId:"private",collectionId:"private"},{kind:"game",id:"3",name:"Game 3",fields:{}}];
 assert.deepEqual(visibleResources(rows,{sort:"playing"}).map(x=>x.id),["2","1","1","3"]);
 assert.deepEqual(visibleResources(rows,{view:"game",sort:"name"}).map(x=>x.id),["2","3","1"]);
 assert.deepEqual(visibleResources(rows,{query:"game 2"}).map(x=>x.id),["2"]);
 assert.equal(visibleResources(rows,{view:"favorites"}).length,1);
 assert.equal(publicExport([rows[2]])[0].rowId,undefined);assert.equal(publicExport([rows[2]])[0].collectionId,undefined);
 assert.deepEqual(cleanGuestItems([{kind:"game",id:"001",rowId:"private",favorite:true},{kind:"group",id:"1"},{kind:"game",id:"1"},{kind:"bad",id:"3"}]),[{kind:"game",id:"1",favorite:true},{kind:"group",id:"1",favorite:false}]);
 assert.equal(cleanGuestItems(Array.from({length:15},(_,i)=>({kind:"game",id:String(i+1)}))).length,15);
 assert.equal(cleanGuestItems(Array.from({length:25},(_,i)=>({kind:"game",id:String(i+1)}))).length,20);
});
test("workspace resource queue deduplicates and respects Retry-After without issuing extra requests",async()=>{
 let clock=1000,calls=0;const queue=createResourceQueue({clock:()=>clock,request:async x=>{calls++;if(x.id==="2")throw Object.assign(Error("limited"),{httpStatus:429,retryAfter:"15"});return x.id}});
 const x={kind:"game",id:"1"};assert.equal(queue.get(x),queue.get(x));assert.equal(await queue.get(x),"1");assert.equal(calls,1);
 await assert.rejects(queue.get({kind:"game",id:"2"}),e=>e.httpStatus===429);
 await assert.rejects(queue.get({kind:"game",id:"3"}),e=>e.retryAt===16000);assert.equal(calls,2);
 clock=16000;assert.equal(await queue.get({kind:"game",id:"3"}),"3");assert.equal(calls,3);
 assert.equal(retryDelay(null),60000);assert.equal(retryDelay("0"),1000);
});
test("bulk refresh stops on rate limit and does not discard completed work",async()=>{
 const requested=[],result=await refreshResources([1,2,3,4],async x=>{requested.push(x);if(x===2)throw Object.assign(Error("limited"),{httpStatus:429})});
 assert.deepEqual(requested,[1,2]);assert.equal(result.completed,1);assert.equal(result.remaining,3);assert.equal(result.limited,true);
});

test("workspace serializes different requests and blocks queued requests after a rate limit",async()=>{
 let calls=[];const q=createResourceQueue({request:async x=>{calls.push(x.id);throw Object.assign(Error("limited"),{httpStatus:429,retryAfter:"10"})}});
 const out=await Promise.allSettled([q.get({kind:"game",id:"1"}),q.get({kind:"game",id:"2"})]);assert.deepEqual(calls,["1"]);assert.ok(out.every(x=>x.status==="rejected"&&x.reason.httpStatus===429));
});

test("workspace coverage uses exact aligned periods and rejects invalid or conflicting observations",()=>{
 const now=Date.parse("2026-12-03T16:44:00Z"),w=analyticsWindow("24",now);
 assert.equal(w.count,48);assert.equal(w.end,Date.parse("2026-12-03T16:30:00Z"));assert.equal(w.start,Date.parse("2026-12-02T17:00:00Z"));
 const row=(t,p,visits=null)=>({bucket:new Date(t).toISOString(),playing:p,visits});
 const rows=[row(w.start,0,100),row(w.end,10,140),row(w.end,10,140),row(w.start-1800000,200),row(w.end+1800000,999),row(w.start+1800000,5),row(w.start+1800000,7),row(w.start+1000,200)];
 const selected=withinWindow(rows,w);assert.equal(selected.length,3);
 assert.deepEqual(coverage(rows,w),{observed:2,expected:48,missing:46,percent:4});
 const s=workspaceStats(selected);assert.equal(s.peak,10);assert.equal(s.low,0);assert.equal(s.visitsChange,40);assert.equal(s.count,2);
 assert.equal(withinWindow(rows,w,true).length,1);
 assert.equal(analyticsWindow("720",now).start,Date.parse("2026-11-04T00:00:00Z"));
 assert.equal(analyticsWindow("168",now).count,336);
});
test("workspace statistics preserve missing values and daily sample weights",()=>{
 const rows=[{day:"2026-12-02",average_ccu:10,sample_count:2,peak:null,low:null,last_playing:10,first_visits:100,last_visits:130},{day:"2026-12-03",average_ccu:20,sample_count:6,peak:null,low:null,last_playing:20,first_visits:130,last_visits:180}];
 const s=workspaceStats(rows,true);assert.equal(s.avg,17.5);assert.equal(s.peak,null);assert.equal(s.low,null);assert.equal(s.visitsChange,80);assert.equal(s.count,8);assert.equal(s.favorites,null);
 assert.equal(workspaceStats([{bucket:"2026-12-03T16:00:00Z",playing:null}]),null);
 assert.equal(workspaceStats([rows[0]],true).visitsChange,30);
});
test("workspace overview counts a universe once and reports unresolved and stale bookmarks",()=>{
 const now=Date.parse("2026-12-03T16:44:00Z");
 const rows=[{kind:"game",id:"1",updated:"2026-12-03T16:00:00Z",fields:{"Universe ID":10,Playing:20,Visits:100}},{kind:"game",id:"2",updated:"2026-12-03T15:00:00Z",fields:{"Universe ID":10,Playing:19,Visits:99}},{kind:"game",id:"3",stale:true,updated:"2026-12-01T16:00:00Z",fields:{"Universe ID":11,Playing:0,Visits:200}},{kind:"game",id:"4",fields:{Playing:500}},{kind:"group",id:"5",fields:{Playing:500}}];
 const s=portfolioSummary(rows,now);assert.equal(s.games,4);assert.equal(s.unique,2);assert.equal(s.unresolved,1);assert.deepEqual(s.playing,{value:20,loaded:2,cached:1,total:2,unresolved:1});assert.equal(s.visits.value,300);
});
test("workspace collection moves are scoped to distinct selected rows and validated names",()=>{
 assert.equal(collectionName("  Games  "),"Games");assert.equal(collectionName(" "),null);assert.equal(collectionName("x".repeat(81)),null);
 assert.deepEqual(moveCandidates([{rowId:"a",collectionId:"c"},{rowId:"b",collectionId:null},{rowId:"a",collectionId:"c"},{kind:"game"}],null),["a"]);
 assert.deepEqual(moveCandidates([{rowId:"a",collectionId:"c"},{rowId:"b",collectionId:null}],"c"),["b"]);
});

test("workspace widget migration preserves valid values and limits local data",()=>{
 const rows=cleanWidgets([{kind:"devex",values:{amount:"50000",rate:"legacy",secret:"x"},label:" My plan ",collapsed:true},{kind:"tax",values:{amount:-1,fee:101}},{kind:"unknown"}]);
 assert.deepEqual(rows,[{kind:"devex",values:{amount:"50000",rate:"legacy"},label:"My plan",collapsed:true},{kind:"tax",values:{},label:"",collapsed:false}]);
 assert.equal(cleanWidgets(Array.from({length:20},()=>({kind:"devex"}))).length,8);
 const duplicated=duplicateWidget(rows,0);assert.equal(duplicated.length,3);assert.equal(duplicated[1].collapsed,false);assert.notEqual(duplicated[1].values,rows[0].values);assert.deepEqual(duplicated[1].values,rows[0].values);
 assert.deepEqual(defaultsFor("tax"),{amount:"1000",fee:"30"});
 assert.deepEqual(addPack(rows,"earnings").map(x=>x.kind),["devex","tax","revenue","split"]);
 assert.equal(addPack(Array.from({length:7},()=>newWidget("tax")),"earnings").length,8);
 assert.deepEqual(addPack(rows,"invalid"),rows);
});

test("Connected Tools preserves Place and Universe namespaces and rejects invalid links",()=>{
 const links=connectedLinks("game",{id:100,fields:{"Universe ID":100,"Root Place ID":42}});
 assert.deepEqual(links.map(x=>x.href),["/workspace/?kind=game&id=42","/playground/?endpoint=game&id=100"]);
 assert.deepEqual(connectedLinks("game",{id:100,fields:{"Universe ID":100}}).map(x=>x.href),["/playground/?endpoint=game&id=100"]);
 assert.deepEqual(workspaceIntent("?kind=game&id=42"),{kind:"game",id:"42"});
 for(const q of ["?kind=profile&id=1","?kind=game&id=0","?kind=game&id=9007199254740992","?kind=game&id=42&id=43","?kind=__proto__&id=1"])assert.equal(workspaceIntent(q),null);
 assert.equal(playgroundIntent("?endpoint=evil&id=1",endpointURL),null);
 assert.deepEqual(playgroundIntent("?endpoint=game&id=100",endpointURL),{endpoint:"game",id:"100"});
 assert.equal(connectedLinks("gamepass",{id:4,fields:{"Price (Robux)":0}}).at(-1).href,"/tools/revenue/?price=0");
 assert.deepEqual(calculatorIntent("?amount=100000&rate=legacy&currency=UAH",definitions.devex,["USD","UAH"]),{values:{amount:"100000",rate:"legacy"},currency:"UAH"});
 assert.deepEqual(calculatorIntent("?amount=-1&rate=bad&currency=XXX",definitions.devex,["USD","UAH"]),{values:{},currency:null});
 assert.equal(calculatorHref("devex",definitions.devex,{amount:"100000",rate:"legacy"},"UAH",["USD","UAH"]),"/tools/devex/?amount=100000&rate=legacy&currency=UAH");
});

test("new local-only Studio favorites do not invalidate cloud v1",()=>{assert.deepEqual(localOnlyFavorites(["/studio/#udim2","/studio/#json","https://example.com"]),["/studio/#udim2"]);assert.deepEqual(makePreferenceSnapshot({},"USD",["/studio/#udim2","/studio/#json"]).favorites,["/studio/#json"])});

test("Studio UI generators validate coordinates, keypoints and easing",()=>{
 const u=udim2(.5,12,.25,-5,800,400);assert.deepEqual(u,{x:412,y:95,code:"UDim2.new(0.5, 12, 0.25, -5)"});
 assert.deepEqual(fromPixels(400,100,800,400),{x:.5,y:.25});
 assert.throws(()=>udim2(.5,1.5,0,0,800,400));
 assert.throws(()=>udim2("",0,0,0,800,400));
 assert.match(sequence([{time:1,value:"#fff"},{time:0,value:"#000"}]).code,/ColorSequenceKeypoint.new\(0, Color3.fromRGB\(0, 0, 0\)\)/);
 assert.throws(()=>sequence([{time:.1,value:"#fff"},{time:1,value:"#000"}]));
 assert.throws(()=>sequence([{time:0,value:0,envelope:-1},{time:1,value:1}],"number"));
 assert.match(sequence([{time:0,value:0,envelope:2},{time:1,value:1}],"number").code,/NumberSequenceKeypoint.new\(0, 0, 2\)/);
 assert.equal(tweenInfo(.5,"Quad","Out",0,false,0),"TweenInfo.new(0.5, Enum.EasingStyle.Quad, Enum.EasingDirection.Out, 0, false, 0)");
 assert.throws(()=>tweenInfo(.5,"bad","Out",0,false,0));
 const ui={width:800,height:400,x:.5,ox:0,y:.5,oy:0,sx:.5,sw:0,sy:.5,sh:0,ax:.5,ay:.5,radius:12,color:"#123456",text:'a"b'};
 const r=uiFrame(ui);
 assert.equal(r.x,200);assert.equal(r.y,100);assert.equal(r.width,400);assert.match(r.code,/label.AnchorPoint = Vector2.new\(0.5, 0.5\)/);
 assert.match(r.code,/LocalPlayer:WaitForChild\("PlayerGui"\)/);
 assert.match(r.code,/Instance.new\("ScreenGui"\)/);
 assert.match(r.code,/corner.Parent = label\nlabel.Parent = screenGui\nscreenGui.Parent = playerGui$/);
 assert.equal(uiFrame({...ui,radius:999}).radius,100);
 assert.match(uiFrame({...ui,radius:999}).code,/CornerRadius = UDim.new\(0, 999\)/);
 assert.equal(uiFrame({...ui,sx:0,sy:0}).radius,0);
 assert.match(gradient([{time:0,value:"#000"},{time:1,value:"#fff"}],90).code,/gradient.Rotation = 90/);
});

test("CFrame XYZ matrix round trip and localization audit",()=>{
 for(const angles of [[20,30,40],[0,90,20],[30,-90,20],[0,0,0]]){
  const a=cframeFromEuler([1,2,3],angles),b=cframeToEuler([1,2,3],a.matrix),c=cframeFromEuler([1,2,3],b.angles);
  assert.ok(a.matrix.every((v,i)=>Math.abs(v-c.matrix[i])<1e-6));
 }
 assert.throws(()=>cframeToEuler([0,0,0],[1,0,0,0,1,0,0,0,-1]));
 const a=localizationAudit([["Key","Source","en","uk"],["A","Hi {name}","Hi {name}",""],["B","{x} {x}","{x}","{x} {x}"]]);
 assert.equal(a.issueCount,2);assert.equal(a.summary[0].placeholderMismatch,1);assert.equal(a.summary[1].missing,1);
});

test("all 16 Studio routes have unique static SEO pages, canonical links, and compatible favorite keys",()=>{
 const hub=read("studio/index.html"),sitemap=read("sitemap.xml"),catalog=read("catalog/index.html");
 assert.equal(studioRoutes.length,16);
 assert.equal(new Set(studioRoutes.map(t=>t.slug)).size,16);
 for(const t of studioRoutes){
  const path=studioPath(t.id),legacy="/studio/#"+t.id,html=read(path.slice(1)+"index.html");
  assert.equal(sourcePage(html),renderStudioPage(sourcePage(hub),t),path+" generated page");
  assert.ok(html.includes('data-initial-tool="'+t.id+'"'),path);
  assert.ok(hub.includes('href="'+path+'" data-studio-tool="'+t.id+'"'),path);
  assert.ok(catalog.includes('href="'+path+'"'),path);
  assert.ok(sitemap.includes("<loc>https://roprofile.fun"+path+"</loc>"),path);
  assert.equal(canonicalToolHref(legacy),path);assert.equal(legacyToolHref(path),legacy);
 }
 assert.deepEqual(makePreferenceSnapshot({},"USD",["/studio/json-formatter/","/studio/#json"]).favorites,["/studio/#json"]);
 assert.deepEqual(localOnlyFavorites(["/studio/udim2-editor/","/studio/#udim2"]),["/studio/#udim2"]);
 assert.equal(canonicalToolHref("/studio/#unknown"),"/studio/#unknown");
});

test("Studio guide copy has both Ukrainian and Russian translations",()=>{for(const t of studioRoutes)for(const lang of ["uk","ru"])for(const key of ["description","instructions","limit"]){assert.notEqual(translateStudio(lang,t[key]),t[key],t.id+" "+lang+" "+key)}});

test("About page is crawlable, linked from the bot and home, and translated",()=>{
 const html=read("about/index.html");
 assert.match(html,/<h1 class="page-title">About RoProfile<\/h1>/);
 assert.match(html,/Why the name RoProfile\?/);
 assert.match(html,/Roblox username in a Discord slash command/);
 assert.equal((html.match(/class="rp-story-step"/g)||[]).length,4);
 for(const href of ["/explorer/","/studio/","/discord/","/tools/","/workspace/","/playground/","/trading/"])assert.ok(html.includes('class="rp-story-tool" href="'+href+'"'),href);
 for(const path of ["index.html","discord/index.html"])assert.ok(read(path).includes('href="/about/"'));
 assert.ok(read("sitemap.xml").includes("<loc>https://roprofile.fun/about/</loc>"));
 const main=html.match(/<main id="main"[\s\S]*?<\/main>/)[0];
 for(const [,key] of main.matchAll(/<(?:h1|h2|h3|p|small)(?:\s[^>]*)?>([^<>]+)<\/(?:h1|h2|h3|p|small)>/g))for(const lang of ["uk","ru"])assert.notEqual(translateStudio(lang,key),key,lang+" "+key);
});

import {tradingRoutes,tradingPath} from "../docs/assets/trading-routes.mjs";
import {renderTradingPage,renderTradingGuide} from "./render-trading-pages.mjs";
import {rapChange,analyzeInventoryFile,normalizeLimitedIds} from "../docs/assets/trading-core.mjs";
test("ten Trading Hub pages are reproducible, canonical and crawlable",()=>{
 const hub=read("trading/index.html"),catalog=read("catalog/index.html"),sitemap=read("sitemap.xml");
 assert.equal(tradingRoutes.length,10);
 for(const t of tradingRoutes){const path=tradingPath(t.id),html=read(path.slice(1)+"index.html");assert.equal(sourcePage(html),renderTradingPage(sourcePage(hub),t),t.id);assert.ok(hub.includes('href="'+path+'" data-trade-tool="'+t.id+'"'));assert.ok(html.includes('data-initial-tool="'+t.id+'"'));assert.ok(html.includes('<link rel="canonical" href="https://roprofile.fun'+path+'">'));assert.ok(catalog.includes('href="'+path+'"'));assert.ok(sitemap.includes("<loc>https://roprofile.fun"+path+"</loc>"))}
});
test("local trading utilities preserve unknown values, reject bad input and deduplicate IDs",()=>{
 assert.deepEqual(rapChange("1000","1200"),{before:1000,after:1200,difference:200,percent:20});
 assert.equal(rapChange("0","12").percent,null);assert.throws(()=>rapChange("-1","2"));
 const r=analyzeInventoryFile(JSON.stringify({partial:true,items:[{id:"42",rap:100},{id:"42",rap:null},{id:"43",rap:0}]}));
 assert.equal(r.copies,3);assert.equal(r.unique,2);assert.equal(r.known,2);assert.equal(r.total,100);assert.equal(r.partial,true);
 assert.throws(()=>analyzeInventoryFile('{"items":[{"id":"42","rap":-1}]}'));assert.throws(()=>analyzeInventoryFile("bad"));
 assert.deepEqual(normalizeLimitedIds("42, 0042 https://www.roblox.com/catalog/43 invalid"),{ids:["42","43"],invalid:["invalid"],duplicates:1});
});

test("Trading Hub guide text has Ukrainian and Russian translations",()=>{for(const t of tradingRoutes)for(const lang of ["uk","ru"])for(const key of ["description","instructions","limit"])assert.notEqual(translateStudio(lang,t[key]),t[key],t.id+" "+lang+" "+key)});

test("trading route aliases preserve existing cloud favorites and local new tools",()=>{for(const t of tradingRoutes){const legacy="/trading/#"+t.id,path=tradingPath(t.id);assert.equal(canonicalToolHref(legacy),path);assert.equal(legacyToolHref(path),legacy)}const snapshot=makePreferenceSnapshot({theme:"dark"},"USD",["/trading/watchlist/","/trading/rap-change/"]);assert.deepEqual(snapshot.favorites,["/trading/#watch"]);assert.deepEqual(localOnlyFavorites(["/trading/rap-change/"]),["/trading/#rap-change"])});

test("international variants preserve source routes, reciprocal hreflang and public canonicals",()=>{
 if(!international)return;
 const urls=[...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
 const root=urls.filter(x=>!/^\/(uk|ru)\//.test(new URL(x).pathname));
 assert.equal(urls.length,root.length*3);
 for(const url of root){
  const path=new URL(url).pathname;
  const expected={en:url,uk:"https://roprofile.fun/uk"+path,ru:"https://roprofile.fun/ru"+path,"x-default":url};
  for(const lang of ["en","uk","ru"]){
   const target=expected[lang],html=read(new URL(target).pathname.slice(1)+"index.html");
   assert.ok(html.includes('<html lang="'+lang+'"'),target);
   assert.ok(html.includes('data-locale="'+lang+'" data-route="'+path+'"'),target);
   for(const [code,href] of Object.entries(expected))assert.ok(html.includes('hreflang="'+code+'" href="'+href+'"'),target+" "+code);
   assert.ok(urls.includes(target),target);
  }
 }
});
function toolGuide(html,id,path){
 const start=html.indexOf('id="'+id+'"');
 assert.ok(start>=0,path+" is missing "+id);
 let depth=1;
 for(const match of html.slice(start).matchAll(/<div\b[^>]*>|<\/div>/g)){
  depth+=match[0]==="</div>"?-1:1;
  if(depth===0)return html.slice(start,start+match.index);
 }
 assert.fail(path+" has an unclosed "+id);
}
test("priority tools have localized static guides, FAQ and verified DevEx examples",()=>{
 for(const prefix of international?["","uk/","ru/"]:[""]){
  for(const [route,id,count] of [["explorer/profile/","profile-guide",5],["tools/devex/","devex-guide",5],["studio/","studio-guide",4]]){
   const path=prefix+route+"index.html";
   const h=toolGuide(read(path),id,path);
   assert.equal((h.match(/<details><summary>/g)||[]).length,count,path);
   assert.equal((h.match(/<\/details>/g)||[]).length,count,path);
   if(id==="devex-guide"){
    for(const amount of ["$114.00","$380.00","$3,800.00"])assert.ok(h.includes(amount),amount);
    assert.ok(h.includes("https://create.roblox.com/docs/production/monetization/developer-exchange"));
   }
  }
 }
});

test("all remaining calculator guides are available in every published locale",()=>{
 for(const prefix of international?["","uk/","ru/"]:[""]){
  for(const route of ["tax","reversetax","split","revenue","ugcprofit"]){
   const path=prefix+"tools/"+route+"/index.html";
   const h=toolGuide(read(path),route+"-guide",path);
   assert.equal((h.match(/<details><summary>/g)||[]).length,3,prefix+route);
   assert.equal((h.match(/<\/details>/g)||[]).length,3,prefix+route);
  }
 }
});
test("calculator guide examples match shared calculator engine",async()=>{
 const {calculate}=await import("../docs/assets/calculators.mjs");
 assert.deepEqual(calculate("tax",{amount:99,fee:30}).rows,[["Net received","69 R$"],["Estimated fee","30 R$"]]);
 assert.equal(calculate("reversetax",{amount:1000,fee:30}).rows[0][1],"1,429 R$");
 assert.equal(calculate("split",{amount:50000,share:15}).rows[0][1],"7,500 R$");
 assert.equal(calculate("revenue",{price:49,sales:250,fee:30}).rows[0][1],"8,500 R$");
 assert.deepEqual(calculate("ugcprofit",{price:100,sales:20,share:30,cost:1000}).rows,[["Estimated profit","-400 R$"],["Creator revenue","600 R$"],["Break-even sales","34"]]);
});

test("Explorer resource guides and FAQ exist in every published language",()=>{
 for(const prefix of international?["","uk/","ru/"]:[""]){
  for(const route of ["game","group","asset","limited","bundle","badge","gamepass","universe"]){
   const h=read(prefix+"explorer/"+route+"/index.html");
   assert.ok(h.includes('id="'+route+'-guide"'),prefix+route);
   const block=h.match(new RegExp('id="'+route+'-guide">([\\s\\S]*?)</div>'))?.[1]||"";
   assert.equal((block.match(/<details><summary>/g)||[]).length,3,prefix+route);
   assert.equal((block.match(/<\/details>/g)||[]).length,3,prefix+route);
   assert.ok(block.includes('href="/'+prefix),prefix+route);
  }
 }
});

test("all Studio tool pages contain their exact localized practical guide and FAQ",()=>{
 for(const t of studioRoutes)for(const lang of international?["en","uk","ru"]:["en"]){
  const prefix=lang==="en"?"":lang+"/",path=prefix+"studio/"+t.slug+"/index.html";
  const html=read(path),guide=renderStudioGuide(t.id,lang);
  assert.ok(html.includes(guide),path+" guide drift");
  assert.equal((html.match(/id="studio-tool-guide"/g)||[]).length,1,path);
  assert.equal((guide.match(/<details><summary>/g)||[]).length,2,path);
  assert.equal((guide.match(/<\/details>/g)||[]).length,2,path);
 }
});

test("all Trading Hub pages contain their localized practical guides and FAQs",()=>{
 for(const t of tradingRoutes)for(const lang of international?["en","uk","ru"]:["en"]){
  const prefix=lang==="en"?"":lang+"/",path=prefix+"trading/"+t.slug+"/index.html";
  const html=read(path),guide=renderTradingGuide(t.id,lang);
  assert.ok(html.includes(guide),path+" guide drift");
  assert.equal((html.match(/id="trading-tool-guide"/g)||[]).length,1,path);
  assert.equal((guide.match(/<details><summary>/g)||[]).length,2,path);
  assert.equal((guide.match(/<\/details>/g)||[]).length,2,path);
 }
});
test("Trading Hub educational examples match the actual engine",async()=>{
 const {net,rapChange}=await import("../docs/assets/trading-core.mjs");
 assert.equal(net(1000,30),700);
 assert.deepEqual(rapChange(800,1000),{before:800,after:1000,difference:200,percent:25});
 assert.equal(rapChange(0,1000).percent,null);
});

test("DevEx mixed and reverse calculations use integer precision",async()=>{
 const {mixedDevex,reverseDevex,formatUSD}=await import("../docs/assets/devex-extra-core.mjs");
 assert.deepEqual(mixedDevex({standard:100000,legacy:100000,qualified:100000}),{robux:300000n,cents:127000n,meetsMinimum:true});
 assert.equal(formatUSD(127000n),"$1,270.00");
 assert.equal(mixedDevex({standard:29999,legacy:0,qualified:0}).meetsMinimum,false);
 assert.deepEqual(reverseDevex("100"),{standard:26316n,legacy:28572n,qualified:18519n});
 assert.deepEqual(reverseDevex("0,01"),{standard:3n,legacy:3n,qualified:2n});
 assert.throws(()=>reverseDevex("-1"));
 assert.throws(()=>mixedDevex({standard:999999999999,legacy:1,qualified:0}));
 for(const prefix of international?["","uk/","ru/"]:[""]){
  const h=read(prefix+"tools/devex/index.html");
  for(const id of ["devex-extra","devex-mixed","devex-reverse"])assert.ok(h.includes('id="'+id+'"'));
 }
});

test("home and catalog expose task-focused crawlable links in every locale",()=>{
 for(const prefix of international?["","uk/","ru/"]:[""]){
  for(const [path,id] of [["index.html","developer-workflows"],["catalog/index.html","catalog-workflows"]]){
   const h=read(prefix+path);assert.ok(h.includes('id="'+id+'"'),prefix+path);
   const block=h.slice(h.indexOf('id="'+id+'"')).split("</section>")[0];
   assert.equal((block.match(/class="rp-workflow-card"/g)||[]).length,3);
   const hrefs=[...block.matchAll(/<a href="([^"]+)"/g)].map(m=>m[1]);
   assert.equal(hrefs.length,path==="catalog/index.html"?8:7);for(const href of hrefs){assert.ok(href.startsWith("/"+prefix));assert.ok(read(href.slice(1)+"index.html").length)}
  }
  assert.equal((read(prefix+"catalog/index.html").match(/class="catalog-card"/g)||[]).length,51);
 }
});

test("the visual UI editor preserves nested layouts and exports valid object relationships",()=>{
 const frame=makeNode(1,"Frame",null);
 const button={...makeNode(2,"TextButton",1),text:'Play "now"',textSize:32};
 assert.deepEqual(restoreNodes([frame,button]),[frame,button]);
 assert.equal(restoreNodes([button,frame]),null);
 assert.equal(restoreNodes([frame,{...button,textSize:101}]),null);
 assert.deepEqual(removeNode([frame,button],1),[]);
 const code=exportLayout([frame,button]);
 assert.match(code,/element2\.Parent = element1/);
 assert.match(code,/element2\.TextSize = 32/);
 assert.match(code,/element2\.Text = "Play \\"now\\""/);
 assert.match(code,/screenGui\.Parent = playerGui$/);
});

test("the UI editor upgrades earlier layouts and prevents cyclic reparenting",()=>{
 const previous={id:1,kind:"Frame",parent:null,x:24,y:24,width:320,height:220,radius:12,color:"#233557",textColor:"#ffffff",text:"",textSize:18};
 const [frame]=restoreNodes([previous]);
 assert.equal(frame.name,"Frame 1");
 assert.equal(frame.xScale,0);
 const scrolling=makeNode(2,"ScrollingFrame",1),image={...makeNode(3,"ImageLabel",2),image:"23456",xScale:.5};
 const nodes=[frame,scrolling,image];
 assert.equal(moveInto(nodes,1,2),nodes);
 const moved=moveInto(nodes,3,1);
 assert.ok(restoreNodes(moved));
 const code=exportLayout(moved);
 assert.match(code,/element3.Parent = element1/);
 assert.match(code,/element3.Position = UDim2.new\(0.5, 24, 0, 24\)/);
 assert.match(code,/element2.CanvasSize = UDim2.fromOffset\(0, 500\)/);
 assert.match(code,/element3.Image = "rbxassetid:\/\/23456"/);
});

test("duplicating a UI branch remaps all descendants",()=>{
 const nodes=[makeNode(1,"Frame",null),makeNode(2,"TextButton",1),makeNode(3,"Frame",null)];
 const copy=duplicateBranch(nodes,1);
 assert.equal(copy.id,4);
 assert.equal(copy.nodes[4].parent,4);
 assert.equal(copy.nodes[4].kind,"TextButton");
 assert.ok(restoreNodes(copy.nodes));
 assert.equal(duplicateBranch(nodes,99),null);
});

test("UI project files validate their version, shape and hierarchy",()=>{
 const root=makeNode(1,"Frame",null),child=makeNode(2,"TextLabel",1),other=makeNode(3,"Frame",null);
 const nodes=[root,child,other];
 assert.deepEqual(decodeProject(encodeProject("project","Menu",nodes)).nodes,nodes);
 assert.equal(decodeProject(encodeProject("branch","Menu",nodes)),null);
 assert.equal(decodeProject(encodeProject("project","Menu",[{id:1,kind:"Frame",parent:null}])),null);
 assert.equal(decodeProject(encodeProject("project","Menu",[{...root,parent:2},child])),null);
 assert.equal(decodeProject(encodeProject("project","Menu",nodes).replace('"version": 9','"version": 999')),null);
 const inserted=insertBranch(nodes,branchNodes(nodes,1),3);
 assert.deepEqual(inserted.nodes.slice(-2).map(node=>[node.id,node.parent]),[[4,3],[5,4]]);
 assert.equal(dropBranch(nodes,1,2,"inside"),nodes);
 const moved=dropBranch(nodes,1,3,"after");
 assert.deepEqual(moved.map(node=>node.id),[3,1,2]);
 assert.equal(moved[1].zIndex,nodes[0].zIndex);
 assert.equal(dropBranch(nodes,2,3,"inside").find(node=>node.id===2).parent,3);
 const relative=scaleNode(child,parentSize(nodes,2,[800,600]));
 assert.equal(relative.width,0);
 assert.equal(relative.widthScale,0.5625);
 assert.ok(restoreNodes([root,relative]));
});


test("UI projects preserve FontFace and gradient stops while upgrading version 1",()=>{
 const node={...makeNode(1,"TextLabel",null),fontFamily:"rbxasset://fonts/families/AmaticSC.json",fontWeight:"Bold",
  gradient:true,gradientMiddle:true,gradientTime:.3,gradientMidTransparency:.6};
 const file=encodeProject("project","Styles",[node]);
 const restored=decodeProject(file).nodes;
 assert.deepEqual(restored,[node]);
 const code=exportLayout(restored);
 assert.match(code,/Font.new\("rbxasset:\/\/fonts\/families\/AmaticSC.json", Enum.FontWeight.Bold/);
 assert.match(code,/NumberSequenceKeypoint.new\(0.3, 0.6\)/);
 assert.equal(decodeProject(file.replace("AmaticSC.json","unknown.json")),null);
 const legacy=JSON.parse(file);legacy.version=1;
 for(const key of ["fontFamily","fontWeight","fontStyle","gradient","gradientMid","gradientTime"])delete legacy.nodes[0][key];
 const migrated=decodeProject(JSON.stringify(legacy));
 assert.equal(migrated.nodes[0].fontFamily,"");
 assert.equal(migrated.nodes[0].gradient,false);
});


test("generated Luau files restore Unicode projects and reject modified scripts",()=>{
 const nodes=[{...makeNode(1,"TextLabel",null),text:"Привіт!"}];
 const source=encodeLuauProject("Проєкт",nodes);
 assert.deepEqual(decodeLuauProject(source.replaceAll("\n","\r\n")),{kind:"project",name:"Проєкт",nodes});
 assert.equal(decodeLuauProject(source+"\nprint('extra')"),null);
 assert.equal(decodeLuauProject("print('external')"),null);
});

test("gradient sequences validate ordering, support a stroke target and preserve project palettes",()=>{
 const node={...makeNode(1,"Frame",null),gradient:true,stroke:3,gradientTarget:"stroke",gradientOffsetX:.25,
  gradientColors:[[0,"#ffffff"],[.32,"#224466"],[.78,"#4455ee"],[1,"#000000"]],
  gradientTransparency:[[0,0],[.6,.9],[1,0]]};
 const json=encodeProject("project","Palette",[node],["#a12bcd"]);
 assert.deepEqual(decodeProject(json).palette,["#a12bcd"]);
 assert.deepEqual(decodeLuauProject(encodeLuauProject("Palette",[node],["#a12bcd"])).nodes,[node]);
 assert.match(exportLayout([node]),/gradient1.Parent = stroke1/);
 assert.match(exportLayout([node]),/gradient1.Offset = Vector2.new\(0.25, 0\)/);
 for(const invalid of [[[0,"#ffffff"],[.9,"#000000"],[.5,"#aabbcc"],[1,"#000000"]],[[0,"#ffffff"],[.8,"#000000"]]]){
  assert.equal(decodeProject(encodeProject("project","Broken",[{...node,gradientColors:invalid}])),null);
 }
 assert.equal(decodeProject(json.replace("#a12bcd","invalid")),null);
});


test("responsive modifiers affect nested logical size and survive file exchange",()=>{
 const parent={...makeNode(1,"Frame",null),width:300,height:400,aspectConstraint:true,ratio:2};
 const text={...makeNode(2,"TextLabel",1),textScaled:true,textConstraint:true,minText:9,maxText:26,sizeConstraint:true,maxWidth:150, widthScale:1};
 assert.deepEqual(parentSize([parent,text],2,[800,450]),[300,150]);
 assert.deepEqual(logicalNodeSize(text,300,150),[150,48]);
 const nodes=decodeProject(encodeProject("project","Responsive",[parent,text])).nodes;
 assert.match(exportLayout(nodes),/Instance.new\("UIAspectRatioConstraint"\)/);
 assert.match(exportLayout(nodes),/Instance.new\("UITextSizeConstraint"\)/);
 assert.match(exportLayout(nodes),/Instance.new\("UISizeConstraint"\)/);
 assert.equal(decodeProject(encodeProject("project","Invalid",[parent,{...text,minWidth:180}])),null);
});
test("all sixteen built-in templates are valid portable branches",()=>{
 assert.equal(builtinTemplates.length,16);
 for(const template of builtinTemplates)assert.deepEqual(decodeProject(encodeProject("branch",template.name,template.nodes))?.nodes,template.nodes,template.name);
});


test("directional resizing preserves the opposite edge with anchors and rotation",()=>{
 const node={...makeNode(1,"Frame",null),width:100,height:80,x:150,y:90,anchorX:.5,anchorY:.5};
 assert.deepEqual(resizeGeometry(node,[800,450],[-1,0],[-20,0],n=>n),{width:120,height:80,x:140,y:90});
 assert.deepEqual(resizeGeometry({...node,rotation:90},[800,450],[1,0],[0,20],n=>n),{width:120,height:80,x:150,y:100});
 const gridExceptX=(value,axis)=>axis===0?value:Math.round(value/16)*16;
 const corner=resizeGeometry(node,[800,450],[1,1],[7,7],gridExceptX);
 assert.equal(corner.width,107);
 assert.equal(corner.height,80);
 assert.equal(wrappedRotation(195),-165);
 assert.deepEqual(rotateVector([4,3],0),[4,3]);
});


test("object snapping uses the closest edge or center within the screen tolerance",()=>{
 assert.deepEqual(nearestAlignment(10,20,37,[48,60,100],6),{target:48,correction:1});
 assert.deepEqual(nearestAlignment(10,20,19,[53],5),{target:53,correction:4});
 assert.equal(nearestAlignment(10,20,19,[100],6),null);
});

test("ScreenGui settings and list layout survive project and Luau exchange",()=>{
 const nodes=[{...makeNode(1,"Frame",null),listLayout:"Horizontal",listGap:12},makeNode(2,"TextLabel",1)];
 const settings={Enabled:false,ResetOnSpawn:false,IgnoreGuiInset:true,ClipToDeviceSafeArea:true,DisplayOrder:17,ScreenInsets:"DeviceSafeInsets",ZIndexBehavior:"Global"};
 const saved=decodeProject(encodeProject("project","Lists",nodes,[],settings));
 assert.deepEqual(saved.screen,settings);
 assert.deepEqual(decodeLuauProject(encodeLuauProject("Lists",nodes,[],settings)).nodes,nodes);
 assert.match(exportLayout(nodes,settings),/screenGui.ScreenInsets = Enum.ScreenInsets.DeviceSafeInsets/);
 assert.match(exportLayout(nodes,settings),/Enum.FillDirection.Horizontal/);
 assert.equal(decodeProject(encodeProject("project","Invalid",nodes,[],{DisplayOrder:.1})),null);
});

test("layout schemas preserve typed list, grid, table and page settings",async()=>{
 const {normalizeLayout,layoutBoxes}=await import("../docs/assets/studio-editor-layouts.mjs");
 const children=[{...makeNode(2,"Frame",1),width:80,height:30,layoutOrder:2},{...makeNode(3,"Frame",1),width:80,height:30,layoutOrder:1}];
 const size=node=>[node.width,node.height];
 const grid=normalizeLayout({kind:"UIGridLayout",FillDirectionMaxCells:2,StartCorner:"TopRight"});
 assert.deepEqual(layoutBoxes(grid,children,250,200,size).get(3),{position:[105,0],dimensions:[100,100]});
 const list=normalizeLayout({kind:"UIListLayout",Wraps:true,Padding:[0,5]});
 assert.deepEqual(layoutBoxes(list,children,100,200,size).get(2).position,[0,35]);
 const page=normalizeLayout({kind:"UIPageLayout",Circular:true});
 assert.equal(layoutBoxes(page,children,200,200,size,1).get(2).hidden,false);
 const table=normalizeLayout({kind:"UITableLayout",FillEmptySpaceColumns:true});
 const cell={...makeNode(4,"TextLabel",2),width:50,height:25};
 assert.deepEqual(layoutBoxes(table,children,200,150,size,0,id=>id===2?[cell]:[]).get(4).dimensions,[200,25]);
 assert.equal(normalizeLayout({...grid,CellSize:[0,2.5,0,10]}),null);
 for(const layout of [grid,list,page,table]){
  const nodes=[{...makeNode(1,"Frame",null),layout},...children];
  assert.deepEqual(decodeProject(encodeProject("project","Layout",nodes)).nodes,nodes);
  assert.ok(exportLayout(nodes).includes('Instance.new("'+layout.kind+'")'));
 }
});

test("offset padding and UI scale survive project exchange",()=>{
 const nodes=[{...makeNode(1,"Frame",null),paddingLeft:18,paddingBottom:9,uiScale:1.25}];
 assert.deepEqual(decodeProject(encodeProject("project","Modifiers",nodes)).nodes,nodes);
 assert.match(exportLayout(nodes),/PaddingLeft = UDim.new\(0, 18\)/);
 assert.match(exportLayout(nodes),/scale1.Scale = 1.25/);
});

test("mixed UIPadding resolves per axis through nested parent sizes and UIFlexItem distributes space",async()=>{
 const {layoutBoxes,normalizeLayout}=await import("../docs/assets/studio-editor-layouts.mjs");
 const outer={...makeNode(1,"Frame",null),width:300,height:200,paddingLeft:10,paddingLeftScale:.1,paddingTopScale:.25};
 const inner={...makeNode(2,"Frame",1),width:0,height:0,widthScale:.5,heightScale:1,paddingRightScale:.1};
 const one={...makeNode(3,"TextLabel",2),width:40,height:30,flexEnabled:true,flexMode:"Custom",flexGrow:2};
 const two={...makeNode(4,"TextLabel",2),width:40,height:30,flexEnabled:true,flexMode:"Grow"};
 assert.deepEqual(parentSize([outer,inner,one,two],3,[800,600]),[117,150]);
 const layout=normalizeLayout({kind:"UIListLayout"});
 const boxes=layoutBoxes(layout,[one,two],200,100,node=>[node.width,node.height]);
 assert.equal(boxes.get(3).dimensions[0],120);
 assert.deepEqual(boxes.get(4).position,[120,0]);
 const nodes=[outer,inner,one,two];
 assert.deepEqual(decodeProject(encodeProject("project","Flex and padding",nodes)).nodes,nodes);
 assert.match(exportLayout(nodes),/PaddingLeft = UDim.new\(0.1, 10\)/);
 assert.match(exportLayout(nodes),/flex3.FlexMode = Enum.UIFlexMode.Custom/);
});

test("AutomaticSize grows from its Size floor and respects size constraints and selected axes",()=>{
 const node={...makeNode(1,"TextLabel",null),automaticSize:"Y",width:40,height:20,
  sizeConstraint:true,minHeight:10,maxHeight:80,stroke:2,strokeEnabled:false};
 assert.deepEqual(logicalNodeSize(node,240,200,[150,90]),[40,80]);
 assert.deepEqual(logicalNodeSize(node,240,200,[4,5]),[40,20]);
 assert.deepEqual(decodeProject(encodeProject("project","Sizing",[node])).nodes,[node]);
 assert.match(exportLayout([node]),/AutomaticSize = Enum.AutomaticSize.Y/);
 assert.match(exportLayout([node]),/stroke1.Enabled = false/);
});

test("UITableLayout fills tracks while individual cells honor UISizeConstraint",async()=>{
 const {layoutBoxes,normalizeLayout}=await import("../docs/assets/studio-editor-layouts.mjs");
 const row=makeNode(2,"Frame",1);
 const cell={...makeNode(3,"Frame",2),width:50,height:20,sizeConstraint:true,maxWidth:80,maxHeight:30};
 const layout=normalizeLayout({kind:"UITableLayout",FillEmptySpaceColumns:true,FillEmptySpaceRows:true});
 const boxes=layoutBoxes(layout,[row],240,100,(node,w,h)=>logicalNodeSize(node,w,h),0,()=>[cell]);
 assert.deepEqual(boxes.get(2).dimensions,[240,100]);
 assert.deepEqual(boxes.get(3).dimensions,[80,30]);
});

test("UITableLayout handles horizontal fixture orientation, vertical rows and equal fill tracks",async()=>{
 const {layoutBoxes,normalizeLayout}=await import("../docs/assets/studio-editor-layouts.mjs");
 const groups=[2,3,4].map(id=>makeNode(id,"Frame",1));
 const cells=groups.map(({id})=>[0,1].map(index=>({
  ...makeNode(id*10+index,"TextLabel",id),width:index===0?100:65,height:index===0?34:30,layoutOrder:index
 })));
 const preview=options=>layoutBoxes(
  normalizeLayout({kind:"UITableLayout",Padding:[0,7,0,6],FillEmptySpaceColumns:true,...options}),
  groups,350,140,(node,w,h)=>logicalNodeSize(node,w,h),0,id=>cells[id-2]??[]
 );
 const horizontal=preview({FillDirection:"Horizontal",MajorAxis:"RowMajor"});
 assert.deepEqual(groups.map(({id})=>horizontal.get(id).position),[[0,0],[107,0],[214,0]]);
 assert.deepEqual(horizontal.get(21),{position:[0,73],dimensions:[100,67]});
 const vertical=preview({FillDirection:"Vertical",MajorAxis:"RowMajor"});
 assert.deepEqual(groups.map(({id})=>vertical.get(id).position),[[0,0],[0,40],[0,80]]);
 assert.deepEqual(vertical.get(21),{position:[178.5,0],dimensions:[171.5,34]});
 assert.deepEqual(preview({FillDirection:"Vertical",MajorAxis:"ColumnMajor"}),horizontal);
});

test("list flex distributes rendered sizes across nested UIScale",async()=>{
 const {normalizeLayout,layoutBoxes}=await import("../docs/assets/studio-editor-layouts.mjs");
 const parent={...makeNode(1,"Frame",null),width:350,height:125,uiScale:1.15,paddingLeft:6,paddingLeftScale:.1,paddingRightScale:.05};
 const a={...makeNode(2,"TextLabel",1),width:56,height:42,uiScale:.8,flexEnabled:true,flexMode:"Custom",flexGrow:1};
 const b={...a,id:3,uiScale:1,flexGrow:2};
 const layout=normalizeLayout({kind:"UIListLayout",Padding:[0,8],HorizontalFlex:"Fill"});
 const inner=parentSize([parent,a,b],2,[1270,830]);
 const boxes=layoutBoxes(layout,[a,b],...inner,logicalNodeSize);
 const first=boxes.get(2).dimensions[0]*a.uiScale;
 const second=boxes.get(3).dimensions[0];
 assert.ok(Math.abs(first*parent.uiScale-122)<1);
 assert.ok(Math.abs(second*parent.uiScale-205)<1);
 assert.ok(Math.abs(first+8+second-inner[0])<.0001);
 assert.equal(boxes.get(3).position[0],first+8);
});

test("ScreenGui preview separates the full viewport, device and core UI bounds",async()=>{
 const {screenPreviewRegions}=await import("../docs/assets/studio-editor-geometry.mjs");
 assert.deepEqual(screenPreviewRegions(874,401,"None").layout,[0,0,874,401]);
 assert.deepEqual(screenPreviewRegions(874,401,"DeviceSafeInsets").layout,[62,0,750,381]);
 assert.deepEqual(screenPreviewRegions(874,401,"CoreUISafeInsets").layout,[62,36,750,345]);
 assert.deepEqual(screenPreviewRegions(1270,830,"TopbarSafeInsets").layout,[0,0,1270,36]);
});

test("image toolbox distinguishes storefront IDs and filters thumbnail responses",async()=>{
 const {parseImageAsset,thumbnailLoader}=await import("../docs/assets/studio-editor-images.mjs");
 assert.deepEqual(parseImageAsset("rbxassetid://6319951708"),{id:"6319951708",store:false});
 assert.deepEqual(parseImageAsset("https://create.roblox.com/store/asset/6319951718/example"),{id:"6319951718",store:true});
 assert.equal(parseImageAsset("https://create.roblox.com.example/store/asset/1"),null);
 const calls=[];
 const load=thumbnailLoader(async(url,options)=>{
  calls.push(url);assert.equal(options.credentials,"omit");
  return {ok:true,json:async()=>({images:{"1":"https://t0.rbxcdn.com/test","2":"https://external.example/test"}})};
 });
 const first=load("1");
 assert.equal(first,load("1"));
 assert.deepEqual(await Promise.all([first,load("2")]),["https://t0.rbxcdn.com/test",null]);
 assert.equal(calls.length,1);
});

test("image texture settings persist and preserve legacy Luau defaults",async()=>{
 const {exportRbxmx}=await import("../docs/assets/studio-editor-rbxmx.mjs");
 const legacy=makeNode(1,"ImageButton",null);
 assert.doesNotMatch(exportLayout([legacy]),/SliceCenter|HoverImage|PressedImage/);
 const node={...legacy,image:"6319951708",hoverImage:"123",pressedImage:"456",rectOffsetX:32,rectSizeX:128,sliceRight:24,sliceBottom:16,
  sliceScale:1.5,tileScaleX:.5,tileOffsetY:40,resampleMode:"Pixelated"};
 assert.deepEqual(decodeProject(encodeProject("project","Sprites",[node])).nodes,[node]);
 assert.deepEqual(decodeLuauProject(encodeLuauProject("Sprites",[node])).nodes,[node]);
 assert.match(exportLayout([node]),/ImageRectOffset = Vector2.new\(32, 0\)/);
 assert.match(exportRbxmx([node]),/<Rect2D name="SliceCenter"><min>/);
 assert.match(exportLayout([node]),/HoverImage = "rbxassetid:\/\/123"/);
 assert.match(exportRbxmx([node]),/<Content name="PressedImage"><url>rbxassetid:\/\/456<\/url>/);
 assert.equal(restoreNodes([{...node,hoverImage:"not-an-id"}]),null);
 assert.match(exportRbxmx([node]),/<token name="ResampleMode">1<\/token>/);
 assert.equal(restoreNodes([{...node,sliceLeft:30}]),null);
});

test("RoProfile asset catalog keeps store and image IDs separate",async()=>{
 const {catalogFromLinks,readAssetCatalog}=await import("../docs/assets/studio-editor-images.mjs");
 const link="https://create.roblox.com/store/asset/6319951718/example";
 const catalog=catalogFromLinks(link+"\n"+link+"\nhttps://example.com/store/asset/2");
 assert.equal(catalog.assets.length,1);
 assert.equal(readAssetCatalog(catalog)[0].imageId,"");
 catalog.assets[0].imageId="6319951708";
 assert.equal(readAssetCatalog(catalog)[0].imageId,"6319951708");
});

test("explicit GUI components preserve identities, legacy effects and detached branches",async()=>{
 const {componentSchemas,isComponent,isScript,makeComponent,migrateComponents,projectGui}=await import("../docs/assets/studio-editor-core.mjs");
 const frame={...makeNode(1,"Frame",null),stroke:4,gradient:true,gradientTarget:"stroke",gradientStart:"#102030",
  uiScale:1.4,layout:{kind:"UIListLayout",Padding:[0,8]},paddingTop:14,aspectConstraint:true,sizeConstraint:true};
 const text={...makeNode(2,"TextLabel",1),textScaled:true,textConstraint:true,flexEnabled:true};
 const nodes=migrateComponents([frame,text]);
 assert.deepEqual(migrateComponents(nodes),nodes);
 assert.equal(Object.keys(componentSchemas).filter(kind=>!isScript(kind)).length,13);
 const stroke=nodes.find(node=>node.kind==="UIStroke");
 const gradient=nodes.find(node=>node.kind==="UIGradient");
 assert.equal(gradient.parent,stroke.id);
 assert.deepEqual(projectGui(nodes)[0].strokePaint.gradientColors,[[0,"#102030"],[1,"#666666"]]);
 assert.equal(projectGui(nodes)[0].paddingTop,14);
 assert.equal(projectGui(nodes)[1].textConstraint,true);
 const saved=encodeProject("project","Shop",nodes);
 assert.equal(JSON.parse(saved).version,10);
 assert.deepEqual(decodeProject(saved).nodes,restoreNodes(nodes));
 assert.deepEqual(decodeLuauProject(encodeLuauProject("Shop",nodes)).nodes,restoreNodes(nodes));
 assert.match(exportLayout(nodes),new RegExp(`element${gradient.id}\\.Parent = element${stroke.id}`));
 assert.equal(dropBranch(nodes,stroke.id,gradient.id,"inside"),nodes);
 const moved=dropBranch(nodes,stroke.id,2,"inside");
 assert.equal(moved.find(node=>node.id===stroke.id).parent,2);
 assert.equal(projectGui(moved)[0].stroke,0);
 assert.equal(projectGui(moved)[1].stroke,4);
 const branch=decodeProject(encodeProject("branch","Border",branchNodes(nodes,stroke.id))).nodes;
 assert.ok(insertBranch(nodes,branch,1).nodes.filter(node=>node.kind==="UIStroke").length>1);
 assert.equal(insertBranch(nodes,branch,gradient.id),null);
 const frameOnly={...makeNode(1,"Frame",null),radius:0};
 for(const kind of Object.keys(componentSchemas)){
  const parent=kind==="UITextSizeConstraint"?{...makeNode(1,"TextLabel",null),radius:0}:frameOnly;
  const component=makeComponent(2,kind,1);
  const valid=restoreNodes([parent,component]);
  assert.ok(isComponent(valid?.[1]?.kind),kind);
  assert.deepEqual(decodeProject(encodeProject("project","Shop",valid)).nodes,valid,kind);
 }
});

test("editor capacity accepts large projects and rejects explicit count and version overflow",async()=>{
 const {limit,instanceLimit,fileLimit,projectLimit,makeNode,makeComponent,restoreNodes,capacityError}=await import("../docs/assets/studio-editor-core.mjs");
 const {encodeProject,decodeProject,encodeLuauProject,decodeLuauProject,insertBranch}=await import("../docs/assets/studio-editor-projects.mjs");
 assert.deepEqual([limit,instanceLimit,fileLimit,projectLimit],[500,2000,5242880,20]);
 for(const count of [50,100,250,500]){
  const nodes=[];
  for(let i=0;i<count;i++){
   const id=i*4+1,kind=i%5===0?"Frame":i%5===1?"ImageLabel":"TextLabel";
   const parent=i%5===0?null:(i-i%5)*4+1;
   nodes.push({...makeNode(id,kind,parent),name:"Upgrade "+i,radius:0},
    makeComponent(id+1,"UICorner",id),makeComponent(id+2,"UIStroke",id),
    makeComponent(id+3,"UIGradient",id+2));
  }
  assert.equal(restoreNodes(nodes).length,count*4);
  for(const [encode,decode] of [[(name,nodes)=>encodeProject("project",name,nodes),decodeProject],[encodeLuauProject,decodeLuauProject]]){
   const file=encode("Upgrades",nodes);
   assert.ok(Buffer.byteLength(file)<=fileLimit);
   assert.deepEqual(decode(file)?.nodes,nodes);
  }
  if(count===500){
   assert.equal(capacityError(nodes,[makeNode(2001,"Frame",null)])[0],"Instance limit exceeded");
   assert.equal(capacityError(nodes.filter(x=>x.kind==="Frame"||x.kind==="TextLabel"||x.kind==="ImageLabel"),[makeNode(2001,"Frame",null)])[0],"GUI object limit exceeded");
   assert.equal(insertBranch(nodes,[makeNode(1,"Frame",null)],null),null);
  }
 }
 let error;
 assert.equal(decodeProject(JSON.stringify({format:"roprofile.ui-editor",version:999}),value=>{error=value;}),null);
 assert.deepEqual(error,["Unsupported project format version",999]);
});

test("text and button properties survive editor project formats",async()=>{
 const {makeNode,restoreNodes}=await import("../docs/assets/studio-editor-core.mjs");
 const button={...makeNode(1,"TextButton",null),textStrokeColor:"#112233",textStrokeTransparency:.75,maxVisibleGraphemes:4,richText:true,autoButtonColor:false};
 const legacy={...button};
 for(const key of ["textStrokeColor","textStrokeTransparency","maxVisibleGraphemes","richText","autoButtonColor"])delete legacy[key];
 assert.equal(restoreNodes([legacy])[0].textStrokeTransparency,1);
 assert.equal(restoreNodes([{...button,maxVisibleGraphemes:-2}]),null);
 const source=encodeLuauProject("Typography",[button]);
 assert.match(source,/\.MaxVisibleGraphemes = 4/);
 assert.match(source,/\.AutoButtonColor = false/);
 assert.deepEqual(decodeLuauProject(source).nodes,[button]);
 assert.deepEqual(decodeProject(encodeProject("project","Typography",[button])).nodes,[button]);
});

test("directional navigation references survive project and export round trips",async()=>{
 const {makeNode,exportLayout,restoreNodes}=await import("../docs/assets/studio-editor-core.mjs");
 const {exportRbxmx}=await import("../docs/assets/studio-editor-rbxmx.mjs");
 const nodes=[{...makeNode(3,"TextButton",null),NextSelectionRight:9},makeNode(9,"TextButton",null)];
 assert.equal(decodeProject(encodeProject("project","Links",nodes)).nodes[0].NextSelectionRight,9);
 assert.equal(decodeLuauProject(encodeLuauProject("Links",nodes)).nodes[0].NextSelectionRight,9);
 const code=exportLayout(nodes);
 assert.ok(code.indexOf("element3.NextSelectionRight = element9")>code.indexOf("local element9"));
 assert.match(exportRbxmx(nodes),/<Ref name="NextSelectionRight">GUI9<\/Ref>/);
 assert.equal(restoreNodes(nodes.slice(0,1))[0].NextSelectionRight,null);
 assert.equal(insertBranch(nodes,nodes,null).nodes.at(-2).NextSelectionRight,2);
});

test("scrollbar, modal and video settings survive project formats",async()=>{
 const {exportRbxmx}=await import("../docs/assets/studio-editor-rbxmx.mjs");
 const scroll={...makeNode(1,"ScrollingFrame",null),elasticBehavior:"Never",horizontalScrollBarInset:"Always",
  verticalScrollBarInset:"ScrollBar",verticalScrollBarPosition:"Left",scrollTopImage:"123",scrollMidImage:"456",scrollBottomImage:"789"};
 const nodes=[scroll,{...makeNode(2,"TextButton",null),modal:true},{...makeNode(3,"VideoFrame",null),video:"246",looped:true}];
 assert.deepEqual(decodeProject(encodeProject("project","Native properties",nodes)).nodes,nodes);
 assert.deepEqual(decodeLuauProject(encodeLuauProject("Native properties",nodes)).nodes,nodes);
 const luau=exportLayout(nodes),xml=exportRbxmx(nodes);
 assert.match(luau,/VerticalScrollBarPosition = Enum.VerticalScrollBarPosition.Left/);
 assert.match(luau,/Modal = true/);
 assert.match(luau,/Video = "rbxassetid:\/\/246"/);
 assert.match(xml,/<token name="HorizontalScrollBarInset">2<\/token>/);
 assert.match(xml,/<Content name="BottomImage"><url>rbxassetid:\/\/789<\/url>/);
 assert.match(xml,/<bool name="Looped">true<\/bool>/);
 assert.equal(restoreNodes([{...scroll,elasticBehavior:"Invalid"}]),null);
 assert.doesNotMatch(exportLayout([makeNode(1,"ScrollingFrame",null)]),/ElasticBehavior|ScrollBarInset|TopImage/);
});
