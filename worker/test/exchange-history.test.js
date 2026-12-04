import test from "node:test";
import assert from "node:assert/strict";
import {exchangeHistory} from "../src/exchange-rates.js";

test("FX history requests only the bounded pair and returns sorted observations",async()=>{
 const rows=[
  {date:"2026-12-03",base:"USD",quote:"UAH",rate:45},
  {date:"2026-12-01",base:"USD",quote:"UAH",rate:44},
  {date:"2026-12-01",base:"EUR",quote:"UAH",rate:100},
  {date:"2026-11-01",base:"USD",quote:"UAH",rate:43},
  {date:"2026-11-31",base:"USD",quote:"UAH",rate:43},
 ];
 const store={
  async request(url){
   assert.equal(url,"https://api.frankfurter.dev/v2/rates?base=USD&quotes=UAH&from=2026-11-05&to=2026-12-04");
   return rows;
  },
  async read(key,fetcher,settings){
   assert.equal(key,"fx-history:UAH:30");
   assert.equal(settings.ttl,21600);
   return {value:await fetcher(),stale:true};
  },
 };
 const now=Date.parse("2026-12-04");
 assert.deepEqual(await exchangeHistory({},"UAH",30,store,now),{
  quote:"UAH",points:[{date:"2026-12-01",rate:44},{date:"2026-12-03",rate:45}],stale:true,
 });
 const usd=await exchangeHistory({},"USD",30,store,now);
 assert.deepEqual(usd.points,[{date:"2026-11-05",rate:1},{date:"2026-12-04",rate:1}]);
});
