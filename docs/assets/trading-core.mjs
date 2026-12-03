import {classify} from "./search-core.mjs";
export function amount(v){const s=String(v??"").trim();if(!/^\d{1,12}$/.test(s)||!Number.isSafeInteger(Number(s)))throw Error("Enter a whole Robux amount from 0 to 999,999,999,999.");return Number(s)}
export function assetId(v){const r=classify(v,"limited");if(r.error||!r.id)throw Error("Enter a Limited asset ID or official Roblox catalog link.");return String(Number(r.id))}
export function net(gross,fee=30){const n=amount(gross),f=Number(fee);if(!Number.isInteger(f)||f<0||f>100)throw Error("Fee must be a whole percent from 0 to 100.");return Math.floor(n*(100-f)/100)}
export function rapAmount(v){const s=String(v??"").trim();if(!/^\d{1,12}(?:\.\d{1,6})?$/.test(s)||!Number.isFinite(Number(s)))throw Error("Enter a valid nonnegative RAP.");return Number(s)}
export function tradeTotals(give,receive,offer=0,request=0){const sum=rows=>rows.reduce((s,r)=>s+rapAmount(r.rap),0),a=sum(give)+amount(offer),b=sum(receive)+net(request);return {give:a,receive:b,difference:b-a,percent:a?((b-a)/a)*100:null}}
export function limitedRecord(d,id){if(d?.kind!=="limited"||String(d.id)!==String(id)||typeof d.name!=="string")throw Error("Invalid Limited response.");const n=v=>Number.isSafeInteger(v)&&v>=0?v:null,f=d.fields||{};return {id:String(id),name:d.name.slice(0,200),image:typeof d.image==="string"?d.image:null,creator:typeof f.Creator==="string"?f.Creator:null,originalPrice:n(f["Original price"]),history:d.history??null,rap:typeof f["Recent average price (RAP)"]==="number"&&Number.isFinite(f["Recent average price (RAP)"])&&f["Recent average price (RAP)"]>=0&&f["Recent average price (RAP)"]<=Number.MAX_SAFE_INTEGER?f["Recent average price (RAP)"]:null,lowest:n(f["Lowest resale price"]),sales:n(f.Sales),recentSales:n(f["Sales (last 30 days)"]),quantity:n(f["Total quantity"])??n(f["Total copies"]),source:typeof f["Resale data source"]==="string"?f["Resale data source"]:null,marketUpdatedAt:typeof d.cache?.marketUpdatedAt==="string"&&Number.isFinite(Date.parse(d.cache.marketUpdatedAt))?d.cache.marketUpdatedAt:null,copies:n(f["Available copies"]),updatedAt:typeof d.cache?.updatedAt==="string"&&Number.isFinite(Date.parse(d.cache.updatedAt))?d.cache.updatedAt:null,partial:!!d.cache?.partial,stale:!!d.cache?.stale}}

export function inventorySummary(items){const map=new Map();let total=0,known=0;for(const r of items){if(!r||!/^\d+$/.test(String(r.id))||!Number.isSafeInteger(Number(r.id))||Number(r.id)<=0)continue;const id=String(Number(r.id)),rap=typeof r.rap==="number"&&Number.isFinite(r.rap)&&r.rap>=0?r.rap:null,entry=map.get(id)||{id,name:String(r.name||id),copies:0,known:0,rapSum:0};entry.copies++;if(rap!==null){entry.known++;entry.rapSum+=rap;known++;total+=rap}map.set(id,entry)}return {copies:[...map.values()].reduce((s,r)=>s+r.copies,0),unique:map.size,known,total,rows:[...map.values()].sort((a,b)=>b.rapSum-a.rapSum)}}
export function historyPoints(history,metric,days,now=Date.now()){const source=history?.[metric];if(!Array.isArray(source))return [];const map=new Map();for(const p of source){const instant=Date.parse(p?.date),v=p?.value,t=Math.floor(instant/86400000)*86400000,end=Math.floor(now/86400000)*86400000;if(Number.isFinite(t)&&instant<=now&&t<=end&&t>=end-(days-1)*86400000&&typeof v==="number"&&Number.isFinite(v)&&v>=0){const prev=map.get(t);if(!prev||instant>=prev.instant)map.set(t,{t,v,instant})}}return [...map.values()].sort((a,b)=>a.t-b.t).map(({t,v})=>({t,v}))}

export function rapChange(before,after){const a=rapAmount(before),b=rapAmount(after);return {before:a,after:b,difference:b-a,percent:a?100*(b-a)/a:null}}
export function analyzeInventoryFile(text){
 if(typeof text!=="string"||text.length>1000000)throw Error("Inventory JSON must be under 1 MB.");
 let data;try{data=JSON.parse(text)}catch{throw Error("Invalid inventory JSON.")}
 if(!data||!Array.isArray(data.items)||data.items.length>500)throw Error("Use a RoProfile inventory export with at most 500 items.");
 if(data.items.some(r=>!r||typeof r!=="object"||Array.isArray(r)||!/^\d+$/.test(String(r.id))||!Number.isSafeInteger(Number(r.id))||Number(r.id)<=0||r.rap!=null&&(typeof r.rap!=="number"||!Number.isFinite(r.rap)||r.rap<0||r.rap>Number.MAX_SAFE_INTEGER)))throw Error("Invalid inventory item record.");
 return {partial:data.partial===true, ...inventorySummary(data.items)};
}
export function normalizeLimitedIds(text){
 if(typeof text!=="string"||text.length>50000)throw Error("Input must be under 50,000 characters.");
 const tokens=text.trim().split(/[\s,;]+/).filter(Boolean);if(tokens.length>500)throw Error("Enter at most 500 identifiers.");
 const ids=new Set(),invalid=[];for(const token of tokens){try{ids.add(assetId(token))}catch{invalid.push(token)}}
 return {ids:[...ids],invalid,duplicates:tokens.length-ids.size-invalid.length};
}
