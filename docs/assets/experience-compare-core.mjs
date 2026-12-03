import {classify} from "./search-core.mjs";
export function comparisonInput(raw,type){
 const q=String(raw??"").trim();if(!q)return null;
 if(type==="universe"){if(!/^\d+$/.test(q)||!Number.isSafeInteger(Number(q))||Number(q)<=0)throw Error("Invalid Universe ID");return {type,id:String(Number(q))}}
 if(type!=="place")throw Error("Invalid identifier type.");
 const p=classify(q,"game");if(p.error||p.kind!=="game"||!p.id)throw Error("Enter a valid Roblox game link or Place ID.");return {type,id:String(Number(p.id))}
}
export function validateExperience(d,input){
 if(d?.kind!=="game"||!Number.isSafeInteger(d.id)||d.id<=0||typeof d.name!=="string"||!d.fields||Number(d.fields["Universe ID"])!==d.id||(input.type==="universe"&&String(d.id)!==input.id))throw Error("Invalid resource response.");
 return d;
}
export const metrics=["Playing","Visits","Favorites","Likes","Dislikes","Max players"];
export function metricValue(value){return typeof value==="number"&&Number.isFinite(value)&&value>=0?value:null}
export function rating(fields){const a=metricValue(fields?.Likes),b=metricValue(fields?.Dislikes);return a===null||b===null||a+b===0?null:100*a/(a+b)}
