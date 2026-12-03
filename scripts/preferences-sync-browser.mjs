import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright";
const assets=new URL("../docs/assets/",import.meta.url);
const fixture=`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/assets/preferences-sync-panel.css"><style>body{font:16px system-ui;margin:16px}button{font:inherit;padding:8px}*{box-sizing:border-box}</style></head><body><main id="preview"></main><script type="module">
import {mountPreferencesSync} from "/assets/preferences-sync-panel.mjs";
import {makePreferenceSnapshot} from "/assets/preferences-sync-core.mjs";
import {preferenceController,restoreDevice,readDevice} from "/assets/preferences-sync-service.mjs";
const a=makePreferenceSnapshot({theme:"dark"},"USD",["/tools/devex/"]),b=makePreferenceSnapshot({theme:"light",language:"uk"},"UAH",["/studio/#json"]);
restoreDevice(localStorage,a);
let remote={snapshot:b,revision:"00000000-0000-4000-8000-000000000001",updatedAt:"2026-12-03T00:00:00Z"};
const calls=[];window.calls=calls;window.readDevice=()=>readDevice(localStorage);
const svc={read:async()=>{calls.push("read");return remote},save:async(snapshot,rev)=>{calls.push("save");if(rev!==remote?.revision)throw Error("conflict");return remote={snapshot,revision:"00000000-0000-4000-8000-000000000002",updatedAt:"2026-12-03T00:00:00Z"}},remove:async rev=>{calls.push("remove");if(rev!==remote?.revision)throw Error("conflict");remote=null;return true}};
window.unmount=mountPreferencesSync(document.getElementById("preview"),preferenceController(svc,localStorage),{language:new URLSearchParams(location.search).get("lang"),reload:()=>calls.push("reload")});
</script></body></html>`;
const files=new Set(["preferences-sync-panel.css","preferences-sync-panel.mjs","preferences-sync-core.mjs","preferences-sync-service.mjs","tool-index.mjs","currency.mjs","studio-routes.mjs"]);
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,"http://localhost").pathname;if(path==="/"){res.writeHead(200,{"content-type":"text/html; charset=utf-8"});res.end(fixture);return}const name=path.slice("/assets/".length);if(!path.startsWith("/assets/")||!files.has(name)){res.writeHead(404);res.end();return}res.writeHead(200,{"content-type":name.endsWith(".css")?"text/css":"text/javascript"});res.end(await readFile(new URL(name,assets)))}catch{res.writeHead(500);res.end()}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));let browser;
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
 for(const [lang,labels] of [["en",["Cloud preferences","Check cloud settings","Restore cloud settings","Confirm","Cancel","Reload to apply"]],["uk",["Хмарні налаштування","Перевірити хмарні налаштування","Відновити з хмари","Підтвердити","Скасувати","Перезавантажити для застосування"]],["ru",["Облачные настройки","Проверить облачные настройки","Восстановить из облака","Подтвердить","Отмена","Перезагрузить для применения"]]]){
  const [title,check,restore,confirm,cancel,reload]=labels;
  for(const width of [360,768,1440]){
   await page.setViewportSize({width,height:900});await page.goto("http://127.0.0.1:"+server.address().port+"/?lang="+lang);
   await page.getByRole("heading",{name:title,exact:true}).waitFor();assert.deepEqual(await page.evaluate(()=>window.calls),[]);
   await page.getByRole("button",{name:check,exact:true}).click();await page.getByRole("button",{name:restore,exact:true}).waitFor();
   assert.equal(await page.locator(".rp-pref-sync-grid section").count(),2);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   await page.getByRole("button",{name:restore,exact:true}).click();
   await page.getByRole("button",{name:cancel,exact:true}).click();assert.deepEqual(await page.evaluate(()=>window.calls),["read"]);
   assert.equal(await page.evaluate(()=>window.readDevice().currency),"USD");
   await page.getByRole("button",{name:restore,exact:true}).click();await page.getByRole("button",{name:confirm,exact:true}).click();
   await page.getByRole("button",{name:reload,exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.readDevice().currency),"UAH");
   await page.getByRole("button",{name:reload,exact:true}).click();assert.deepEqual(await page.evaluate(()=>window.calls),["read","read","reload"]);
  }
 }
 assert.deepEqual(errors,[]);console.log("PASS: three languages, three viewport widths, manual check, confirmation, cancellation, restore and reload");
}finally{await browser?.close();await new Promise(r=>server.close(r))}
