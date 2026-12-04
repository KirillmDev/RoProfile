import {CURRENCIES,normalizeRates} from "../../docs/assets/currency.mjs";
import {cache} from "./roblox.js";
import {UpstreamError} from "./cache.js";
export const ratesURL="https://api.frankfurter.dev/v2/rates?base=USD&quotes="+CURRENCIES.filter(c=>c!=="USD").join(",");
export async function exchangeRates(env,store=cache){
 const entry=await store.read("exchange-rates:usd:v1",async()=>{const rows=await store.request(ratesURL,{redirect:"manual",headers:{Accept:"application/json"}});try{return normalizeRates(rows)}catch{throw new UpstreamError(503,0,true)}},{ttl:86400,stale:604800,kv:env.ROPROFILE_CACHE});
 return {base:"USD",source:"Frankfurter",rates:entry.value,cache:{stale:entry.stale,updatedAt:new Date(entry.storedAt).toISOString()}};
}

export async function exchangeHistory(env,quote,days,store=cache,now=Date.now()){
 const to=new Date(now).toISOString().slice(0,10);
 const from=new Date(Date.parse(to)-(days-1)*86400000).toISOString().slice(0,10);
 if(quote==="USD")return {quote,points:[{date:from,rate:1},{date:to,rate:1}],stale:false};
 const url=new URL("https://api.frankfurter.dev/v2/rates");
 url.search=new URLSearchParams({base:"USD",quotes:quote,from,to});
 const entry=await store.read("fx-history:"+quote+":"+days,async()=>{
  const rows=await store.request(url.href,{redirect:"manual",headers:{Accept:"application/json"}});
  if(!Array.isArray(rows))throw new UpstreamError(503,0,true);
  const points=new Map();
  for(const row of rows){
   if(row?.base!=="USD"||row.quote!==quote||!Number.isFinite(row.rate)||row.rate<=0||row.rate>1e9||!/^\d{4}-\d{2}-\d{2}$/.test(row.date)||row.date<from||row.date>to)continue;
   const date=new Date(row.date);
   if(Number.isFinite(+date)&&date.toISOString().slice(0,10)===row.date)points.set(row.date,{date:row.date,rate:row.rate});
  }
  return [...points.values()].sort((a,b)=>a.date.localeCompare(b.date));
 },{ttl:21600,stale:604800,kv:env.ROPROFILE_CACHE});
 return {quote,points:entry.value,stale:entry.stale};
}
