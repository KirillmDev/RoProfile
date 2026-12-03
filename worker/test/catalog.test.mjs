import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {tr} from "../../docs/assets/locales.mjs";
import {marketGaps} from "../../docs/assets/workspace-charts.mjs";
const docs=new URL("../../docs/",import.meta.url);
const html=readFileSync(new URL("catalog/index.html",docs),"utf8");
test("catalog cards use existing pages, icons and unique routes",()=>{
 const cards=[...html.matchAll(/<a class="catalog-card" href="([^"]+)"[^>]*>(.*?)<\/a>/gs)];
 assert.equal(cards.length,38);
 assert.equal(new Set(cards.map(m=>m[1])).size,cards.length);
 for(const [,href,card] of cards){
  const u=new URL(href,"https://roprofile.fun");
  assert.equal(u.origin,"https://roprofile.fun");
  const p=new URL(u.pathname.slice(1)+"index.html",docs);
  assert.ok(existsSync(p),href);
  const icon=card.match(/src="([^"]+)"/)?.[1];
  assert.ok(icon&&existsSync(new URL(icon.slice(1),docs)),href+" icon");
  for(const tag of ["h2","p"]){
   const key=card.match(new RegExp("<"+tag+">([^<]+)</"+tag+">"))?.[1];
   assert.ok(key,href);
   for(const lang of ["uk","ru"])assert.ok(tr(lang,key).length>0);
  }
 }
});
test("market gap connectors never insert new price observations",()=>{
 const points=[{t:0,v:9},{t:86400000,v:12},{t:4*86400000,v:15}];
 assert.deepEqual(marketGaps(points,86400000),[[points[1],points[2]]]);
 assert.equal(points.length,3);
 assert.deepEqual(marketGaps([],86400000),[]);
});
