import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {endpoints,endpointURL,categories} from "../../docs/assets/playground-catalog.mjs";
import {parseInput} from "../../docs/assets/playground-input.mjs";
import {CURRENCIES,normalizeRates,equivalent,resultUSD,getRates} from "../../docs/assets/currency.mjs";
import {exchangeRates,ratesURL} from "../src/exchange-rates.js";
import {replaceReleaseBlock} from "../../scripts/render-changelog.mjs";
import {tr} from "../../docs/assets/locales.mjs";
test("expanded playground remains a fixed read-only endpoint allowlist",()=>{
 assert.equal(Object.keys(endpoints).length,11);
 for(const [key,path] of [["friends","friends"],["followers","followers"],["following","followings"]]){
  assert.equal(endpointURL(key,"1"),"https://friends.roblox.com/v1/users/1/"+path+"/count");
  assert.deepEqual(parseInput(key,"https://www.roblox.com/users/1/profile"),{id:"1",convert:false});
  assert.equal(categories[key],"Users");
 }
 for(const id of ["0","1&url=evil","9007199254740992"])assert.throws(()=>endpointURL("friends",id));
 assert.throws(()=>endpointURL("https://example.com","1"));
 assert.throws(()=>parseInput("user","https://example.com/users/1"));
});
test("rates reject malformed, non-USD and unsupported quotes; no fabricated fallback",()=>{
 const rows=[{base:"USD",quote:"EUR",rate:.9,date:"2024-01-01"},{base:"USD",quote:"UAH",rate:40,date:"2024-01-02"},{base:"EUR",quote:"PLN",rate:4,date:"2024-01-01"},{base:"USD",quote:"PLN",rate:-1,date:"2024-01-01"},{base:"USD",quote:"XYZ",rate:2,date:"2024-01-01"}];
 const rates=normalizeRates(rows);
 assert.deepEqual(Object.keys(rates),["EUR","UAH"]);
 assert.equal(CURRENCIES.length,20);
 assert.equal(equivalent(3800,"EUR",rates,"en-US"),"€3,420.00");
 assert.equal(equivalent(3800,"PLN",rates,"en-US"),null);
 assert.equal(resultUSD("$3,800.00"),3800);
 assert.equal(resultUSD("1,000 R$"),3.8);
 assert.equal(resultUSD("100"),null);
 assert.throws(()=>normalizeRates([]));
});
test("exchange rate provider uses one fixed URL and shared daily cache",async()=>{
 let options,key,requests=0;
 const data=await exchangeRates({ROPROFILE_CACHE:"kv"},{request:async(url,opts)=>{requests++;assert.equal(url,ratesURL);assert.equal(new URL(url).hostname,"api.frankfurter.dev");assert.equal(opts.redirect,"manual");return [{base:"USD",quote:"UAH",rate:40,date:"2024-01-01"}]},read:async(k,loader,o)=>{key=k;options=o;return {value:await loader(),storedAt:0,stale:false}}});
 assert.equal(requests,1);assert.equal(key,"exchange-rates:usd:v1");assert.equal(options.ttl,86400);assert.equal(options.kv,"kv");
 assert.equal(data.source,"Frankfurter");assert.equal(data.rates.UAH.rate,40);
});
test("browser rate loader coalesces concurrent callers",async()=>{
 let calls=0;
 const fetcher=async()=>{calls++;return Response.json({base:"USD",source:"Frankfurter",rates:{EUR:{rate:.9,date:"2024-01-01"}}})};
 const [a,b]=await Promise.all([getRates(fetcher),getRates(fetcher)]);
 assert.equal(calls,1);assert.deepEqual(a,b);
});
test("public release history matches original changelog",()=>{
 const md=readFileSync(new URL("../../CHANGELOG.md",import.meta.url),"utf8"),html=readFileSync(new URL("../../docs/changelog/index.html",import.meta.url),"utf8");
 assert.equal(replaceReleaseBlock(html,md),html);
 assert.match(html,/API Playground 2.0/);
});
test("new interface labels have Ukrainian and Russian translations",()=>{
 for(const lang of ["uk","ru"])for(const key of ["Display currency","Saved requests","Endpoint category","What's New","Reference rate date"])assert.notEqual(tr(lang,key),key);
});
