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
  for(const [asset,version] of [["app.js","2.3.4"],["preferences.js","2.4.1"],["interface.css","2.3.4"],["i18n.js","2.4.8"]])assert.ok(html.includes("/assets/"+asset+"?v="+version),path+" "+asset);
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

test("all 36 catalog entries resolve to existing local pages, tab keys and icons",()=>{
 const catalog=read("catalog/index.html"),cards=[...catalog.matchAll(/<a class="catalog-card" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
 assert.equal(cards.length,36);assert.equal(new Set(cards.map(m=>m[1])).size,36);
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
