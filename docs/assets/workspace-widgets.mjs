import {definitions} from "./calculators.mjs";
export const WIDGET_LIMIT=8;
const text=v=>typeof v==="string"?v.trim().slice(0,60):"";
export function cleanWidget(raw){
 if(!raw||typeof raw!=="object"||!Object.hasOwn(definitions,raw.kind))return null;
 const values={};for(const [key,label,def,min,max] of definitions[raw.kind].inputs){
  const v=raw.values?.[key];
  if(Array.isArray(min)){if(min.includes(v))values[key]=v}
  else if((typeof v==="number"||typeof v==="string"&&/^\d+$/.test(v))&&Number.isSafeInteger(Number(v))&&Number(v)>=min&&Number(v)<=max)values[key]=String(v)
 }
 return {kind:raw.kind,values,label:text(raw.label),collapsed:raw.collapsed===true}
}
export function cleanWidgets(raw){return Array.isArray(raw)?raw.map(cleanWidget).filter(Boolean).slice(0,WIDGET_LIMIT):[]}
export function newWidget(kind){return cleanWidget({kind,values:{}})}
export function duplicateWidget(items,index){
 if(items.length>=WIDGET_LIMIT||!Number.isInteger(index)||index<0||index>=items.length)return items.slice();
 const copy=cleanWidget(items[index]);if(!copy)return items.slice();
 const out=items.slice();out.splice(index+1,0,{...copy,collapsed:false});return out
}
export const WIDGET_PACKS=Object.freeze({earnings:["devex","revenue","split"],sales:["tax","reversetax","ugcprofit"]});
export function addPack(items,pack){
 if(!Object.hasOwn(WIDGET_PACKS,pack))return items.slice();
 const added=WIDGET_PACKS[pack].filter(kind=>!items.some(x=>x.kind===kind));
 return items.concat(added.slice(0,Math.max(0,WIDGET_LIMIT-items.length)).map(newWidget))
}
export function defaultsFor(kind){return Object.hasOwn(definitions,kind)?Object.fromEntries(definitions[kind].inputs.map(([k,l,v])=>[k,String(v)])):{}}
