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
