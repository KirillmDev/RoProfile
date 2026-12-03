import {canonicalToolHref,legacyToolHref} from "./studio-routes.mjs?v=1";
// Shared contract for future opt-in account preference synchronization.
// Pure data only: no database, network, browser storage or account session access.
import {tools} from "./tool-index.mjs";
import {validCurrency} from "./currency.mjs";
export const VERSION=1;
export const DEFAULT_APPEARANCE=Object.freeze({theme:"dark",accent:"blue",motion:"system",density:"comfortable",language:"en"});
const options=Object.freeze({theme:["dark","light","system"],accent:["blue","violet","teal"],motion:["system","on","off"],density:["comfortable","compact"],language:["en","uk","ru"]});
// Version 1 mirrors the deployed database allowlist, not the expanding catalog.
export const CLOUD_FAVORITES=Object.freeze(["/explorer/profile/","/explorer/game/","/explorer/group/","/explorer/asset/","/explorer/limited/","/explorer/bundle/","/explorer/badge/","/explorer/gamepass/","/explorer/universe/","/tools/tax/","/tools/reversetax/","/tools/devex/","/tools/split/","/tools/revenue/","/tools/ugcprofit/","/studio/#json","/studio/#diff","/studio/#localization","/studio/#color","/studio/#uuid","/studio/#timestamp","/studio/#links","/studio/#luau","/trading/#history","/trading/#inventory","/trading/#compare","/trading/#trade","/trading/#resale","/trading/#watch","/trading/#journal","/playground/","/workspace/","/?tool=compare#lookup","/?tool=robux#lookup","/stats/","/commands/","/compare/","/api-docs/"]);
const favoritesAllowed=new Set(CLOUD_FAVORITES);
export function localOnlyFavorites(value){const catalog=new Set(tools.map(t=>t.href));return [...new Set((Array.isArray(value)?value:[]).filter(x=>typeof x==="string"&&catalog.has(canonicalToolHref(x))&&!favoritesAllowed.has(legacyToolHref(x))).map(legacyToolHref))]}
const plain=value=>value!==null&&typeof value==="object"&&!Array.isArray(value)&&(Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null);
const own=(o,k)=>plain(o)&&Object.hasOwn(o,k)?o[k]:undefined;
export function makePreferenceSnapshot(appearance,currency,favorites){
 const clean={};
 for(const [key,values] of Object.entries(options)){const value=own(appearance,key);clean[key]=values.includes(value)?value:DEFAULT_APPEARANCE[key]}
 return {version:VERSION,appearance:clean,currency:validCurrency(currency)?currency:"USD",favorites:[...new Set((Array.isArray(favorites)?favorites:[]).slice(0,500).filter(v=>typeof v==="string").map(legacyToolHref).filter(v=>favoritesAllowed.has(v)))].slice(0,favoritesAllowed.size)};
}
function exactKeys(value,keys){return plain(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k))}
export function validatePreferenceSnapshot(value){
 if(!exactKeys(value,["version","appearance","currency","favorites"])||value.version!==VERSION||!exactKeys(value.appearance,Object.keys(options))||!validCurrency(value.currency)||!Array.isArray(value.favorites)||value.favorites.length>favoritesAllowed.size)return null;
 for(const [k,values] of Object.entries(options))if(!values.includes(value.appearance[k]))return null;
 if(value.favorites.some(v=>typeof v!=="string"||!favoritesAllowed.has(v))||new Set(value.favorites).size!==value.favorites.length)return null;
 return makePreferenceSnapshot(value.appearance,value.currency,value.favorites);
}
export function samePreferences(a,b){const x=validatePreferenceSnapshot(a),y=validatePreferenceSnapshot(b);return !!x&&!!y&&JSON.stringify(x)===JSON.stringify(y)}
// Reconciliation never silently overwrites either device. The caller must ask for
// an explicit choice when the cloud and local snapshots differ.
export function reconcilePreferences(local,remote){
 const device=validatePreferenceSnapshot(local);
 if(!device)return {state:"invalid-local"};
 if(remote===null)return {state:"empty-cloud",device};
 const cloud=validatePreferenceSnapshot(remote);
 if(!cloud)return {state:"invalid-cloud",device};
 return samePreferences(device,cloud)?{state:"identical",device}:{state:"conflict",device,cloud};
}
