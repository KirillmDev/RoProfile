import test from "node:test";
import assert from "node:assert/strict";
import worker from "../index.mjs";
const origin="https://status.roprofile.fun";
const get=(path,method="GET",env={})=>worker.fetch(new Request(origin+path,{method}),env);
test("indexable HTML has canonical metadata, social card and visible static description",async()=>{
 const r=await get("/");
 assert.equal(r.status,200);
 const html=await r.text();
 assert.match(html,/<link rel="canonical" href="https:\/\/status\.roprofile\.fun\/"[ ]*>/);
 assert.match(html,/<meta name="robots" content="index,follow,max-image-preview:large"/);
 assert.match(html,/<meta property="og:image"/);
 assert.match(html,/<link rel="icon"/);
 assert.match(html,/<h1[^>]*>RoProfile Status<\/h1>/);
 assert.match(html,/Public service monitoring for the independent RoProfile developer platform/);
 const schema=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
 assert.ok(schema["@graph"].some(x=>x["@type"]==="WebSite"));
 assert.equal(await (await get("/","HEAD")).text(),"");
});
test("robots and sitemap expose only the canonical public page",async()=>{
 const robots=await get("/robots.txt"),sitemap=await get("/sitemap.xml");
 assert.equal(robots.status,200);assert.match(await robots.text(),/Sitemap: https:\/\/status\.roprofile\.fun\/sitemap\.xml/);
 assert.equal(sitemap.status,200);assert.match(sitemap.headers.get("content-type"),/xml/);
 assert.match(await sitemap.text(),/<loc>https:\/\/status\.roprofile\.fun\/<\/loc>/);
 assert.equal((await get("/missing")).status,404);
});
test("JSON endpoint can be fetched for rendering but should not be indexed",async()=>{
 const r=await get("/api/status","GET",{ROPROFILE_STATUS:{get:async()=>null}});
 assert.equal(r.status,200);assert.equal(r.headers.get("x-robots-tag"),"noindex");
 const data=await r.json();assert.equal(data.checkedAt,null);
});