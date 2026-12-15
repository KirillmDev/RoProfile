import {studioRoutes,studioPath} from "../docs/assets/studio-routes.mjs";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,stat} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";
const root=fileURLToPath(new URL("../docs/",import.meta.url));
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".webmanifest":"application/manifest+json"};
const server=createServer(async(req,res)=>{try{let path=resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(path!==resolve(root)&&!path.startsWith(resolve(root)+sep))throw Error("path");if((await stat(path)).isDirectory())path=resolve(path,"index.html");res.writeHead(200,{"Content-Type":types[extname(path)]||"application/octet-stream"});res.end(await readFile(path))}catch{res.writeHead(404);res.end("Not found")}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const base="http://127.0.0.1:"+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({serviceWorkers:"allow",viewport:{width:390,height:844}});
 await context.route("**/*",route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
 const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(base+"/tools/",{waitUntil:"domcontentloaded"});
 assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller),null);
 await page.getByRole("button",{name:"Enable offline tools",exact:true}).click();
 await page.locator("[data-offline-status]").filter({hasText:"Offline tools ready."}).waitFor({timeout:60000});
 assert.ok(await page.evaluate(()=>!!navigator.serviceWorker.controller));
 const international=(await readFile(resolve(root,"sitemap.xml"),"utf8")).includes("<loc>https://roprofile.fun/uk/</loc>");
 const worker=await readFile(resolve(root,"service-worker.js"),"utf8");
 const cacheName=worker.match(/const CACHE="([^"]+)"/)?.[1];
 assert.ok(cacheName);
 const entries=await page.evaluate(async(name)=>{const cache=await caches.open(name);return(await cache.keys()).map(r=>new URL(r.url).pathname+new URL(r.url).search)},cacheName);
 assert.ok(entries.includes("/tools/devex/"));assert.ok(entries.includes("/studio/"));assert.ok(entries.every(value=>{const x=value.replace(/^\/(uk|ru)(?=\/)/,"");return x.startsWith("/assets/")||x.startsWith("/tools/")||studioRoutes.some(t=>studioPath(t.id)===x)||["/studio/","/studio/ui-editor/","/favicon.png","/manifest.webmanifest"].includes(x)}));
 assert.ok(!entries.some(x=>/workspace|oauth|\/api\/|supabase/i.test(x)));
 for(const t of studioRoutes)assert.ok(entries.includes(studioPath(t.id)),t.slug);
 if(international)for(const lang of ["uk","ru"]){assert.ok(entries.includes("/"+lang+"/tools/devex/"));for(const t of studioRoutes)assert.ok(entries.includes("/"+lang+studioPath(t.id)))}
 await context.setOffline(true);
 for(const key of ["devex","tax","reversetax","revenue","split","ugcprofit"]){
  await page.goto(base+"/tools/"+key+"/",{waitUntil:"domcontentloaded"});
  await page.locator("#calc-results .calc-result").first().waitFor();
  assert.ok(await page.locator("#calc-copy").isEnabled(),key);
 }
 await page.goto(base+"/tools/devex/",{waitUntil:"domcontentloaded"});
 await page.locator('#devex-mixed [data-value="usd"]').filter({hasText:"$114.00"}).waitFor();
 await page.locator('#devex-mixed input[name="legacy"]').fill("100000");
 assert.equal(await page.locator('#devex-mixed [data-value="usd"]').innerText(),"$464.00");
 await page.locator('#devex-reverse input[name="usd"]').fill("100");
 assert.equal(await page.locator('#devex-reverse [data-value="standard"]').innerText(),"26,316 R$");
 await page.locator("#calc-inputs input").first().fill("60000");
 assert.match(await page.locator("#calc-results").innerText(),/\$228\.00/);
 await page.locator(".calc-fx select").selectOption("UAH");
 await page.locator(".calc-fx-retry").waitFor({state:"visible"});
 assert.match(await page.locator("#calc-results").innerText(),/\$228\.00/);
 await page.goto(base+"/studio/#json",{waitUntil:"domcontentloaded"});
 await page.getByRole("button",{name:"Example",exact:true}).click();
 await page.getByRole("button",{name:"Format JSON",exact:true}).click();
 assert.match(await page.locator("#studio-tool textarea[readonly]").inputValue(),/Example/);
 for(const [id,expected] of [["cframe","CFrame.new"],["localization-audit","Missing translation"],["udim2","UDim2.new"],["colorsequence","ColorSequence.new"],["numbersequence","NumberSequence.new"],["tweeninfo","TweenInfo.new"],["uipreview","Instance.new"],["gradient","UIGradient"]]){await page.goto(base+"/studio/#"+id,{waitUntil:"domcontentloaded"});await page.locator("#studio-tool .st-output").filter({hasText:expected}).waitFor()}
 for(const t of studioRoutes){await page.goto(base+studioPath(t.id),{waitUntil:"domcontentloaded"});await page.locator("#studio-tool .st-actions").first().waitFor();assert.equal(await page.locator('#studio-library [aria-current="true"]').getAttribute("data-studio-tool"),t.id)}
 if(international)for(const lang of ["uk","ru"]){await page.goto(base+"/"+lang+"/tools/devex/",{waitUntil:"domcontentloaded"});await page.locator("#calc-results .calc-result").first().waitFor();assert.equal(await page.locator("html").getAttribute("lang"),lang);await page.goto(base+"/"+lang+"/studio/udim2-editor/",{waitUntil:"domcontentloaded"});await page.locator("#studio-tool .st-output").filter({hasText:"UDim2.new"}).waitFor();}
 await page.goto(base+"/studio/ui-editor/",{waitUntil:"domcontentloaded"});
 await page.locator("#ui-editor-stage .ui-editor-layer").first().waitFor();
 assert.match(await page.locator("#ui-editor-code").inputValue(),/screenGui.Parent = playerGui/);
 await page.setViewportSize({width:1366,height:768});
 await page.evaluate(()=>{
  localStorage.setItem("roprofile.editor.release.seen","post-release-refinement");
  localStorage.setItem("roprofile.editor.mobile.dismissed","1");
 });
 await page.goto(base+"/studio/ui-editor/?workspace=1",{waitUntil:"domcontentloaded"});
 const view=page.locator(".ui-editor-menus summary").filter({hasText:/^View$/});
 await view.click();
 await view.locator("..").getByRole("button",{name:"Visual Logic Editor",exact:true}).click();
 await page.getByRole("dialog",{name:"Visual Logic Editor"}).waitFor();
 await page.keyboard.press("Escape");
 const packaged=await page.evaluate(async()=>{
  const asset=await fetch("/assets/editor-library/kenney_ui-pack/Vector/Blue/arrow_basic_e.svg");
  return asset.ok&&(await asset.text()).includes("<svg");
 });
 assert.ok(packaged,"Packaged SVG must be available offline");
 await page.goto(base+"/tools/",{waitUntil:"domcontentloaded"});
 await page.locator("[data-offline-status]").filter({hasText:"Offline tools ready."}).waitFor();
 assert.deepEqual(errors,[]);
 console.log("Offline pack installed in Chromium: six calculators and Studio work without network. FX remains unavailable, and no private or API responses are stored.");
 await context.close();
}finally{await browser?.close();await new Promise(r=>server.close(r))}
