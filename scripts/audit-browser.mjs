import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,stat,mkdir} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";
const root=fileURLToPath(new URL("../docs/",import.meta.url)),out=fileURLToPath(new URL("../audit-screenshots/",import.meta.url));
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg",".json":"application/json",".webmanifest":"application/manifest+json"};
const server=createServer(async(req,res)=>{try{let path=resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(path!==resolve(root)&&!path.startsWith(resolve(root)+sep))throw Error("path");if((await stat(path)).isDirectory())path=resolve(path,"index.html");res.writeHead(200,{"Content-Type":types[extname(path)]||"application/octet-stream"});res.end(await readFile(path))}catch{res.writeHead(404);res.end("Not found")}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const base="http://127.0.0.1:"+server.address().port,day=new Date().toISOString().slice(0,10);
let browser;
try{
 await mkdir(out,{recursive:true});browser=await chromium.launch({headless:true});const context=await browser.newContext({reducedMotion:"reduce",locale:"en-US"});
 let fxCalls=0,failFX=false,statusCalls=0;
 await context.route("**/*",async route=>{const u=new URL(route.request().url());if(u.origin===base)return route.continue();if(u.hostname==="status.roprofile.fun"&&u.pathname==="/api/summary"){statusCalls++;return route.fulfill({status:200,headers:{"Access-Control-Allow-Origin":"*"},json:{state:"operational",checkedAt:Date.now()}})}if(u.hostname==="api.roprofile.fun"){const headers={"Access-Control-Allow-Origin":"*"};let json={};if(u.pathname==="/api/exchange-rates"){fxCalls++;if(failFX){failFX=false;return route.fulfill({status:503,headers,json:{error:"Exchange rates unavailable"}})}json={base:"USD",source:"Frankfurter",rates:{UAH:{rate:40,date:day}},cache:{stale:false,updatedAt:new Date().toISOString()}}}else if(u.pathname==="/api/platform-stats")json={started:day,updatedAt:new Date().toISOString(),daily:[{day,pageViews:10,apiRequests:20,discordLookups:1,discordCommands:1}]};else if(u.pathname==="/api/stats")json={servers:7,updatedAt:new Date().toISOString()};
 else if(u.pathname==="/api/group")json={kind:"group",id:42,name:"Audit Community",relations:{Owner:{kind:"profile",id:9,name:"AuditOwner"}},fields:{"Community ID":42,Owner:"AuditOwner",Members:10,Verified:true},url:"https://www.roblox.com/communities/42",image:null};
 else if(u.pathname==="/api/profile")json={user:{id:9,username:"AuditOwner",displayName:"Audit Owner",verified:true,created:"2020-01-01"},stats:{followers:42,connections:10,following:1}};
 else if(u.pathname==="/api/game"){const id=Number(u.searchParams.get("universeId")||u.searchParams.get("id"));json={kind:"game",id,name:"Audit experience "+id,fields:{"Universe ID":id,"Playing":id===42?0:20,"Visits":1000,"Favorites":null,"Likes":3,"Dislikes":1,"Max players":30},cache:{updatedAt:new Date().toISOString()}}}
 else if(u.pathname==="/api/asset")json={kind:"asset",id:Number(u.searchParams.get("id")),name:"Audit asset",fields:{"Asset type ID":9}};
 else if(u.pathname==="/api/limited"){const id=Number(u.searchParams.get("id")),d=new Date(),prev=new Date(d.getTime()-3*86400000).toISOString().slice(0,10);json={kind:"limited",id,name:"Audit collectible "+id,image:null,fields:{"Recent average price (RAP)":10.25},history:{price:[{date:prev,value:8.5},{date:day,value:10.25}],volume:[{date:prev,value:0},{date:day,value:3}]}}}
 else if(u.pathname==="/api/public-inventory")json={userId:"9",items:Array.from({length:10},(_,i)=>({id:String(i+1),name:"Audit item "+(i+1),rap:null})),nextCursor:null};
 else if(u.pathname==="/api/asset-thumbnails")json={images:{}};
 else if(u.pathname==="/api/playground"){if(u.searchParams.get("id")==="999")return route.fulfill({status:503,headers,contentType:"text/plain",body:"Service unavailable"});json={url:"https://users.roblox.com/v1/users/1",data:{id:1,name:"Audit user"},cache:{stale:false,updatedAt:new Date().toISOString()}};}
return route.fulfill({status:200,headers,json})}return route.abort()});
 await context.addInitScript(()=>{if(!localStorage.getItem("roprofile.appearance.v1"))localStorage.setItem("roprofile.appearance.v1",JSON.stringify({theme:"dark",language:"en",motion:"off",density:"comfortable",accent:"blue"}));if(!localStorage.getItem("roprofile.currency.v1"))localStorage.setItem("roprofile.currency.v1","USD")});
 const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 async function ready(path){await page.goto(base+path,{waitUntil:"domcontentloaded"});if(path.startsWith("/tools/")&&path!=="/tools/")await page.locator("#calc-results .calc-result").first().waitFor();if(path==="/catalog/")await page.locator(".catalog-filter-count").first().waitFor();if(path==="/")await page.locator('[data-stat="pageViews"]').filter({hasText:/^10$/}).waitFor();}
 for(const width of [360,390,768,1440]){await page.setViewportSize({width,height:900});for(const [name,path] of [["home","/"],["catalog","/catalog/"],["devex","/tools/devex/"]]){await ready(path);const sizes=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:document.documentElement.clientWidth}));assert.ok(sizes.scroll<=sizes.width+2,name+" at "+width+"px: "+JSON.stringify(sizes));if(width===390||width===1440)await page.screenshot({path:resolve(out,name+"-"+width+".png"),fullPage:true,animations:"disabled"})}}
 await ready("/catalog/");assert.equal(await page.locator(".catalog-card:not([hidden])").count(),38);await page.locator("#catalog-query").fill("devex");assert.equal(await page.locator('.catalog-card[href="/tools/devex/"]:not([hidden])').count(),1);await page.locator("#catalog-query").fill("no-such-tool-xyz");assert.equal(await page.locator(".catalog-card:not([hidden])").count(),0);assert.ok(await page.locator("#catalog-empty").isVisible());await page.locator("#catalog-reset").click();assert.equal(await page.locator(".catalog-card:not([hidden])").count(),38);
 for(const k of ["tax","reversetax","devex","split","revenue","ugcprofit"]){await ready("/tools/"+k+"/");assert.ok(await page.locator("#calc-copy").isEnabled());assert.equal(await page.locator(".calc-fx select option").count(),20)}
 await ready("/tools/devex/");assert.match(await page.locator("#calc-results").innerText(),/\$114\.00/);failFX=true;await page.locator(".calc-fx select").selectOption("UAH");await page.locator(".calc-fx-retry").waitFor({state:"visible"});assert.match(await page.locator("#calc-results").innerText(),/\$114\.00/);await page.locator(".calc-fx-retry").click();await page.locator(".calc-fx-result").waitFor();assert.match(await page.locator(".calc-fx-result").innerText(),/4,560/);assert.equal(fxCalls,2);await page.locator("#calc-inputs input").first().fill("60000");assert.match(await page.locator("#calc-results").innerText(),/\$228\.00/);assert.match(await page.locator(".calc-fx-result").innerText(),/9,120/);
 await page.locator("#calc-inputs input").first().fill("abc");await page.locator(".calc-error").waitFor();assert.ok(await page.locator("#calc-copy").isDisabled());
 for(const [language,label] of [["uk","Орієнтовна сума USD до відрахувань"],["ru","Примерная сумма USD до вычетов"]]){await page.evaluate(language=>{const p=JSON.parse(localStorage.getItem("roprofile.appearance.v1"));localStorage.setItem("roprofile.appearance.v1",JSON.stringify({...p,theme:"light",language}));localStorage.setItem("roprofile.currency.v1","USD")},language);await page.setViewportSize({width:390,height:900});await ready("/tools/devex/");assert.equal(await page.locator(".calc-result-primary > span").innerText(),label);await page.locator("#calc-inputs input").first().fill("60000");assert.equal(await page.locator(".calc-result-primary > span").innerText(),label);assert.match(await page.locator("#calc-results").innerText(),/\$228\.00/);await page.screenshot({path:resolve(out,"devex-light-"+language+".png"),fullPage:true,animations:"disabled"})}

 await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem("roprofile.appearance.v1"));localStorage.setItem("roprofile.appearance.v1",JSON.stringify({...p,language:"en",theme:"dark"}))});
 for(const width of [360,1440]){
  await page.setViewportSize({width,height:900});
  await ready("/explorer/group/?id=42");
  await page.locator(".ex-relation-card").waitFor();
  assert.equal(await page.locator(".ex-relation-card").getAttribute("href"),"/explorer/profile/?id=9");
  await page.locator(".ex-relation-stats").getByText(/42/).waitFor();
  assert.ok(await page.locator(".ex-preview.ex-placeholder").count());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
  await page.screenshot({path:resolve(out,"explorer-group-"+width+".png"),fullPage:true,animations:"disabled"});
  await ready("/explorer/asset/?id=123");
  await page.locator('#explorer-status a[href="/explorer/game/?id=123"]').waitFor();
  await page.locator("#explorer-id").fill("https://www.roblox.com/bundles/123/test");
  await page.locator('.explorer-form button[type="submit"]').click();
  await page.locator('#explorer-status a[href="/explorer/bundle/?id=123"]').waitFor();
  await ready("/trading/?id=123#history");
  await page.getByRole("button",{name:"Load market history",exact:true}).click();
  await page.locator(".ws-market-gap").waitFor({state:"attached"});
  assert.match(await page.locator(".ws-chart-readout strong").innerText(),/10\.25/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
  await page.screenshot({path:resolve(out,"trading-history-"+width+".png"),fullPage:true,animations:"disabled"});
  await ready("/trading/?user=9#inventory");
  await page.getByRole("button",{name:"Load inventory",exact:true}).click();
  await page.locator(".tr-inventory .tr-panel").first().waitFor();
  assert.equal(await page.locator(".tr-inventory .tr-panel").count(),8);
  assert.match(await page.locator(".tr-summary").innerText(),/Unavailable/);
  assert.ok(await page.locator('.tr-inventory a[href="/explorer/limited/?id=1"]').count());
  await page.getByRole("button",{name:"Next",exact:true}).click();
  assert.equal(await page.locator(".tr-inventory .tr-panel").count(),2);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
  await page.screenshot({path:resolve(out,"trading-inventory-"+width+".png"),fullPage:true,animations:"disabled"});
 }

 for(const width of [360,1440]){
  await page.setViewportSize({width,height:900});
  await ready("/studio/#json");
  await page.getByRole("button",{name:"Example",exact:true}).click();
  await page.getByRole("button",{name:"Format JSON",exact:true}).click();
  assert.match(await page.locator("#studio-tool textarea[readonly]").inputValue(),/Example/);
  await page.locator("#studio-tool textarea").first().fill("{");
  assert.equal(await page.locator("#studio-tool textarea[readonly]").inputValue(),"");
  await page.getByRole("button",{name:"Format JSON",exact:true}).click();
  assert.equal(await page.locator("#studio-status").getAttribute("data-error"),"true");
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
  await page.screenshot({path:resolve(out,"studio-"+width+".png"),fullPage:true,animations:"disabled"});
  await ready("/playground/");
  await page.locator("#endpoint").selectOption("user");
  await page.locator("#identifier").fill("1");
  await page.locator("#pg-send").click();
  await page.locator("#api-output").filter({hasText:"Audit user"}).waitFor();
  assert.equal(await page.locator("#api-form").getAttribute("aria-busy"),null);
  await page.locator("#identifier").fill("999");
  await page.locator("#pg-send").click();
  await page.locator("#api-output").filter({hasText:"Non-JSON error response"}).waitFor();
  assert.match(await page.locator("#pg-metrics").innerText(),/503/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
  await page.screenshot({path:resolve(out,"playground-"+width+".png"),fullPage:true,animations:"disabled"});
  await ready("/workspace/");
  await page.locator("#account-status").filter({hasText:"Cloud unavailable. Local workspace remains available."}).waitFor();
  assert.ok(await page.locator("#workspace-form button").isEnabled());
  await page.locator('[data-ws-mode="calculators"]').click();
  await page.locator("#ws-widgets .ws-widget").first().waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
  await page.screenshot({path:resolve(out,"workspace-"+width+".png"),fullPage:true,animations:"disabled"});
 }

 // Design foundation: actual computed values, not only CSS source assertions.
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});
  for(const theme of ["dark","light"]){
   await page.evaluate(theme=>{const p=JSON.parse(localStorage.getItem("roprofile.appearance.v1"));localStorage.setItem("roprofile.appearance.v1",JSON.stringify({...p,theme,accent:"blue",density:"comfortable",motion:"off",language:"en"}))},theme);
   await ready("/catalog/");
   assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue("--rp-design-version").trim()),"3");
   assert.equal(await page.locator(".catalog-card").first().evaluate(e=>getComputedStyle(e).borderTopLeftRadius),"16px");
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
   await page.screenshot({path:resolve(out,"design-catalog-"+theme+"-"+width+".png"),fullPage:true,animations:"disabled"});
   await ready("/tools/devex/");
   assert.equal(await page.locator(".calc-panel").first().evaluate(e=>getComputedStyle(e).borderTopLeftRadius),"16px");
   await page.locator(".settings-trigger").click();
   await page.locator("#preferences[open]").waitFor();
   for(const accent of ["blue","violet","teal"]){
    await page.locator('#preferences [data-choice="accent"][data-value="'+accent+'"]').click();
    const ratio=await page.evaluate(()=>{
     const b=document.createElement("button");b.className="button button-primary";document.body.append(b);const s=getComputedStyle(b),canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");canvas.width=canvas.height=1;
     const lum=c=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=c;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0)};
     const l=[lum(s.color),lum(s.backgroundColor)].sort((a,b)=>b-a);b.remove();return (l[0]+.05)/(l[1]+.05)
    });assert.ok(ratio>=4.5,theme+" "+accent+" primary contrast "+ratio);
   }
   await page.locator("#rp-density").selectOption("compact");
   assert.equal(await page.locator(".calc-panel").first().evaluate(e=>getComputedStyle(e).paddingTop),width===390?"12px":"14px");
   await page.screenshot({path:resolve(out,"design-settings-"+theme+"-"+width+".png"),fullPage:true,animations:"disabled"});
   await page.keyboard.press("Escape");
   assert.equal(await page.locator("#preferences").evaluate(e=>e.open),false);
  }
 }

 await page.setViewportSize({width:1440,height:900});await ready("/");
 await page.locator(".rp-palette-trigger").waitFor();
 assert.equal(await page.locator(".rp-home-tools").evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(" ").length),3);
 await page.keyboard.press("Control+k");await page.locator("#rp-tool-palette[open]").waitFor();
 await page.locator("#rp-tool-palette input").fill("DevEx");
 const devexRow=page.locator(".rp-palette-row").filter({has:page.locator('a[href="/tools/devex/"]')});
 assert.equal(await devexRow.count(),1);
 await devexRow.getByRole("button",{name:"Add favorite · DevEx Calculator",exact:true}).click();
 assert.equal(await page.locator(".rp-favorite-grid a[href='/tools/devex/']").count(),1);
 await page.locator("#rp-tool-palette input").fill("JSON Formatter");
 await page.locator(".rp-palette-row").filter({has:page.locator('a[href="/studio/#json"]')}).getByRole("button",{name:"Add favorite · JSON Formatter",exact:true}).click();
 await page.locator('[data-mode="favorites"]').click();
 assert.equal(await page.locator(".rp-palette-row").count(),2);
 await page.getByRole("button",{name:"Move earlier · JSON Formatter",exact:true}).click();
 assert.equal(await page.locator(".rp-palette-link").first().getAttribute("href"),"/studio/#json");
 await page.screenshot({path:resolve(out,"navigation-favorites.png"),fullPage:true,animations:"disabled"});
 await page.keyboard.press("Escape");await page.reload();await page.locator(".rp-favorite-grid a").first().waitFor();
 assert.equal(await page.locator(".rp-favorite-grid a").first().getAttribute("href"),"/studio/#json");
 await ready("/explorer/group/?id=42");await page.locator(".ex-relation-card").waitFor();
 await page.locator(".rp-palette-trigger").click();await page.locator('[data-mode="history"]').click();
 await page.locator('.rp-palette-link[href="/explorer/group/?id=42"]').waitFor();
 await page.getByRole("button",{name:"Clear history",exact:true}).click();
 assert.match(await page.locator(".rp-palette-list").innerText(),/No recently viewed resources/);
 await page.keyboard.press("Escape");
 await page.setViewportSize({width:360,height:900});await ready("/catalog/");await page.locator(".rp-palette-trigger").click();
 await page.locator("#rp-tool-palette input").fill("JSON");assert.ok(await page.locator(".rp-palette-link").count()>=2);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
 await page.screenshot({path:resolve(out,"navigation-mobile.png"),fullPage:true,animations:"disabled"});
 await page.keyboard.press("Escape");assert.equal(await page.locator("#rp-tool-palette").evaluate(e=>e.open),false);
 await ready("/");await page.locator('.rp-footer-status[data-state="operational"]').waitFor();const beforeStatus=statusCalls;
 await ready("/catalog/");await page.locator('.rp-footer-status[data-state="operational"]').waitFor();assert.equal(statusCalls,beforeStatus);
 await page.evaluate(()=>sessionStorage.setItem("roprofile.status-summary.v1",JSON.stringify({fetchedAt:Date.now(),data:{state:"operational",checkedAt:Date.now()-901000}})));
 await ready("/");await page.locator('.rp-footer-status[data-state="unknown"]').waitFor();assert.equal(statusCalls,beforeStatus);

 await page.setViewportSize({width:360,height:900});await ready("/compare/");
 await page.locator("#compare-type-1").selectOption("universe");await page.locator("#compare-1").fill("42");
 await page.locator("#compare-2").fill("https://www.roblox.com/games/43");
 await page.locator("#compare-form [type=submit]").click();
 await page.locator("#compare-status").filter({hasText:"Comparison complete."}).waitFor();
 assert.equal(await page.locator(".rp-compare-card").count(),2);
 assert.match(await page.locator(".rp-compare-card").first().innerText(),/75%/);
 assert.match(await page.locator(".rp-compare-card").first().innerText(),/—/);
 assert.equal(await page.locator('.rp-compare-card a[href="/explorer/game/?universeId=42"]').count(),1);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
 await page.screenshot({path:resolve(out,"experience-comparison-mobile.png"),fullPage:true,animations:"disabled"});
 await ready("/api-docs/");assert.equal(await page.locator(".rp-api-routes article").count(),16);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
 await page.screenshot({path:resolve(out,"api-documentation-mobile.png"),fullPage:true,animations:"disabled"});
 assert.deepEqual(errors,[]);console.log("Browser smoke: 12 responsive layouts, 38 catalog entries, six calculators, FX failure/retry, invalid input; all API responses mocked.");
 await context.close();
 // Service worker tests have their own context; no production API requests.
 const offlineContext=await browser.newContext({viewport:{width:390,height:900},locale:"en-US",serviceWorkers:"allow"});
 const offlinePage=await offlineContext.newPage();
 await offlineContext.route("**/*",r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await offlinePage.goto(base+"/app/");
 await offlinePage.locator("#pwa-enable").click();
 await offlinePage.locator("#pwa-status").filter({hasText:"Offline tools are ready on this device."}).waitFor({timeout:60000});
 const cacheURLs=await offlinePage.evaluate(async()=>{const names=await caches.keys();return (await Promise.all(names.filter(n=>n.startsWith("roprofile-offline-")).map(async n=>(await (await caches.open(n)).keys()).map(r=>r.url)))).flat()});
 assert.ok(cacheURLs.length>20);
 assert.ok(cacheURLs.every(url=>{const u=new URL(url);return u.origin===base&&!u.pathname.startsWith("/api/")&&!u.pathname.startsWith("/workspace/")&&!u.pathname.startsWith("/explorer/")}));
 await offlineContext.setOffline(true);
 await offlinePage.goto(base+"/tools/devex/",{waitUntil:"domcontentloaded"});
 await offlinePage.locator("#calc-results .calc-result").first().waitFor();
 assert.ok(await offlinePage.locator("#calc-results").innerText());
 await offlinePage.goto(base+"/studio/#json",{waitUntil:"domcontentloaded"});
 await offlinePage.getByRole("button",{name:"Example",exact:true}).click();
 await offlinePage.getByRole("button",{name:"Format JSON",exact:true}).click();
 assert.match(await offlinePage.locator("#studio-tool textarea[readonly]").inputValue(),/Example/);
 await offlinePage.goto(base+"/app/",{waitUntil:"domcontentloaded"});
 await offlinePage.locator("#pwa-status").filter({hasText:"Offline tools are ready on this device."}).waitFor();
 await offlinePage.screenshot({path:resolve(out,"app-offline-mobile.png"),fullPage:true,animations:"disabled"});
 await offlineContext.setOffline(false);
 await offlinePage.locator("#pwa-remove").click();
 await offlinePage.locator("#pwa-status").filter({hasText:"Offline files removed."}).waitFor();
 assert.equal(await offlinePage.evaluate(async()=> (await caches.keys()).filter(n=>n.startsWith("roprofile-offline-")).length),0);
 await offlineContext.close();
 console.log("PWA browser: opt-in setup, actual offline DevEx and Studio, cache isolation, removal.");
}finally{await browser?.close();await new Promise(r=>server.close(r))}
