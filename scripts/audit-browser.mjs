import {studioRoutes,studioPath} from "../docs/assets/studio-routes.mjs";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,stat,mkdir} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";
const root=fileURLToPath(new URL("../docs/",import.meta.url)),out=fileURLToPath(new URL("../audit-screenshots/",import.meta.url));
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg",".json":"application/json"};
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
 else if(u.pathname==="/api/game"){const id=Number(u.searchParams.get("universeId")||u.searchParams.get("id"));json={kind:"game",id,name:id===111262527555232?"Huss Rooms":"Audit experience "+id,fields:{"Universe ID":id,"Root Place ID":id,"Playing":id===42?0:20,"Visits":1000,"Favorites":null,"Likes":3,"Dislikes":1,"Max players":30},cache:{updatedAt:new Date().toISOString()}}}
 else if(u.pathname==="/api/asset")json={kind:"asset",id:Number(u.searchParams.get("id")),name:"Audit asset",fields:{"Asset type ID":9}};
 else if(u.pathname==="/api/limited"){const id=Number(u.searchParams.get("id")),d=new Date(),prev=new Date(d.getTime()-3*86400000).toISOString().slice(0,10);json={kind:"limited",id,name:"Audit collectible "+id,image:null,fields:{"Recent average price (RAP)":10.25},history:{price:[{date:prev,value:8.5},{date:day,value:10.25}],volume:[{date:prev,value:0},{date:day,value:3}]}}}
 else if(u.pathname==="/api/public-inventory")json={userId:"9",items:Array.from({length:10},(_,i)=>({id:String(i+1),name:"Audit item "+(i+1),rap:null})),nextCursor:null};
 else if(u.pathname==="/api/asset-thumbnails")json={images:{}};
 else if(u.pathname==="/api/creator-store-images")json={items:[
  {value:"https://create.roblox.com/store/asset/321",imageId:"",name:"Listing only",author:"Audit"},
  {value:"https://create.roblox.com/store/asset/456",imageId:"789",name:"With texture",author:"Audit"}
 ],next:""};
 else if(u.pathname==="/api/playground"){if(u.searchParams.get("id")==="999")return route.fulfill({status:503,headers,contentType:"text/plain",body:"Service unavailable"});json={url:"https://users.roblox.com/v1/users/1",data:{id:1,name:"Audit user"},cache:{stale:false,updatedAt:new Date().toISOString()}};}
return route.fulfill({status:200,headers,json})}return route.abort()});
 await context.addInitScript(()=>{if(!localStorage.getItem("roprofile.appearance.v1"))localStorage.setItem("roprofile.appearance.v1",JSON.stringify({theme:"dark",language:"en",motion:"off",density:"comfortable",accent:"blue"}));if(!localStorage.getItem("roprofile.currency.v1"))localStorage.setItem("roprofile.currency.v1","USD")});
 const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 const international=(await readFile(resolve(root,"sitemap.xml"),"utf8")).includes("<loc>https://roprofile.fun/uk/</loc>");
 const languagePath=(path,lang)=>international&&lang!=="en"?"/"+lang+path:path;
 async function ready(path){await page.goto(base+path,{waitUntil:"domcontentloaded"});const canonicalPath=path.replace(/^\/(uk|ru)(?=\/)/,"");if(canonicalPath.startsWith("/tools/")&&canonicalPath!=="/tools/"&&!canonicalPath.startsWith("/tools/rate-history/"))await page.locator("#calc-results .calc-result").first().waitFor();if(path==="/catalog/")await page.locator(".catalog-filter-count").first().waitFor();if(path==="/")await page.locator('[data-stat="pageViews"]').filter({hasText:/^10$/}).waitFor();}
 for(const width of [360,390,768,1440]){await page.setViewportSize({width,height:900});for(const [name,path] of [["home","/"],["catalog","/catalog/"],["devex","/tools/devex/"]]){await ready(path);const sizes=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:document.documentElement.clientWidth}));assert.ok(sizes.scroll<=sizes.width+2,name+" at "+width+"px: "+JSON.stringify(sizes));if(width===390||width===1440)await page.screenshot({path:resolve(out,name+"-"+width+".png"),fullPage:true,animations:"disabled"})}}
 for(const width of [360,1440]){
  await page.setViewportSize({width,height:900});
  for(const lang of international?["en","uk","ru"]:["en"]){
   await ready(languagePath("/",lang));
   const aligned=await page.locator("#rp-offline-tools").evaluate(panel=>{
    const footer=document.querySelector(".site-footer .container");
    const box=panel.getBoundingClientRect(),styles=getComputedStyle(footer),frame=footer.getBoundingClientRect();
    return Math.abs(box.left-frame.left-parseFloat(styles.paddingLeft))<=1&&Math.abs(frame.right-box.right-parseFloat(styles.paddingRight))<=1;
   });
   assert.ok(aligned,lang+" offline panel at "+width);
  }
 }
 await context.grantPermissions(["clipboard-read","clipboard-write"],{origin:base});
 await ready("/tools/devex/");
 const share=page.getByRole("button",{name:"Copy calculator link",exact:true});
 assert.equal(await share.locator("img").getAttribute("src"),"/assets/icons/Share.svg");
 const copyResult=await page.locator("#calc-copy").boundingBox(),shareBox=await share.boundingBox();
 assert.ok(shareBox.x-copyResult.x-copyResult.width>=9);
 await share.hover();
 assert.equal(await share.evaluate(button=>getComputedStyle(button,"::after").content),'"Copy calculator link"');
 await share.click();
 const copiedLink=new URL(await page.evaluate(()=>navigator.clipboard.readText()));
 assert.equal(copiedLink.pathname,"/tools/devex/");
 assert.equal(copiedLink.searchParams.get("amount"),"30000");
 await page.locator("#calc-message").filter({hasText:"Copied!"}).waitFor();
 await page.route("https://api.roprofile.fun/api/exchange-history?*",route=>route.fulfill({
  headers:{"Access-Control-Allow-Origin":"*"},
  json:{quote:"UAH",points:[{date:"2026-11-23",rate:45.05},{date:"2026-11-24",rate:45.191}],stale:false}
 }));
 await page.setViewportSize({width:360,height:900});
 await ready("/tools/rate-history/?amount=100000&currency=UAH&rate=legacy");
 await page.locator("#history-output").waitFor();
 assert.match(await page.locator("#history-latest").innerText(),/15,816\.85/);
 assert.match(await page.locator("#history-usd").innerText(),/350\.00/);
 assert.match(await page.locator('[data-rate-estimate="legacy"]').innerText(),/350\.00/);
 assert.match(await page.locator('[data-rate-estimate="standard"]').innerText(),/380\.00/);
 assert.match(await page.locator('[data-rate-estimate="qualified"]').innerText(),/540\.00/);
 await page.locator('input[name="amount"]').fill("30000");
 assert.match(await page.locator('[data-rate-estimate="standard"]').innerText(),/114\.00/);
 assert.match(await page.locator("#history-latest").innerText(),/15,816\.85/);

 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
 await page.locator('select[name="mode"]').selectOption("currency");
 await page.getByRole("button",{name:"Update chart",exact:true}).click();
 await page.locator("#history-output").waitFor();
 assert.match(await page.locator("#history-latest").innerText(),/45\.191/);
 await page.unroute("https://api.roprofile.fun/api/exchange-history?*");
 await page.setViewportSize({width:1440,height:900});
 await ready("/catalog/");assert.equal(await page.locator(".catalog-card:not([hidden])").count(),51);await page.locator("#catalog-query").fill("devex");assert.equal(await page.locator('.catalog-card[href="/tools/devex/"]:not([hidden])').count(),1);await page.locator("#catalog-query").fill("no-such-tool-xyz");assert.equal(await page.locator(".catalog-card:not([hidden])").count(),0);assert.ok(await page.locator("#catalog-empty").isVisible());await page.locator("#catalog-reset").click();assert.equal(await page.locator(".catalog-card:not([hidden])").count(),51);
 for(const k of ["tax","reversetax","devex","split","revenue","ugcprofit"]){await ready("/tools/"+k+"/");assert.ok(await page.locator("#calc-copy").isEnabled());assert.equal(await page.locator(".calc-fx select option").count(),20)}
 // All native selects must open real RoProfile overlays, even without base-select.
 for(const [route,selector] of [["/tools/devex/",".calc-fx select"],["/playground/","#endpoint"],["/workspace/","#ws-sort"]]){
  await ready(route);if(route==="/workspace/")await page.locator('[data-ws-mode="resources"]').click();
  const control=page.locator(selector).first();await control.waitFor();await control.scrollIntoViewIfNeeded();
  const geometry=await control.evaluate(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]});
  await control.click();const popup=page.locator(".rp-global-select-popup:popover-open");await popup.waitFor();
  assert.equal(await control.getAttribute("aria-expanded"),"true",route);
  assert.ok(await popup.locator('[role="option"]').count(),route);
  assert.deepEqual(await control.evaluate(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}),geometry,route);
  assert.ok(await popup.evaluate(n=>{const r=n.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1}),route);
  await page.keyboard.press("Escape");assert.equal(await popup.count(),0);assert.equal(await control.evaluate(n=>document.activeElement===n),true);
 }
 await page.evaluate(()=>{const select=document.createElement("select");select.id="audit-dynamic-select";select.innerHTML='<option value="first">First</option><optgroup label="Group"><option value="disabled" disabled>Disabled</option><option value="second">Second</option></optgroup>';select.style.cssText="position:fixed;top:100px;left:20px;z-index:99";select.addEventListener("change",()=>select.dataset.changed=select.value);document.body.append(select)});
 const dynamic=page.locator("#audit-dynamic-select");await dynamic.focus();await page.keyboard.press("ArrowDown");
 const dynamicMenu=page.locator(".rp-global-select-popup:popover-open");await dynamicMenu.waitFor();assert.equal(await dynamicMenu.locator('[data-value="disabled"]').isDisabled(),true);
 await page.keyboard.press("End");await page.keyboard.press("Enter");assert.equal(await dynamic.inputValue(),"second");assert.equal(await dynamic.getAttribute("data-changed"),"second");assert.equal(await dynamicMenu.count(),0);
 await dynamic.click();await dynamicMenu.waitFor();await dynamic.evaluate(n=>n.remove());await dynamicMenu.waitFor({state:"detached"});
 console.log("Global dropdown controls: real RoProfile overlays, keyboard, dynamic selects and native change events verified");

 await ready("/tools/devex/");assert.match(await page.locator("#calc-results").innerText(),/\$114\.00/);failFX=true;await page.locator(".calc-fx select").click();await page.locator(".rp-global-select-popup [data-value=UAH]").click();await page.locator(".calc-fx-retry").waitFor({state:"visible"});assert.match(await page.locator("#calc-results").innerText(),/\$114\.00/);await page.locator(".calc-fx-retry").click();await page.locator(".calc-fx-result").waitFor();assert.match(await page.locator(".calc-fx-result").innerText(),/4,560/);assert.equal(fxCalls,2);await page.locator("#calc-inputs input").first().fill("60000");assert.match(await page.locator("#calc-results").innerText(),/\$228\.00/);assert.match(await page.locator(".calc-fx-result").innerText(),/9,120/);
 await page.locator("#calc-inputs input").first().fill("abc");await page.locator("#calc-results .calc-error").waitFor();assert.ok(await page.locator("#calc-copy").isDisabled());
 for(const [language,label] of [["uk","Орієнтовна сума USD до відрахувань"],["ru","Примерная сумма USD до вычетов"]]){await page.evaluate(language=>{const p=JSON.parse(localStorage.getItem("roprofile.appearance.v1"));localStorage.setItem("roprofile.appearance.v1",JSON.stringify({...p,theme:"light",language}));localStorage.setItem("roprofile.currency.v1","USD")},language);await page.setViewportSize({width:390,height:900});await ready(languagePath("/tools/devex/",language));assert.equal(await page.locator(".calc-result-primary > span").innerText(),label);await page.locator("#calc-inputs input").first().fill("60000");assert.equal(await page.locator(".calc-result-primary > span").innerText(),label);assert.match(await page.locator("#calc-results").innerText(),/\$228\.00/);await page.screenshot({path:resolve(out,"devex-light-"+language+".png"),fullPage:true,animations:"disabled"})}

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
   // Directory actions should span the available card width and remain readable.
   for(const [route,card,action,count] of [["/catalog/",".catalog-card",".catalog-open",51],["/explorer/",".ex-tool-card",".ex-tool-link",9]]){
    await ready(route);
    assert.equal(await page.locator(card+" "+action).count(),count);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),route+" "+theme+" "+width);
    const metrics=await page.locator(card+" "+action).evaluateAll(nodes=>nodes.map(n=>{
     const parent=n.closest(".catalog-card,.ex-tool-card"),p=getComputedStyle(parent),s=getComputedStyle(n),r=n.getBoundingClientRect(),box=parent.getBoundingClientRect();
     return {height:r.height,width:r.width,available:parent.clientWidth-parseFloat(p.paddingLeft)-parseFloat(p.paddingRight),bottom:box.bottom-r.bottom,border:parseFloat(s.borderTopWidth),center:s.justifyContent,scroll:n.scrollWidth,client:n.clientWidth};
    }));
    assert.ok(metrics.every(m=>m.height>=44&&Math.abs(m.width-m.available)<=2&&m.border>=1&&m.center==="center"&&m.scroll<=m.client+2),route+" action geometry "+JSON.stringify(metrics));
    if(route==="/explorer/")assert.equal(await page.locator(".ex-tool-arrow").count(),0);
    if(route==="/explorer/")await page.screenshot({path:resolve(out,"design-explorer-"+theme+"-"+width+".png"),fullPage:true,animations:"disabled"});
   }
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
   await page.locator("#rp-density-display").click();await page.locator("#rp-density-options [data-value=compact]").click();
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
 await page.locator(".rp-palette-row").filter({has:page.locator('a[href="/studio/json-formatter/"]')}).getByRole("button",{name:"Add favorite · JSON Formatter",exact:true}).click();
 await page.locator('[data-mode="favorites"]').click();
 assert.equal(await page.locator(".rp-palette-row").count(),2);
 await page.getByRole("button",{name:"Move earlier · JSON Formatter",exact:true}).click();
 assert.equal(await page.locator(".rp-palette-link").first().getAttribute("href"),"/studio/json-formatter/");
 await page.screenshot({path:resolve(out,"navigation-favorites.png"),fullPage:true,animations:"disabled"});
 await page.keyboard.press("Escape");await page.reload();await page.locator(".rp-favorite-grid a").first().waitFor();
 assert.equal(await page.locator(".rp-favorite-grid a").first().getAttribute("href"),"/studio/json-formatter/");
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
 // Release history: localized title, note, search, links and original-language restoration.
 const releases=[["ru","Локализация истории обновлений","Заметки к релизам на русском","Переведены все заголовки"],["uk","Локалізація історії оновлень","Примітки до релізів українською","Перекладено всі заголовки"],["en","Changelog localization","Release notes in English","Localized all release titles"]];
 for(const [language,title,note,query] of releases){
  await page.evaluate(language=>{const p=JSON.parse(localStorage.getItem("roprofile.appearance.v1"));localStorage.setItem("roprofile.appearance.v1",JSON.stringify({...p,language}))},language);
  await page.setViewportSize({width:language==="en"?1440:360,height:900});await ready(languagePath("/changelog/",language));
  await page.locator(".release-card h2 [data-release-lang='"+language+"']:not([hidden])").filter({hasText:title}).waitFor();
  assert.equal(await page.locator("#release-language-note").innerText(),note);
  const total=await page.locator(".release-card").count();assert.ok(total>=34);
  assert.equal(await page.locator(".release-card [data-release-lang]:not([hidden])").count(),await page.locator(".release-card [data-release-lang]").count()/3);
  await page.locator("#release-search").fill(query);assert.equal(await page.locator(".release-card:not([hidden])").count(),1);
  await page.locator("#release-search").fill("no-such-release-xyz");assert.ok(await page.locator("#release-empty").isVisible());
  await page.locator("#release-search").fill("");assert.equal(await page.locator(".release-card:not([hidden])").count(),total);
  assert.ok(await page.locator('.release-card [data-release-lang="'+language+'"]:not([hidden]) a[href="https://github.com/KirillmDev/RoProfile/commit/3a36c3c"]').isVisible());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
  await page.screenshot({path:resolve(out,"changelog-"+language+".png"),fullPage:false,animations:"disabled"});
 }


 // Resource controls on the real Workspace page; mock public API responses only.
 await page.evaluate(()=>{
  localStorage.setItem("roprofile.workspace.v1",JSON.stringify([{kind:"game",id:"42",favorite:true},{kind:"game",id:"43"},{kind:"group",id:"42"}]));
  localStorage.removeItem("roprofile.workspace.resource-view.v1");
  const now=Date.now(),base={fetchedAt:now,updated:new Date(now).toISOString(),stale:false,image:null};
  localStorage.setItem("roprofile.workspace.public-cache.v1",JSON.stringify({"game:42":{...base,name:"Alpha",fields:{Playing:0,Visits:100}},"game:43":{...base,name:"Beta",fields:{Playing:50,Visits:200}},"group:42":{...base,name:"Community",fields:{Members:99}}}));
 });
 await page.setViewportSize({width:360,height:900});await ready("/workspace/");
 await page.locator("#account-status").filter({hasText:"Cloud unavailable. Local workspace remains available."}).waitFor();
 await page.locator("#ws-sort").selectOption("playing");
 assert.deepEqual(await page.locator("#workspace-list .ws-resource").evaluateAll(rows=>rows.map(r=>r.dataset.resourceId)),["game:43","game:42","group:42"]);
 await page.locator("#ws-layout-list").click();assert.equal(await page.locator("#workspace-list").getAttribute("data-layout"),"list");
 await page.locator("#ws-search").fill("Alpha");assert.equal(await page.locator("#workspace-list .ws-resource").count(),1);
 await page.locator("#ws-clear-search").click();assert.equal(await page.locator("#workspace-list .ws-resource").count(),3);
 await page.locator('[data-view="favorites"]').click();assert.equal(await page.locator("#workspace-list .ws-resource").count(),1);
 await page.locator('[data-view="all"]').click();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
 await page.reload();await page.locator("#account-status").filter({hasText:"Cloud unavailable. Local workspace remains available."}).waitFor();await page.locator("#workspace-list .ws-resource").first().waitFor();
 assert.equal(await page.locator("#ws-sort").inputValue(),"playing");assert.equal(await page.locator("#workspace-list").getAttribute("data-layout"),"list");
 let refreshCalls=0;await page.route("https://api.roprofile.fun/api/game?*",r=>{refreshCalls++;return r.fulfill({status:429,headers:{"Access-Control-Allow-Origin":"*","Access-Control-Expose-Headers":"Retry-After","Retry-After":"60"},json:{error:"Rate limited"}})});
 await page.locator("#refresh").click();await page.locator("#workspace-status").filter({hasText:"Refresh paused by the API rate limit."}).waitFor();
 assert.equal(refreshCalls,1);assert.equal(await page.locator("#workspace-list .ws-resource").count(),3);
 await page.locator("#refresh").click();await page.locator("#workspace-status").filter({hasText:"Refresh paused by the API rate limit."}).waitFor();assert.equal(refreshCalls,1);
 await page.unroute("https://api.roprofile.fun/api/game?*");
 await page.locator('[data-ws-open="settings"]').click();
 await page.locator("#ws-settings").waitFor();
 assert.ok(await page.locator("#workspace-list").isHidden());
 await page.locator("#ws-reset-layout").click();
 await page.locator('[data-ws-mode="resources"]').click();
 assert.equal(await page.locator("#ws-sort").inputValue(),"saved");
 assert.equal(await page.locator("#workspace-list").getAttribute("data-layout"),"grid");
 await page.locator('[data-ws-mode="analytics"]').click();assert.ok(await page.locator("#ws-analytics").isVisible());assert.ok(await page.locator("#ws-resources").isHidden());
 await page.locator('[data-ws-mode="overview"]').click();assert.ok(await page.locator("#ws-overview-guide").isVisible());assert.ok(await page.locator("#ws-analytics").isHidden());

 await page.screenshot({path:resolve(out,"workspace-resource-list-mobile.png"),fullPage:true,animations:"disabled"});
 await page.evaluate(()=>{localStorage.removeItem("roprofile.workspace.v1");localStorage.removeItem("roprofile.workspace.public-cache.v1")});

 // Local widget workflow, including persistent custom titles and localized controls.
 await page.evaluate(()=>localStorage.setItem("roprofile.workspace.widgets.v1",JSON.stringify([{kind:"devex",values:{amount:"50000",rate:"legacy"}}])));
 await ready("/workspace/");await page.locator('[data-ws-mode="calculators"]').click();
 const widget=page.locator("#ws-widgets .ws-widget").first();
 await widget.locator(".ws-widget-options summary").click();await widget.getByLabel("Custom title").fill("My release plan");
 await widget.getByRole("button",{name:"Save title",exact:true}).click();
 assert.equal(await widget.locator("h3").textContent(),"My release plan");
 await widget.locator(".ws-widget-options summary").click();await widget.getByRole("button",{name:"Duplicate widget",exact:true}).click();
 assert.equal(await page.locator("#ws-widgets .ws-widget").count(),2);
 await page.locator("#ws-collapse-widgets").click();assert.ok(await widget.locator("form").isHidden());assert.ok(await widget.locator(".ws-result").isVisible());
 await page.reload();await page.locator('[data-ws-mode="calculators"]').click();assert.ok(await widget.locator("form").isHidden());assert.equal(await widget.locator("h3").textContent(),"My release plan");
 await page.locator("#ws-expand-widgets").click();assert.ok(await widget.locator("form").isVisible());
 await widget.locator(".ws-widget-options summary").click();await widget.getByRole("button",{name:"Reset inputs",exact:true}).click();assert.equal(await widget.locator('input[name="amount"]').inputValue(),"30,000");
 await page.locator("#ws-add-widget").click();await page.locator("#ws-widget-search").fill("Reverse Tax");
 assert.equal(await page.locator("#ws-widget-picker .ws-picker-card").count(),1);
 await page.locator('[data-widget-pack="earnings"]').click();await page.locator("#ws-dialog-done").click();
 assert.equal(await page.locator("#ws-widgets .ws-widget").count(),4);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
 for(const [lang,title] of [["uk","Віджети калькуляторів"],["ru","Виджеты калькуляторов"]]){
  await page.evaluate(lang=>{const p=JSON.parse(localStorage.getItem("roprofile.appearance.v1")||"{}");localStorage.setItem("roprofile.appearance.v1",JSON.stringify({...p,language:lang}))},lang);
  await ready(languagePath("/workspace/",lang));await page.locator('[data-ws-mode="calculators"]').click();
  assert.equal(await page.locator("#ws-calculators h2").textContent(),title);assert.equal(await widget.locator("h3").textContent(),"My release plan");
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
 }
 await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem("roprofile.appearance.v1")||"{}");localStorage.setItem("roprofile.appearance.v1",JSON.stringify({...p,language:"en"}));localStorage.removeItem("roprofile.workspace.widgets.v1")});

 // Direct Game Explorer links reveal the loaded result, not the search form.
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:700});
  await ready("/explorer/game/?id=111262527555232");
  await page.locator("#explorer-result .explorer-result-header").waitFor();
  await page.waitForFunction(()=>{const r=document.querySelector("#explorer-result").getBoundingClientRect();const h=document.querySelector(".site-header"),p=getComputedStyle(h).position;return scrollY>0&&Math.abs(r.top-((p==="sticky"||p==="fixed")?h.getBoundingClientRect().height:0)-16)<20});
 }
 await ready("/explorer/game/?universeId=42");
 await page.locator("#explorer-result .explorer-result-header").waitFor();
 await page.waitForFunction(()=>scrollY>0);
 await ready("/explorer/game/");
 await page.locator("#explorer-id").fill("42");
 await page.evaluate(()=>{window.scrollTo(0,0);window.explorerScrollCalls=0;const original=window.scrollTo;window.scrollTo=function(...args){window.explorerScrollCalls++;return original.apply(this,args)};document.querySelector(".explorer-form").requestSubmit()});
 await page.locator("#explorer-result .explorer-result-header").waitFor();
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 assert.equal(await page.evaluate(()=>window.explorerScrollCalls),0);
 await page.setViewportSize({width:1440,height:900});
 // Creator Spotlight is specific to the returned game, not merely its name or input.
 await ready("/explorer/game/?id=111262527555232");
 await page.locator(".ex-creator-spotlight").waitFor();
 assert.equal(await page.locator(".ex-celebration").count(),0);
 await page.emulateMedia({reducedMotion:"no-preference"});
 await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem("roprofile.appearance.v1")||"{}");localStorage.setItem("roprofile.appearance.v1",JSON.stringify({...p,motion:"on"}))});
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:700});
  await ready("/explorer/game/?id=111262527555232");
  const overlay=page.locator(".ex-celebration");await overlay.waitFor();
  assert.equal(await overlay.evaluate(e=>getComputedStyle(e).pointerEvents),"none");
  assert.equal(await overlay.getAttribute("aria-hidden"),"true");
  assert.equal(await overlay.locator(".ex-celebration-particle").count(),width===390?26:44);
  assert.match(await overlay.innerText(),/Huss Rooms/);
  await overlay.waitFor({state:"detached",timeout:6000});
  assert.ok(await page.locator(".ex-creator-spotlight").isVisible());
 }
 await ready("/explorer/game/?id=42");await page.locator("#explorer-result .explorer-result-header").waitFor();
 assert.equal(await page.locator(".ex-creator-spotlight,.ex-celebration").count(),0);
 await page.emulateMedia({reducedMotion:"reduce"});
 await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem("roprofile.appearance.v1")||"{}");localStorage.setItem("roprofile.appearance.v1",JSON.stringify({...p,motion:"off"}))});
 await page.setViewportSize({width:1440,height:900});
 // Connected Tools: validated public identifiers and manual confirmation.
 await ready("/explorer/game/?id=42");
 await page.locator('#explorer-result a[href="/workspace/?kind=game&id=42"]').waitFor();
 await page.locator('#explorer-result a[href="/playground/?endpoint=game&id=42"]').click();
 await page.locator("#api-status").filter({hasText:"Request prepared"}).waitFor();assert.equal(await page.locator("#endpoint").inputValue(),"game");
 assert.equal(await page.locator("#identifier").inputValue(),"42");
 assert.match(await page.locator("#api-status").textContent(),/Request prepared/);
 await ready("/workspace/?kind=game&id=42");
 await page.locator("#workspace-status").filter({hasText:"Resource prepared"}).waitFor();assert.equal(await page.locator("#kind").inputValue(),"game");
 assert.equal(await page.locator("#resource").inputValue(),"42");
 assert.equal(await page.locator("#workspace-list .ws-resource").count(),0);
 await ready("/tools/devex/?amount=100000&rate=legacy&currency=UAH");
 assert.equal(await page.locator('input[name="amount"]').inputValue(),"100,000");
 assert.equal(await page.locator('select[name="rate"]').inputValue(),"legacy");
 assert.equal(await page.locator(".calc-fx select").inputValue(),"UAH");
 assert.ok(await page.getByRole("button",{name:"Copy calculator link",exact:true}).isVisible());

 // New local visual Studio tools: all routes render and output valid constructor shapes.
 for(const [tool,expected] of [["cframe","CFrame.new"],["localization-audit","Missing translation"],["udim2","UDim2.new"],["colorsequence","ColorSequence.new"],["numbersequence","NumberSequence.new"],["tweeninfo","TweenInfo.new"],["uipreview","Instance.new"],["gradient","UIGradient"]]){
  await ready("/studio/#"+tool);
  await page.locator("#studio-tool .st-output").filter({hasText:expected}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),tool+" overflow");
 }

 {
 await ready("/studio/ui-editor/");
 const code=page.locator("#ui-editor-code"),before=await code.inputValue();
 const device=page.locator("#ui-editor-viewport");
 await page.getByRole("button",{name:"Fullscreen",exact:true}).click();
 await page.waitForFunction(()=>document.fullscreenElement?.id==="ui-editor-workbench");
 for(const [name,value] of [["Phone","390x720"],["Tablet","768x600"],["Desktop","800x450"]]){
  await device.click();await page.locator(".rp-global-select-popup").getByRole("option",{name,exact:true}).click();
  assert.equal(await device.inputValue(),value);
  assert.equal(await page.locator("#ui-editor-stage").evaluate(el=>el.style.aspectRatio),value.replace("x"," / "));
 }
 await page.getByRole("button",{name:"Responsive UI Toolkit",exact:true}).click();
 const toolkit=page.getByRole("dialog",{name:"Responsive UI Toolkit"});
 assert.equal(await toolkit.evaluate(el=>el.matches(":modal")),false);
 await toolkit.getByRole("button",{name:"Compare device previews"}).click();
 const comparison=page.getByRole("dialog",{name:"Compare device previews"});
 assert.equal(await comparison.locator("figure").count(),3);
 await comparison.getByLabel("First comparison device").click();
 await page.locator(".rp-global-select-popup").getByRole("option",{name:"Laptop · 1366 × 768",exact:true}).click();
 assert.equal(await comparison.locator("figcaption").nth(1).innerText(),"Laptop · 1366 × 768");
 const roundTrip=await page.evaluate(async()=>{
  const {makeNode}=await import("/assets/studio-editor-core.mjs?v=13");
  const {exportRbxmx,importRbxmx}=await import("/assets/studio-editor-rbxmx.mjs?v=8");
  const xml=exportRbxmx([{...makeNode(1,"Frame",null),paddingLeftScale:.125,paddingLeft:8,uiScale:1.25,
   flexEnabled:true,flexMode:"Custom",flexGrow:2,automaticSize:"XY",stroke:3,strokeEnabled:false,
   gradient:true,gradientColors:[[0,"#ffffff"],[.5,"#123456"],[1,"#000000"]],
   gradientTransparency:[[0,0],[.25,.5],[1,1]]}]);
  if(!xml.includes("0 </ColorSequence>")||!xml.includes("0 </NumberSequence>"))throw Error("Missing RBXMX sequence terminator");
  return importRbxmx(xml).nodes[0];
 });
 assert.deepEqual([roundTrip.paddingLeftScale,roundTrip.paddingLeft,roundTrip.uiScale,roundTrip.flexMode,roundTrip.flexGrow,roundTrip.automaticSize,roundTrip.strokeEnabled],[.125,8,1.25,"Custom",2,"XY",false]);

 assert.deepEqual(roundTrip.gradientColors,[[0,"#ffffff"],[.5,"#123456"],[1,"#000000"]]);
 assert.deepEqual(roundTrip.gradientTransparency,[[0,0],[.25,.5],[1,1]]);
 assert.equal(await comparison.locator(".ui-editor-device-surface .ui-editor-layer").count(),9);
 assert.equal(await code.inputValue(),before);
 for(const [width,height] of [[1366,768],[1920,1080]]){
  await page.setViewportSize({width,height});
  await page.screenshot({path:resolve(out,"responsive-comparison-"+width+"x"+height+".png")});
 }
 await comparison.getByRole("button",{name:"Close",exact:true}).click();
 await toolkit.locator("fieldset").filter({has:page.locator("legend").filter({hasText:/^Position$/})}).first().getByRole("button",{name:"To Scale",exact:true}).click();
 assert.equal(await code.inputValue(),before);
 await page.getByRole("button",{name:"Apply conversion",exact:true}).click();
 assert.notEqual(await code.inputValue(),before);
 await toolkit.getByRole("button",{name:"Close",exact:true}).click();
 await page.getByRole("button",{name:"Undo",exact:true}).click();
 assert.equal(await code.inputValue(),before);
 await page.locator('#ui-editor-tree [data-node="2"]').click();
 await page.locator("#ui-editor-inspector summary").filter({hasText:/^Gradient$/}).click();
 await page.getByLabel("Enable gradient",{exact:true}).check();
 await page.getByRole("button",{name:"Gradient editor",exact:true}).click();
 const gradient=page.getByRole("dialog",{name:"Gradient editor"});
 await gradient.getByRole("button",{name:"Stop color",exact:true}).click();
 const picker=page.locator(".ui-editor-color-picker[open]");
 await picker.locator("input[aria-label=HEX]").fill("#123456");
 await picker.getByRole("button",{name:"Apply color",exact:true}).click();
 assert.match(await code.inputValue(),/18, 52, 86/);
 await page.getByRole("dialog",{name:"Gradient editor"}).getByRole("button",{name:"Close",exact:true}).click();
 await page.getByRole("button",{name:"Object templates",exact:true}).click();
 const library=page.getByRole("dialog",{name:"Object templates"});
 const panelBounds=await library.evaluate(el=>({
  top:el.getBoundingClientRect().top,bottom:el.getBoundingClientRect().bottom,
  toolbar:document.querySelector(".ui-editor-toolbar").getBoundingClientRect().bottom,
  footer:document.querySelector(".ui-editor-footer").getBoundingClientRect().top
 }));
 assert.ok(panelBounds.top>=panelBounds.toolbar&&panelBounds.bottom<=panelBounds.footer);
 await library.getByLabel("Search templates").fill("Admin");
 assert.match(await library.locator("select").last().innerText(),/Admin panel/i);
 await library.getByRole("button",{name:"Close",exact:true}).click();
 const column=page.getByRole("separator",{name:"Property name column width",exact:true});
 const dividerBox=await column.boundingBox();
 await page.mouse.move(dividerBox.x+dividerBox.width/2,dividerBox.y+dividerBox.height/2);
 await page.mouse.down();
 await page.mouse.move(dividerBox.x+dividerBox.width/2-50,dividerBox.y+dividerBox.height/2,{steps:4});
 await page.mouse.up();
 assert.ok(Number(await column.getAttribute("aria-valuenow"))<50);
 await column.focus();await column.press("End");
 assert.equal(await page.locator("#ui-editor-inspector").evaluate(el=>el.style.getPropertyValue("--property-name-width")),"65%");
 await page.getByRole("button",{name:"Exit fullscreen",exact:true}).click();
 await device.click();await page.locator(".rp-global-select-popup").getByRole("option",{name:"Phone",exact:true}).click();
 assert.equal(await device.inputValue(),"390x720");
 await page.locator(".ui-editor-layers h2").getByRole("button",{name:"Insert object"}).click();
 await page.getByRole("dialog",{name:"Insert object",exact:true}).getByRole("button",{name:"Frame",exact:true}).click();
 const tree=page.locator("#ui-editor-tree");
 for(const id of [2,3,1]){
  const target=tree.locator('[data-node="4"]');
  await tree.locator(`[data-node="${id}"]`).dragTo(target);
  assert.ok((await code.inputValue()).includes(`element${id}.Parent = element4`));
 }
 await tree.locator('[data-node="4"]').click();
 const sizing=page.locator("#ui-editor-inspector");
 await sizing.getByLabel("Height",{exact:true}).fill("10");
 await sizing.locator("summary").filter({hasText:/^Automatic sizing$/}).click();
 await sizing.getByLabel("Automatic size",{exact:true}).selectOption("Y");
 const height=await page.locator('#ui-editor-stage [data-node="4"]').evaluate(el=>parseFloat(el.style.height));
 assert.ok(height>2,"AutomaticSize should grow beyond the 10-pixel authored height");
 const file=page.locator(".ui-editor-menus summary").filter({hasText:/^File$/});
 await file.focus();await file.press("ArrowDown");
 assert.ok(await page.locator(".ui-editor-menu button:focus").count());
 await page.keyboard.press("Escape");
 assert.equal(await file.evaluate(el=>el.parentElement.open),false);

 await page.evaluate(()=>{
  localStorage.removeItem("roprofile.ui-editor.projects.v1");
  localStorage.removeItem("roprofile.ui-editor.v1");
 });
 }
 await ready("/studio/ui-editor/");
 await page.locator(".ui-editor-titlebar").waitFor();
 for(const [width,height] of [[1920,1080],[1366,768]]){
  await page.setViewportSize({width,height});
  await page.locator(".ui-editor-toolbar").getByRole("button",{name:"Fullscreen",exact:true}).click();
  await page.getByRole("button",{name:"Exit fullscreen",exact:true}).waitFor();
  await page.mouse.move(0,0);
  await page.screenshot({path:resolve(out,"ui-editor-"+width+"x"+height+".png"),animations:"disabled"});
  assert.ok((await page.locator(".ui-editor-stage-wrap").boundingBox()).width>width/2);
  const explorerDivider=page.getByRole("separator",{name:"Resize Explorer"});
  const before=Number(await explorerDivider.getAttribute("aria-valuenow"));
  await explorerDivider.focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(Number(await explorerDivider.getAttribute("aria-valuenow")),before+16);
  const badge=page.locator(".ui-editor-zoom"),fit=await badge.innerText();
  await page.locator(".ui-editor-toolbar").getByRole("button",{name:"Zoom in",exact:true}).click();
  assert.notEqual(await badge.innerText(),fit);
  await page.locator(".ui-editor-toolbar").getByRole("button",{name:"Fit view",exact:true}).click();
  assert.equal(await badge.innerText(),fit);
  const view=page.locator(".ui-editor-menus summary").filter({hasText:/^View$/});
  await view.click();
  await page.locator(".ui-editor-menu").getByRole("button",{name:"UI Explorer",exact:true}).click();
  await explorerDivider.waitFor({state:"hidden"});
  await view.click();
  await page.getByRole("button",{name:"Reset layout",exact:true}).click();
  await explorerDivider.waitFor();
  await page.getByRole("button",{name:"Exit fullscreen",exact:true}).click();
 }
 await ready("/studio/ui-preview/");
 const previewFrame=page.locator(".st-ui-frame");
 await previewFrame.waitFor();
 assert.match(await page.locator("#studio-tool .st-output").textContent(),/screenGui.Parent = playerGui/);
 for(const width of [360,1440]){
  await page.setViewportSize({width,height:900});
  await page.getByLabel("Corner radius",{exact:true}).fill("999");
  const geometry=await previewFrame.evaluate(frame=>{
   const bounds=frame.getBoundingClientRect();
   const radius=getComputedStyle(frame).borderTopLeftRadius;
   return {width:bounds.width,height:bounds.height,radius};
  });
  assert.ok(geometry.width>geometry.height);
  assert.match(geometry.radius,/^\d+(?:\.\d+)?px$/);
  assert.ok(Math.abs(parseFloat(geometry.radius)-geometry.height/2)<1);
 }
 await page.getByLabel("Text size",{exact:true}).fill("32");
 assert.match(await page.locator("#studio-tool .st-output").textContent(),/label\.TextSize = 32/);
 await page.getByRole("link",{name:"Roblox Visual UI Editor",exact:true}).click();
 await page.locator("#ui-editor-stage .ui-editor-layer").first().waitFor();
 const styledChecks=page.locator(".ui-editor input[type=checkbox]");
 assert.ok(await styledChecks.count()>=5);
 assert.ok(await styledChecks.evaluateAll(nodes=>nodes.every(node=>{
  const style=getComputedStyle(node);
  return node.classList.contains("rp-check")&&style.width==="18px"&&style.height==="18px"&&style.borderRadius==="5px";
 })));
 assert.ok(await page.locator(".ui-editor-tree-row .rp-tool-icon").first().isVisible());
 const editorCode=page.locator("#ui-editor-code");
 await page.locator(".ui-editor-layers h2").getByRole("button",{name:"Insert object"}).click();
 await page.locator("#ui-editor-nest").check();
 await page.getByRole("dialog",{name:"Insert object",exact:true}).getByRole("button",{name:"TextButton",exact:true}).click();
 await page.getByLabel("Label text",{exact:true}).fill("Launch");
 await page.getByLabel("Text size",{exact:true}).fill("32");
 assert.match(await editorCode.inputValue(),/element4\.Parent = element1/);
 assert.match(await editorCode.inputValue(),/element4\.TextSize = 32/);
 const layerButton=page.getByRole("button",{name:"TextButton 4",exact:true});
 await layerButton.focus();
 await page.keyboard.press("Shift+ArrowRight");
 assert.equal(await page.getByLabel("X offset",{exact:true}).inputValue(),"34");
 const layer=page.locator("#ui-editor-stage [data-node='4']");
 await layer.scrollIntoViewIfNeeded();
 const box=await layer.boundingBox();
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
 await page.mouse.down();
 await page.mouse.move(box.x+box.width/2+12,box.y+box.height/2+8);
 await page.mouse.up();
 assert.ok(Number(await page.getByLabel("X offset",{exact:true}).inputValue())>34);
 const handle=page.locator('.ui-editor-gizmo[data-control-for="4"] [data-direction="se"]');
 await handle.scrollIntoViewIfNeeded();
 const handleBox=await handle.boundingBox();
 await page.mouse.move(handleBox.x+5,handleBox.y+5);
 await page.mouse.down();
 await page.mouse.move(handleBox.x+20,handleBox.y+15);
 await page.mouse.up();
 assert.ok(Number(await page.getByLabel("Width",{exact:true}).inputValue())>180);
 assert.equal(await page.locator(".ui-editor-gizmo .ui-editor-resize").count(),8);
 const previewControl=page.locator(".ui-editor-toolbar").getByRole("button",{name:"Preview mode",exact:true});
 await previewControl.click();
 assert.equal(await page.locator("#ui-editor-stage .ui-editor-gizmo").count(),0);
 assert.equal(await page.locator("#ui-editor-stage").evaluate(stage=>stage.classList.contains("has-grid")),false);
 await previewControl.click();
 assert.equal(await page.locator(".ui-editor-gizmo .ui-editor-resize").count(),8);
 await page.reload();
 assert.match(await editorCode.inputValue(),/element4\.Text = "Launch"/);
 for(const width of [360,390,768,1440]){
  await page.setViewportSize({width,height:900});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
 }
 await layerButton.click();
 await page.getByRole("button",{name:"Delete selected element",exact:true}).click();
 assert.doesNotMatch(await editorCode.inputValue(),/element4/);
 await page.getByRole("button",{name:"Fullscreen",exact:true}).click();
 await page.getByRole("button",{name:"Exit fullscreen",exact:true}).waitFor();
 await page.getByRole("button",{name:"Exit fullscreen",exact:true}).click();
 await page.getByRole("button",{name:"Fullscreen",exact:true}).waitFor();
 const gridButton=page.getByRole("button",{name:"Show grid",exact:true});
 const gridWasOn=await gridButton.getAttribute("aria-pressed")==="true";
 await gridButton.click();
 assert.equal(await gridButton.getAttribute("aria-pressed"),String(!gridWasOn));
 assert.equal(await page.locator("#ui-editor-stage").evaluate(el=>el.classList.contains("has-grid")),!gridWasOn);
 await page.getByRole("button",{name:"Grid settings",exact:true}).click();
 await page.getByLabel("Grid size (px)",{exact:true}).fill("16");
 await page.getByLabel("Grid size (px)",{exact:true}).blur();
 await page.getByRole("dialog",{name:"Grid settings"}).getByRole("button",{name:"Close",exact:true}).click();
 const snapButton=page.getByRole("button",{name:"Snap to grid",exact:true});
 if(await snapButton.getAttribute("aria-pressed")!=="true")await snapButton.click();
 const frameButton=page.getByRole("button",{name:"Frame 1",exact:true});
 await frameButton.click();
 await page.keyboard.press("ArrowRight");
 assert.equal(await page.getByLabel("X offset",{exact:true}).inputValue(),"48");
 await page.keyboard.press("Control+ArrowDown");
 assert.equal(await page.locator("#ui-editor-tree :focus").getAttribute("data-node"),"2");
 await page.keyboard.press("Home");
 assert.equal(await page.locator("#ui-editor-tree :focus").textContent(),"ScreenGui");
 await page.keyboard.press("End");
 assert.equal(await page.locator("#ui-editor-tree :focus").getAttribute("data-node"),"3");
 const toggle=page.getByRole("button",{name:"Toggle children · Frame 1",exact:true});
 await toggle.click();
 assert.equal(await page.getByRole("button",{name:"TextButton 3",exact:true}).count(),0);
 await toggle.click();
 await page.locator(".ui-editor-layers h2").getByRole("button",{name:"Insert object"}).click();
 await page.getByRole("dialog",{name:"Insert object",exact:true}).getByRole("button",{name:"ImageLabel",exact:true}).click();
 await page.locator("#ui-editor-inspector summary").filter({hasText:/^Image$/}).click();
 const imageAssetField=page.locator("#ui-editor-inspector").getByLabel("Image asset ID",{exact:true});
 await imageAssetField.fill("12345");
 await imageAssetField.blur();
 assert.match(await editorCode.inputValue(),/Image = "rbxassetid:\/\/12345"/);
 const insertMenu=page.locator(".ui-editor-menus summary").filter({hasText:/^Insert$/});
 await insertMenu.click();
 const toolbox=page.getByRole("dialog",{name:"Roblox Toolbox",exact:true});
 await insertMenu.locator("..").getByRole("button",{name:"Roblox Toolbox",exact:true}).click();
 await toolbox.locator("select[name=toolbox-source]").selectOption("Creator Store");
 await toolbox.getByRole("searchbox",{name:"Search assets"}).fill("frame");
 await toolbox.getByRole("button",{name:"Listing only · Audit",exact:true}).click();
 await toolbox.getByRole("button",{name:"Apply to selected object",exact:true}).click();
 assert.match(await editorCode.inputValue(),/Image = "rbxassetid:\/\/12345"/);
 await toolbox.getByRole("button",{name:"With texture · Audit",exact:true}).click();
 assert.equal(await toolbox.getByRole("link",{name:"Open in Creator Store"}).getAttribute("href"),"https://create.roblox.com/store/asset/456");
 await toolbox.getByRole("button",{name:"Apply to selected object",exact:true}).click();
 assert.match(await editorCode.inputValue(),/Image = "rbxassetid:\/\/789"/);
 await page.locator("#ui-editor-inspector summary").filter({hasText:/^Object$/}).click();
 await page.locator("#ui-editor-inspector select[name=parent]").selectOption("1");
 assert.match(await editorCode.inputValue(),/element4\.Parent = element1/);
 await page.reload();
 assert.equal(await page.getByRole("button",{name:"Snap to grid",exact:true}).getAttribute("aria-pressed"),"true");
 assert.equal(await page.getByLabel("Grid size (px)",{exact:true}).inputValue(),"16");
 const treeSearch=page.getByLabel("Search objects",{exact:true});
 await treeSearch.fill("TextLabel");
 assert.ok(await page.getByRole("button",{name:"TextLabel 2",exact:true}).isVisible());
 assert.ok(await page.getByRole("button",{name:"Frame 1",exact:true}).isVisible());
 assert.equal(await page.getByRole("button",{name:"TextButton 3",exact:true}).count(),0);
 await treeSearch.fill("");
 await page.getByRole("button",{name:"Frame 1",exact:true}).click();
 await page.getByRole("button",{name:"Duplicate branch",exact:true}).click();
 assert.match(await editorCode.inputValue(),/element6.Parent = element5/);
 await page.keyboard.press("F2");
 const objectName=page.locator('#ui-editor-inspector input[name="name"]');
 await objectName.fill("Copied panel");
 assert.match(await editorCode.inputValue(),/element5.Name = "Copied panel"/);
 await page.locator(".ui-editor-menus summary").filter({hasText:/^File$/}).click();
 await page.getByRole("button",{name:"New project",exact:true}).click();
 assert.equal(await page.locator("#ui-editor-tree [data-node]").count(),0);
 await page.getByLabel("Project name",{exact:true}).fill("New menu");
 await page.getByLabel("Project name",{exact:true}).blur();
 await page.locator(".ui-editor-layers h2").getByRole("button",{name:"Insert object"}).click();
 await page.getByRole("dialog",{name:"Insert object",exact:true}).getByRole("button",{name:"Frame",exact:true}).click();
 await page.locator(".ui-editor-layers h2").getByRole("button",{name:"Insert object"}).click();
 await page.getByLabel("Add inside selected container",{exact:true}).check();
 await page.keyboard.press("Escape");
 await page.locator(".ui-editor-layers h2").getByRole("button",{name:"Insert object"}).click();
 await page.getByRole("dialog",{name:"Insert object",exact:true}).getByRole("button",{name:"TextLabel",exact:true}).click();
 const textLayer=page.locator("#ui-editor-stage [data-node='2']");
 await textLayer.scrollIntoViewIfNeeded();
 const textBox=await textLayer.boundingBox();
 for(let i=0;i<2;i++)await page.mouse.click(textBox.x+textBox.width/2,textBox.y+textBox.height/2);
 const textProperty=page.getByLabel("Label text",{exact:true});
 assert.ok(await textProperty.evaluate(el=>document.activeElement===el));
 await textProperty.fill("Menu title");
 await page.getByRole("button",{name:"Responsive UI Toolkit",exact:true}).click();
 await page.getByRole("button",{name:"Convert to Scale",exact:true}).click();
 await page.getByRole("button",{name:"Apply conversion",exact:true}).click();
 await page.getByRole("dialog",{name:"Responsive UI Toolkit"}).getByRole("button",{name:"Close",exact:true}).click();
 assert.match(await editorCode.inputValue(),/UDim2.new\(0.5625, 0,/);
 await page.getByRole("button",{name:"Undo",exact:true}).click();
 assert.match(await editorCode.inputValue(),/UDim2.new\(0, 180,/);
 await page.locator(".ui-palette summary").filter({hasText:"#4569d8"}).click();
 await page.getByRole("button",{name:"#ef4444",exact:true}).click();
 assert.match(await editorCode.inputValue(),/Color3.fromRGB\(239, 68, 68\)/);
 const [projectDownload]=await Promise.all([
  page.waitForEvent("download"),page.getByRole("button",{name:"Save project file",exact:true}).click()
 ]);
 assert.ok(projectDownload.suggestedFilename().endsWith(".rpui"));
 await page.locator('.ui-projects input[type="file"]').setInputFiles({name:projectDownload.suggestedFilename(),mimeType:"application/json",buffer:await readFile(await projectDownload.path())});
 await page.locator('.ui-editor-titlebar select option').nth(2).waitFor({state:"attached"});
 await page.locator('.ui-projects input[type="file"]').setInputFiles({name:"invalid.rpui",mimeType:"application/json",buffer:Buffer.from("{}")});
 await page.getByText("Invalid or unsupported RoProfile file.",{exact:true}).waitFor();
 await page.reload();
 assert.match(await editorCode.inputValue(),/Menu title/);
 const frame=page.locator('#ui-editor-tree [data-node="1"]');
 const labelLayer=page.locator('#ui-editor-tree [data-node="2"]');
 await page.locator(".ui-editor-layers h2").getByRole("button",{name:"Insert object"}).click();
 await page.getByRole("dialog",{name:"Insert object",exact:true}).getByRole("button",{name:"Frame",exact:true}).click();
 const anotherFrame=page.locator('#ui-editor-tree [data-node="3"]');
 await labelLayer.dragTo(anotherFrame);
 assert.match(await editorCode.inputValue(),/element2.Parent = element3/);
 await anotherFrame.dragTo(frame,{targetPosition:{x:12,y:1}});
 assert.match(await editorCode.inputValue(),/element3.ZIndex = 3/);
 await anotherFrame.focus();
 await page.keyboard.press("Delete");
 assert.equal(await page.locator('#ui-editor-tree [data-node="3"]').count(),0);
 assert.equal(await page.locator('#ui-editor-tree [data-node="2"]').count(),0);
 await ready("/studio/ui-editor/");
 await page.locator(".ui-editor-layers h2").getByRole("button",{name:"Insert object"}).click();
 await page.getByRole("dialog",{name:"Insert object",exact:true}).getByRole("button",{name:"TextLabel",exact:true}).click();
 const advancedCode=page.locator("#ui-editor-code");
 await page.locator("summary").filter({hasText:/^FontFace$/}).click();
 await page.getByLabel("Font family",{exact:true}).selectOption("rbxasset://fonts/families/AmaticSC.json");
 await page.getByLabel("Font weight",{exact:true}).selectOption("Bold");
 assert.match(await advancedCode.inputValue(),/FontFace = Font.new.*AmaticSC.*Bold/);
 await page.locator("summary").filter({hasText:/^Gradient$/}).click();
 await page.getByLabel("Enable gradient").check();
 await page.getByLabel("Middle stop").check();
 await page.getByLabel("Middle position").fill("0.3");
 await page.getByLabel("Middle transparency").fill("0.6");
 await page.getByLabel("Middle transparency").blur();
 assert.match(await advancedCode.inputValue(),/NumberSequenceKeypoint.new\(0.3, 0.6\)/);
 const gradientStart=page.locator(".ui-editor-color-field").filter({has:page.locator('input[name="gradientStart"]')});
 await gradientStart.locator("summary").click();
 await gradientStart.getByRole("button",{name:"Color picker",exact:true}).click();
 const picker=page.locator(".ui-editor-color-picker");
 await picker.getByLabel("HEX").fill("#a12bcd");
 await page.keyboard.press("Escape");
 assert.doesNotMatch(await advancedCode.inputValue(),/161, 43, 205/);
 await gradientStart.locator("summary").click();
 await gradientStart.getByRole("button",{name:"Color picker",exact:true}).click();
 await picker.getByLabel("HEX").fill("#a12bcd");
 await picker.getByRole("button",{name:"Apply color",exact:true}).click();
 await picker.waitFor({state:"hidden"});
 assert.match(await advancedCode.inputValue(),/161, 43, 205/);
 const gradientId=await page.locator('#ui-editor-tree [aria-pressed="true"]').getAttribute("data-node");
 await page.reload();
 assert.match(await advancedCode.inputValue(),/161, 43, 205/);
 await page.locator(`#ui-editor-tree [data-node="${gradientId}"]`).click();
 await page.locator("summary").filter({hasText:/^Gradient$/}).click();
 await page.locator("summary").filter({hasText:/^Gradient keypoints$/}).click();
 const colors=page.locator(".ui-sequence").nth(0),alpha=page.locator(".ui-sequence").nth(1);
 await colors.getByRole("button",{name:"Add stop",exact:true}).click();
 assert.equal(await colors.locator(".ui-sequence-markers button").count(),4);
 await colors.getByLabel("Stop position").fill("0.7");
 await colors.getByLabel("Stop position").blur();
 assert.match(await advancedCode.inputValue(),/ColorSequenceKeypoint.new\(0.7,/);
 const marker=colors.locator('.ui-sequence-markers [aria-pressed="true"]');
 await marker.scrollIntoViewIfNeeded();
 const dot=await marker.boundingBox();
 await page.mouse.move(dot.x+dot.width/2,dot.y+dot.height/2);
 await page.mouse.down();
 await page.mouse.move(dot.x+dot.width/2+14,dot.y+dot.height/2,{steps:4});
 await page.mouse.up();
 assert.doesNotMatch(await advancedCode.inputValue(),/ColorSequenceKeypoint.new\(0.7,/);
 await alpha.getByRole("button",{name:"Add stop",exact:true}).click();
 await alpha.getByLabel("Stop transparency").fill("0.42");
 await alpha.getByLabel("Stop transparency").blur();
 assert.match(await advancedCode.inputValue(),/0.42\)/);
 await colors.getByRole("button",{name:"Stop color",exact:true}).click();
 await picker.getByLabel("HEX").fill("#9035ed");
 await picker.getByRole("button",{name:"Add to project palette",exact:true}).click();
 await picker.getByRole("button",{name:"Add favorite",exact:true}).click();
 await picker.getByRole("button",{name:"Apply color",exact:true}).click();
 assert.match(await advancedCode.inputValue(),/144, 53, 237/);
 const [paletteFile]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Save project file",exact:true}).click()]);
 assert.deepEqual(JSON.parse(await readFile(await paletteFile.path(),"utf8")).palette,["#9035ed"]);
 const rows=page.locator("#ui-editor-tree [data-node]");
 await rows.last().click({button:"right"});
 await page.getByRole("button",{name:"Hide in editor",exact:true}).click();
 const hiddenLayerId=await rows.last().getAttribute("data-node");
 await page.locator(`#ui-editor-stage [data-node="${hiddenLayerId}"]`).waitFor({state:"hidden"});
 assert.match(await advancedCode.inputValue(),new RegExp("element"+hiddenLayerId+"\\.Visible = true"));
 await rows.last().click({button:"right"});
 await page.getByRole("button",{name:"Show in editor",exact:true}).click();
 await page.locator(`#ui-editor-stage [data-node="${hiddenLayerId}"]`).waitFor();
 await rows.last().click();
 await page.keyboard.press("Control+c");
 const beforePaste=await rows.count();
 await page.keyboard.press("Control+v");
 assert.equal(await rows.count(),beforePaste+1);
 const count=await rows.count();
 await rows.nth(count-2).click();
 await rows.last().click({modifiers:["Control"]});
 assert.equal(await page.locator('#ui-editor-tree [aria-pressed="true"]').count(),2);
 await page.keyboard.press("Delete");
 assert.equal(await rows.count(),count-2);
 await page.getByRole("button",{name:"Object templates",exact:true}).click();
 await page.getByLabel("Search templates",{exact:true}).fill("Admin panel");
 await page.getByRole("button",{name:"Insert template",exact:true}).click();
 assert.match(await advancedCode.inputValue(),/AdminPanel/);
 await page.getByRole("button",{name:"Save branch as template",exact:true}).click();
 assert.equal(await page.locator(".ui-editor-templates select[name=template-choice] option:checked").innerText(),"AdminPanel");
 const [templateDownload]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Download template file",exact:true}).click()]);
 await page.getByRole("button",{name:"Delete local template",exact:true}).click();
 await page.locator('.ui-editor-templates input[type="file"]').setInputFiles({name:templateDownload.suggestedFilename(),mimeType:"application/json",buffer:await readFile(await templateDownload.path())});
 await page.locator(".ui-editor-templates select[name=template-choice] option:checked").filter({hasText:"AdminPanel"}).waitFor({state:"attached"});
 await page.getByRole("dialog",{name:"Object templates"}).getByRole("button",{name:"Close",exact:true}).click();
 await page.getByRole("button",{name:"Responsive UI Toolkit",exact:true}).click();
 const positionControls=page.locator(".ui-editor-scale-toolkit fieldset").filter({has:page.locator("legend").filter({hasText:/^Position$/})}).first();
 const beforeScale=await advancedCode.inputValue();
 await positionControls.getByRole("button",{name:"To Scale",exact:true}).click();
 await page.getByRole("button",{name:"Apply conversion",exact:true}).click();
 assert.notEqual(await advancedCode.inputValue(),beforeScale);
 await positionControls.getByRole("button",{name:"To Offset",exact:true}).click();
 await page.getByRole("button",{name:"Apply conversion",exact:true}).click();
 assert.equal(await advancedCode.inputValue(),beforeScale);
 await page.getByRole("button",{name:"Add aspect ratio constraint",exact:true}).click();
 assert.match(await advancedCode.inputValue(),/Instance.new\("UIAspectRatioConstraint"\)/);
 await page.getByRole("button",{name:"Responsive UI check",exact:true}).click();
 assert.equal(await page.locator(".ui-editor-diagnostics details").count(),4);
 assert.equal(await page.locator(".ui-editor-diagnostics .ui-editor-device-surface").count(),0);
 assert.ok((await page.locator(".ui-editor-diagnostics").innerText()).includes("Safe-area boundaries are estimates"));
 await page.getByRole("button",{name:"Undo",exact:true}).click();
 assert.equal(await advancedCode.inputValue(),beforeScale);
 await page.getByRole("dialog",{name:"Responsive UI Toolkit"}).getByRole("button",{name:"Close",exact:true}).click();
 const [luauFile]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Download Luau",exact:true}).click()]);
 assert.ok(luauFile.suggestedFilename().endsWith(".luau"));
 const script=await readFile(await luauFile.path());
 assert.match(script.toString(),/^-- RoProfile UI project:/);
 await page.locator('.ui-projects input[type="file"]').setInputFiles({name:luauFile.suggestedFilename(),mimeType:"text/plain",buffer:script});
 await page.locator(".ui-editor-titlebar select option").nth(3).waitFor({state:"attached"});
 assert.equal(await advancedCode.inputValue(),beforeScale);
 await ready("/studio/ui-editor/");
 const xmlResult=await page.evaluate(async()=>{
  const {exportRbxmx,importRbxmx}=await import("/assets/studio-editor-rbxmx.mjs?v=8");
  const {makeNode}=await import("/assets/studio-editor-core.mjs?v=13");
  const sample=[
   {...makeNode(1,"CanvasGroup",null),name:"Панель & <é>",groupTransparency:.4,layoutOrder:-5},
   {...makeNode(2,"TextBox",1),placeholder:"Пошук",multiLine:true,stroke:2,gradient:true,gradientTarget:"stroke",
    gradientColors:[[0,"#ffffff"],[.5,"#123456"],[1,"#000000"]],textConstraint:true,fontFamily:"rbxasset://fonts/families/AmaticSC.json"},
   {...makeNode(3,"ViewportFrame",null),widthScale:.125}
  ];
  const source=exportRbxmx(sample),result=importRbxmx(source);
  const extra=source.replace("</roblox>",'<Item class="LocalScript"><Properties><ProtectedString name="Source">error("never run")</ProtectedString></Properties></Item></roblox>');
  return {sample,result,source,omitted:importRbxmx(extra).omitted,invalid:importRbxmx("<!DOCTYPE roblox><roblox version='4'/>")};
 });
 assert.deepEqual(xmlResult.omitted,["LocalScript"]);
 assert.equal(xmlResult.invalid,null);
 assert.equal(xmlResult.result.nodes[1].placeholder,"Пошук");
 assert.deepEqual(xmlResult.result.nodes[1].gradientColors,xmlResult.sample[1].gradientColors);
 assert.equal(xmlResult.result.nodes[1].parent,1);
 const fileMenu=page.locator(".ui-editor-menus summary").filter({hasText:/^File$/});
 await fileMenu.click();
 const [modelDownload]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Download Roblox model",exact:true}).click()]);
 assert.match(await readFile(await modelDownload.path(),"utf8"),/<roblox version="4">/);
 await page.locator('.ui-projects input[type="file"]').setInputFiles({name:"Test model.rbxmx",mimeType:"application/xml",buffer:Buffer.from(xmlResult.source)});
 await page.getByText("Roblox model imported.",{exact:true}).waitFor();
 assert.match(await page.locator("#ui-editor-code").inputValue(),/ViewportFrame/);
 await page.getByRole("button",{name:"Snap to objects",exact:true}).click();
 const viewEditor=page.locator(".ui-editor-menus summary").filter({hasText:/^View$/});
 await viewEditor.click();
 await page.getByRole("button",{name:"Toggle rulers",exact:true}).click();
 assert.equal(await page.locator(".ui-editor-rulers [data-axis]").count(),2);
 const previewXml=page.locator(".ui-editor-toolbar").getByRole("button",{name:"Preview mode",exact:true});
 await previewXml.click();
 assert.equal(await page.locator(".ui-editor-rulers").count(),0);
 await previewXml.click();
 assert.equal(await page.locator(".ui-editor-rulers [data-axis]").count(),2);
 for(const [locale,caption] of [["ru","Привязка к объектам"],["uk","Прив’язка до об’єктів"]]){
  await ready("/"+locale+"/studio/ui-editor/");
  await page.getByLabel(caption,{exact:true}).waitFor();
 }

 {
 await ready("/studio/ui-editor/");
 const inspector=page.locator("#ui-editor-inspector");
 assert.equal(await inspector.locator(".ui-editor-udim2").count(),2);
 await page.getByRole("button",{name:"ScreenGui",exact:true}).click();
 const screenDialog=page.getByRole("dialog",{name:"ScreenGui"});
 await screenDialog.getByLabel("DisplayOrder").fill("17");
 await screenDialog.getByRole("button",{name:"Apply settings"}).click();
 assert.match(await page.locator("#ui-editor-code").inputValue(),/screenGui.DisplayOrder = 17/);
 await page.locator('#ui-editor-tree [data-node="1"]').click();
 await inspector.locator("summary").filter({hasText:/^List layout$/}).click();
 await inspector.getByLabel("Fill direction").selectOption("Vertical");
 await inspector.getByLabel("List gap").fill("12");
 assert.match(await page.locator("#ui-editor-code").inputValue(),/UIListLayout/);
 await page.locator('#ui-editor-tree [data-node="2"]').click();
 assert.ok(await inspector.getByLabel("X offset",{exact:true}).isDisabled());
 await inspector.locator("summary").filter({hasText:/^FontFace$/}).click();
 await page.getByRole("button",{name:"Font picker",exact:true}).click();
 const fonts=page.getByRole("dialog",{name:"Font picker"});
 await fonts.getByLabel("Search fonts").fill("Amatic");
 const font=fonts.getByRole("button",{name:"Amatic SC",exact:true});
 await font.waitFor();
 await page.waitForFunction(()=>[...document.fonts].some(face=>face.family.startsWith("RoProfilePreview")&&face.status==="loaded"));
 assert.match(await font.evaluate(node=>getComputedStyle(node).fontFamily),/RoProfilePreview/);
 await fonts.getByRole("button",{name:"Favorite fonts",exact:true}).click();
 await fonts.getByLabel("Font category").selectOption("Favorite fonts");
 await font.click();
 assert.match(await page.locator("#ui-editor-code").inputValue(),/AmaticSC/);
 const selectTool=page.getByRole("button",{name:"Select tool",exact:true});
 await selectTool.click();
 assert.equal(await selectTool.getAttribute("aria-pressed"),"true");
 }
 await ready("/studio/#colorsequence");
 await page.getByRole("button",{name:"Add keypoint",exact:true}).click();
 assert.equal(await page.locator(".st-keypoint").count(),3);
 await ready("/studio/#localization");await page.locator(".st-table").waitFor();


 // The shared round favicon is used on every representative page.
 for(const route of ["/","/catalog/","/explorer/profile/","/tools/devex/","/studio/json-formatter/","/trading/market-history/","/workspace/","/about/"]){
  await ready(route);const logo=page.locator(".site-header a.brand > img");
  assert.equal(await logo.getAttribute("src"),"/favicon.png",route);
  assert.ok(await logo.evaluate(async n=>{await n.decode();return n.naturalWidth>0&&getComputedStyle(n).borderRadius==="50%"}),route);
 }
 // The close icon is centered independently of font metrics in both themes.
 for(const theme of ["dark","light"]){
  await page.evaluate(theme=>{const p=JSON.parse(localStorage.getItem("roprofile.appearance.v1")||"{}");localStorage.setItem("roprofile.appearance.v1",JSON.stringify({...p,theme}))},theme);
  for(const width of [390,1440]){
   await page.setViewportSize({width,height:900});await ready("/");
   await page.locator(".settings-trigger").click();
   const close=page.locator("#preferences .settings-close");
   const geometry=await close.evaluate(b=>{const r=b.getBoundingClientRect(),i=b.querySelector("svg").getBoundingClientRect();return {dx:Math.abs((r.left+r.right-i.left-i.right)/2),dy:Math.abs((r.top+r.bottom-i.top-i.bottom)/2),w:r.width,h:r.height}});
   assert.ok(geometry.dx<=1&&geometry.dy<=1&&geometry.w>=40&&geometry.h>=40,theme+" "+width+" "+JSON.stringify(geometry));
   await close.click();assert.equal(await page.locator("#preferences").evaluate(d=>d.open),false);
  }
 }
 await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem("roprofile.appearance.v1")||"{}");localStorage.setItem("roprofile.appearance.v1",JSON.stringify({...p,theme:"dark"}))});
 // All settings selects use the same floating list without changing row geometry.
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});await ready("/");
  assert.equal(await page.locator(".rp-home-tool .rp-home-open").count(),6);
  assert.ok(await page.locator(".rp-home-tool .rp-home-open").evaluateAll(nodes=>nodes.every(n=>{const s=getComputedStyle(n),p=n.parentElement,c=getComputedStyle(p);return n.offsetHeight>=44&&s.justifyContent==="center"&&parseFloat(s.borderTopWidth)>=1&&Math.abs(n.offsetWidth-(p.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight)))<=2})));
  assert.match(await page.locator('.rp-home-tool[href="/studio/"] .rp-home-tag').innerText(),/16/);
  await page.locator(".settings-trigger").click();await page.locator("#rp-currency-display").waitFor();
  for(const key of ["language","motion","density","currency"]){
   const control=page.locator("#rp-"+key+"-display"),popup=page.locator("#rp-"+key+"-options");
   await control.scrollIntoViewIfNeeded();
   const before=await page.locator(".rp-setting-row").evaluateAll(rows=>rows.map(r=>[r.offsetTop,r.offsetHeight]));
   await control.click();await popup.waitFor();
   assert.ok(await popup.evaluate(el=>el.matches(":popover-open")));
   assert.deepEqual(await page.locator(".rp-setting-row").evaluateAll(rows=>rows.map(r=>[r.offsetTop,r.offsetHeight])),before);
   assert.ok(await popup.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1}));
   await page.keyboard.press("Escape");assert.equal(await control.getAttribute("aria-expanded"),"false");assert.ok(await page.locator("#preferences").evaluate(e=>e.open));
  }
  await page.locator("#rp-motion-display").focus();await page.keyboard.press("ArrowDown");await page.keyboard.press("End");await page.keyboard.press("Enter");assert.equal(await page.locator("#rp-motion").inputValue(),"off");
  await page.locator("#rp-motion-display").click();await page.locator("#rp-motion-options [data-value=system]").click();
  await page.locator("#rp-currency-display").click();await page.locator("#rp-currency-options [data-value=EUR]").click();assert.equal(await page.locator("#rp-currency").inputValue(),"EUR");
  await page.locator("#rp-currency-display").click();await page.locator("#rp-currency-options [data-value=USD]").click();
  await page.locator("#rp-density-display").click();await page.locator("#rp-density-options [data-value=comfortable]").click();
  await page.locator("[data-close-preferences]").click();
 }

 // Language picker: real flag artwork beside all three autonyms, selection persists.
 await ready("/studio/udim2-editor/");
 await page.setViewportSize({width:360,height:900});
 await page.locator(".settings-trigger").click();
 await page.locator("#rp-language-display").click();
 assert.equal(await page.locator("#rp-language-options button svg").count(),3);
 assert.deepEqual(await page.locator("#rp-language-options button").allTextContents(),["English","Українська","Русский"]);
 assert.equal(await page.locator('[data-language-option="en"]').getAttribute("aria-pressed"),"true");
 await Promise.all([page.waitForNavigation(),page.locator('[data-language-option="uk"]').click()]);
 if(international)assert.equal(new URL(page.url()).pathname,"/uk/studio/udim2-editor/");
 await page.locator(".st-about").filter({hasText:"Задайте ширину й висоту батьківського елемента"}).waitFor();
 assert.equal(await page.locator("html").getAttribute("lang"),"uk");
 assert.equal(await page.locator("#studio-library a[data-studio-tool=udim2] strong").textContent(),"Редактор UDim2");
 await page.locator(".settings-trigger").click();await page.locator("#rp-language-display").click();
 await Promise.all([page.waitForNavigation(),page.locator('[data-language-option="ru"]').click()]);
 if(international)assert.equal(new URL(page.url()).pathname,"/ru/studio/udim2-editor/");
 await page.locator(".st-about").filter({hasText:"Задайте ширину и высоту родительского элемента"}).waitFor();
 assert.equal(await page.locator("html").getAttribute("lang"),"ru");
 await page.locator(".settings-trigger").click();await page.locator("#rp-language-display").click();
 await Promise.all([page.waitForNavigation(),page.locator('[data-language-option="en"]').click()]);
 await page.locator("html[lang=en]").waitFor({state:"attached"});
 // Dedicated Studio pages and old fragment links retain the same working tools.
 for(const t of studioRoutes){
  await ready(studioPath(t.id));await page.locator("#studio-tool .st-actions").first().waitFor();
  assert.equal(await page.locator('#studio-library [aria-current="true"]').getAttribute("data-studio-tool"),t.id);
  assert.equal(await page.locator("link[rel=canonical]").getAttribute("href"),"https://roprofile.fun"+studioPath(t.id));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),t.id+" overflow");
 }
 await ready("/studio/");await page.locator("#studio-heading").filter({hasText:"Choose a developer tool"}).waitFor();
 await page.locator('#studio-library a[data-studio-tool="udim2"]').click();await page.locator("#studio-tool .st-output").filter({hasText:"UDim2.new"}).waitFor();
 assert.equal(new URL(page.url()).pathname,"/studio/udim2-editor/");
 await ready("/studio/#udim2");await page.locator("#studio-tool .st-output").filter({hasText:"UDim2.new"}).waitFor();

 // Trading Hub canonical pages, legacy fragments and new local tools.
 await ready("/trading/");assert.equal(await page.locator("[data-trade-tool]").count(),10);
 for(const [id,slug] of [["history","market-history"],["inventory","public-inventory-viewer"],["compare","limited-comparison"],["trade","trade-calculator"],["resale","resale-calculator"],["watch","watchlist"],["journal","trade-journal"],["rap-change","rap-change"],["inventory-file","inventory-file-analyzer"],["id-list","limited-id-list"]]){
  await ready("/trading/"+slug+"/");await page.locator("#trade-host > *").first().waitFor();assert.equal(await page.locator('[data-trade-tool="'+id+'"]').getAttribute("aria-current"),"true");assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),slug);
 }
 await ready("/trading/#rap-change");await page.locator("#trade-host .tr-summary").waitFor();assert.match(await page.locator("#trade-host").innerText(),/20.00%/);
 await ready("/trading/inventory-file-analyzer/");await page.getByRole("button",{name:"Example",exact:true}).click();assert.match(await page.locator("#trade-host").innerText(),/1\/2/);
 await ready("/trading/limited-id-list/");await page.locator("#trade-host textarea").first().fill("42, 42, 43");await page.getByRole("button",{name:"Normalize IDs",exact:true}).click();assert.equal(await page.locator("#trade-host textarea[readonly]").inputValue(),"42\n43");

 // About: real static story, linked sections, themes and all three languages.
 for(const [lang,heading] of [["en","About RoProfile"],["uk","Про RoProfile"],["ru","О RoProfile"]]){
  await page.evaluate(language=>{const p=JSON.parse(localStorage.getItem("roprofile.appearance.v1")||"{}");localStorage.setItem("roprofile.appearance.v1",JSON.stringify({...p,language,theme:language==="uk"?"light":"dark"}))},lang);
  for(const width of [360,1440]){
   await page.setViewportSize({width,height:900});await ready(languagePath("/about/",lang));
   await page.locator("h1").filter({hasText:heading}).waitFor();
   assert.equal(await page.locator(".rp-story-timeline li").count(),4);
   assert.equal(await page.locator(".rp-story-tool").count(),7);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),"About "+lang+" "+width);
   if(lang==="en")await page.screenshot({path:resolve(out,"about-"+width+".png"),fullPage:true,animations:"disabled"});
  }
 }
 await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem("roprofile.appearance.v1")||"{}");localStorage.setItem("roprofile.appearance.v1",JSON.stringify({...p,language:"en",theme:"dark"}))});
 await ready("/");assert.ok(await page.locator('#credits a[href="/about/"]').isVisible());
 // Actual Workspace integration: anonymous mode remains hidden; signed-in UI is
 // exercised with an isolated auth and database stub (no production requests).
 await ready("/workspace/");await page.locator('[data-ws-mode="settings"]').click();assert.ok(await page.locator("#ws-cloud-preferences").isHidden());
 const authStub=`const id="00000000-0000-4000-8000-000000000001",user={id,identities:[],user_metadata:{}};
 const callbacks=[];window.preferenceCalls=[];window.simulateLogout=()=>callbacks.forEach(f=>f("SIGNED_OUT",null));
 let saved=null,failResources=true;const ok=data=>({data,error:null});
 const c1="00000000-0000-4000-8000-000000000010",c2="00000000-0000-4000-8000-000000000011",r1="00000000-0000-4000-8000-000000000020",r2="00000000-0000-4000-8000-000000000021";
 const resources=[{id:r1,kind:"game",roblox_id:42,favorite:true,collection_id:null},{id:r2,kind:"game",roblox_id:43,favorite:false,collection_id:c1}],collections=[{id:c1,name:"Games"},{id:c2,name:"Archive"}];
 window.collectionMoves=[];window.stubResources=resources;
 function workspaceQuery(table){let mode="read",input,owner,ids=[];const run=()=>{
  if(table==="workspace_resources"){
   if(mode==="update"){if(owner!==id)return {data:null,error:{message:"owner filter required"}};const changed=resources.filter(x=>ids.includes(x.id));for(const x of changed)x.collection_id=input.collection_id;window.collectionMoves.push({owner,ids,target:input.collection_id});return ok(changed.map(x=>({id:x.id})))}
   if(failResources){failResources=false;return {data:null,error:{message:"temporary cloud error"}}}
   return ok(resources.map(x=>({...x})))
  }
  if(table==="workspace_collections")return ok(collections.map(x=>({...x})));
  if(table==="workspace_settings")return ok({inactivity_days:14});
  if(table==="workspace_tracking")return ok([{resource_id:r1,universe_id:42,enabled_at:new Date(Date.now()-86400000).toISOString()}]);
  if(table==="workspace_game_samples"){const end=Math.floor(Date.now()/1800000)*1800000;return ok([{bucket:new Date(end-3600000).toISOString(),playing:0,visits:1000,favorites:null},{bucket:new Date(end).toISOString(),playing:20,visits:1050,favorites:5}])}
  return ok([])
 };const q={select(){return q},eq(k,v){if(k==="user_id")owner=v;return q},in(k,v){if(k==="id")ids=v;return q},order(){return q},gte(){return q},limit(){return q},single(){return q},upsert(v){mode="upsert";input=v;return q},update(v){mode="update";input=v;return q},then(resolve,reject){return Promise.resolve().then(run).then(resolve,reject)}};return q}

 export const sb={auth:{getSession:async()=>ok({session:{user}}),getUser:async()=>ok({user}),onAuthStateChange:f=>{callbacks.push(f);return{data:{subscription:{unsubscribe(){}}}}},signOut:async()=>ok(null)},
 from(table){if(table!=="account_preferences")return workspaceQuery(table);
 let op="read",input;const q={select(){return q},eq(){return q},insert(v){op="insert";input=v;return q},update(v){op="update";input=v;return q},delete(){op="delete";return q},async maybeSingle(){window.preferenceCalls.push(op);if(op==="insert"||op==="update"){saved={snapshot:input.snapshot,revision:"00000000-0000-4000-8000-000000000002",updated_at:"2026-12-03T00:00:00Z"}}else if(op==="delete"){const previous=saved;saved=null;return ok(previous?{revision:previous.revision}:null)}return ok(saved)}};return q}};
 export const login=async()=>ok(null);`;
 await page.route("**/assets/workspace-auth.mjs?*",r=>r.fulfill({contentType:"text/javascript",body:authStub}));
 await ready("/workspace/");await page.locator("#account-status").filter({hasText:"Cloud unavailable. Use Sync to retry."}).waitFor();
 assert.ok(await page.locator("#roblox-logout").isEnabled());assert.ok(await page.locator("#sync").isEnabled());
 await page.locator("#sync").click();await page.locator("#workspace-status").filter({hasText:"Workspace synced."}).waitFor();
 await page.locator('[data-ws-mode="resources"]').click();await page.locator("#workspace-list .ws-resource").first().waitFor();
 await page.locator("#ws-collection-search").fill("arch");assert.equal(await page.locator("#ws-collections button").count(),1);
 await page.locator("#ws-collection-search").fill("");
 await page.locator('[data-view="unassigned"]').click();assert.equal(await page.locator("#workspace-list .ws-resource").count(),1);
 await page.locator("#ws-bulk-move").click();
 await page.locator("#ws-move-target").selectOption("00000000-0000-4000-8000-000000000011");
 await page.locator("#ws-move-submit").click();await page.locator("#workspace-status").filter({hasText:"Resources moved."}).waitFor();
 assert.deepEqual(await page.evaluate(()=>window.collectionMoves.map(m=>m.ids)),[["00000000-0000-4000-8000-000000000020"]]);
 assert.deepEqual(await page.evaluate(()=>window.stubResources.map(x=>x.collection_id)),["00000000-0000-4000-8000-000000000011","00000000-0000-4000-8000-000000000010"]);
 assert.equal(await page.locator("#workspace-list .ws-resource").count(),0);
 await page.locator("#ws-collections button").filter({hasText:"Archive"}).click();assert.equal(await page.locator("#workspace-list .ws-resource").count(),1);
 await page.locator('[data-ws-mode="analytics"]').click();
 await page.locator("#ws-history-game").selectOption("00000000-0000-4000-8000-000000000020");
 await page.locator("#ws-history-period").selectOption("24");
 await page.locator("#ws-history-status").filter({hasText:"Recorded samples loaded."}).waitFor();
 assert.equal(await page.locator("#ws-history-chart .ws-analytics-kpi").count(),5);
 assert.equal(await page.locator("#ws-history-chart progress").getAttribute("max"),"48");
 assert.equal(await page.locator("#ws-history-chart progress").getAttribute("value"),"2");
 await page.locator('[data-analytics="compare"]').click();await page.locator(".ws-compare-table").waitFor();assert.equal(await page.locator(".ws-compare-table tbody tr").count(),1);
 await page.locator('[data-analytics="activity"]').click();await page.locator(".ws-heat-grid").waitFor();assert.equal(await page.locator(".ws-heat-cell").count(),168);
 await page.locator('[data-analytics="goals"]').click();await page.locator(".ws-goals-form").waitFor();
 await page.locator(".ws-goals-form input").fill("2000");await page.locator(".ws-goals-form button").click();assert.ok(await page.locator(".ws-goal-progress progress").isVisible());
 await page.locator('[data-analytics="overview"]').click();
 for(const width of [360,390,768,1440]){
  await page.setViewportSize({width,height:900});
  for(const mode of ["overview","resources","analytics","calculators","settings"]){
   await page.locator('[data-ws-mode="'+mode+'"]').click();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),"Workspace overflow: "+width+" "+mode);
  }
 }
 await page.setViewportSize({width:360,height:900});
 await page.locator('[data-ws-mode="settings"]').click();await page.locator("#ws-cloud-preferences").waitFor();
 assert.deepEqual(await page.evaluate(()=>window.preferenceCalls),[]);
 await page.locator("#ws-cloud-preferences>summary").click();
 await page.getByRole("button",{name:"Check cloud settings",exact:true}).waitFor();
 assert.deepEqual(await page.evaluate(()=>window.preferenceCalls),[]);
 await page.getByRole("button",{name:"Check cloud settings",exact:true}).click();
 await page.getByRole("button",{name:"Save this device to cloud",exact:true}).click();
 await page.getByRole("button",{name:"Confirm",exact:true}).click();
 await page.getByText("Cloud settings saved.",{exact:true}).waitFor();
 assert.deepEqual(await page.evaluate(()=>window.preferenceCalls),["read","insert"]);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
 await page.evaluate(()=>window.simulateLogout());await page.locator("#ws-cloud-preferences").waitFor({state:"hidden"});
 await page.unroute("**/assets/workspace-auth.mjs?*");
 assert.deepEqual(errors,[]);console.log("Browser smoke: 12 responsive layouts, 51 catalog entries, six calculators, FX failure/retry, invalid input; all API responses mocked.");
 await context.close();
}finally{await browser?.close();await new Promise(r=>server.close(r))}
