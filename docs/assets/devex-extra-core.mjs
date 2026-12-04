// Pure local DevEx calculations. Rates are in hundredths of a USD cent per Robux.
import {RATES,MAX} from "./calculators.mjs?v=1.8.0";
const keys=["standard","legacy","qualified"];
function robux(value){
 const s=String(value??"").trim();
 if(!/^\d{1,12}$/.test(s)||BigInt(s)>BigInt(MAX))throw Error("invalid");
 return BigInt(s);
}
export function mixedDevex(values){
 let total=0n,units=0n;
 for(const key of keys){const n=robux(values[key]);total+=n;units+=n*BigInt(RATES[key]);}
 if(total>BigInt(MAX))throw Error("invalid");
 return {robux:total,cents:(units+50n)/100n,meetsMinimum:total>=30000n};
}
export function reverseDevex(value){
 const s=String(value??"").trim();
 if(!/^\d{1,9}(?:[.,]\d{1,2})?$/.test(s))throw Error("invalid");
 const [whole,fraction=""]=s.replace(",",".").split(".");
 const cents=BigInt(whole)*100n+BigInt(fraction.padEnd(2,"0"));
 return Object.fromEntries(keys.map(key=>{const rate=BigInt(RATES[key]);return [key,(cents*100n+rate-1n)/rate]}));
}
export function formatUSD(cents){return "$"+(cents/100n).toLocaleString("en-US")+"."+String(cents%100n).padStart(2,"0")}
