import {CURRENCIES,normalizeRates} from "../../docs/assets/currency.mjs";
import {cache} from "./roblox.js";
import {UpstreamError} from "./cache.js";
export const ratesURL="https://api.frankfurter.dev/v2/rates?base=USD&quotes="+CURRENCIES.filter(c=>c!=="USD").join(",");
export async function exchangeRates(env,store=cache){
 const entry=await store.read("exchange-rates:usd:v1",async()=>{const rows=await store.request(ratesURL,{redirect:"manual",headers:{Accept:"application/json"}});try{return normalizeRates(rows)}catch{throw new UpstreamError(503,0,true)}},{ttl:86400,stale:604800,kv:env.ROPROFILE_CACHE});
 return {base:"USD",source:"Frankfurter",rates:entry.value,cache:{stale:entry.stale,updatedAt:new Date(entry.storedAt).toISOString()}};
}
