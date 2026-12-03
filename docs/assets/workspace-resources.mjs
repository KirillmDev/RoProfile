import {matchesView,resourceTypes} from "./workspace-views.mjs?v=2";
export const SORTS=["saved","name","playing","visits","updated"];
export const WORKSPACE_LIMIT=10;
const finite=v=>{if(typeof v==="string"&&/^\d+(?:,\d{3})*$/.test(v))v=Number(v.replaceAll(",",""));return typeof v==="number"&&Number.isFinite(v)&&v>=0?v:null};
export function visibleResources(items,{view="all",query="",sort="saved",locale="en",kindLabel=k=>k}={}){
 const q=String(query).trim().toLocaleLowerCase(locale);
 const collator=new Intl.Collator(locale,{numeric:true,sensitivity:"base"});
 const selected=items.filter(x=>matchesView(x,view)&&[x.name,x.kind,x.id,kindLabel(x.kind)].filter(v=>v!=null).join(" ").toLocaleLowerCase(locale).includes(q));
 if(!SORTS.includes(sort)||sort==="saved")return selected;
 const metric=(x,k)=>x.kind==="game"?finite(x.fields?.[k]):null;
 const timestamp=x=>{const t=Date.parse(x.updated);return Number.isFinite(t)?t:null};
 const value=x=>sort==="playing"?metric(x,"Playing"):sort==="visits"?metric(x,"Visits"):timestamp(x);
 return selected.sort((a,b)=>{
  if(sort==="name")return collator.compare(a.name||a.id,b.name||b.id);
  const x=value(a),y=value(b);
  return x===null?(y===null?0:1):y===null?-1:y-x
 })
}
export function retryDelay(header,now=Date.now()){
 if(typeof header==="string"&&/^\d+$/.test(header)){const ms=Number(header)*1000;return Number.isSafeInteger(ms)?Math.max(1000,ms):60000}
 const t=typeof header==="string"?Date.parse(header):NaN;
 return Number.isFinite(t)?Math.max(1000,t-now):60000;
}
export function createResourceQueue({request,clock=()=>Date.now()}){
 let blockedUntil=0,tail=Promise.resolve();
 const pending=new Map();
 function get(resource){
  const key=resource.kind+":"+resource.id;
  if(pending.has(key))return pending.get(key);
  if(clock()<blockedUntil)return Promise.reject(Object.assign(Error("Rate limited"),{httpStatus:429,retryAt:blockedUntil}));
  const task=tail.then(()=>{if(clock()<blockedUntil)throw Object.assign(Error("Rate limited"),{httpStatus:429,retryAt:blockedUntil,localCooldown:true});return request(resource)}).catch(e=>{
   if(e?.httpStatus===429&&!e.localCooldown){blockedUntil=Math.max(blockedUntil,clock()+retryDelay(e.retryAfter,clock()));e.retryAt=blockedUntil}
   throw e;
  }).finally(()=>pending.delete(key));
  tail=task.catch(()=>{});pending.set(key,task);return task
 }
 return {get,retryAt:()=>blockedUntil}
}
export async function refreshResources(items,refresh,{pause=()=>Promise.resolve(),active=()=>true,onProgress=()=>{}}={}){
 let completed=0,failed=0,limited=false,attempted=0;
 for(const item of items){
  if(!active())break;
  try{attempted++;await refresh(item);completed++}catch(e){if(e?.httpStatus===429){limited=true;onProgress({completed,failed,attempted,total:items.length,limited});break}failed++}
  onProgress({completed,failed,attempted,total:items.length,limited});
  if(attempted<items.length&&active())await pause();
 }
 return {completed,failed,attempted,total:items.length,limited,remaining:items.length-completed-failed}
}
export function publicExport(items){
 return items.map(x=>({kind:x.kind,id:x.id,name:x.name??null,favorite:!!x.favorite,fields:x.fields??null,updated:x.updated??null,stale:!!x.stale}))
}
export function cleanGuestItems(value){
 if(!Array.isArray(value))return [];
 const seen=new Set(),out=[];
 for(const x of value){
  if(!x||!resourceTypes.includes(x.kind)||!/^\d+$/.test(String(x.id))||!Number.isSafeInteger(Number(x.id))||Number(x.id)<=0)continue;
  const id=String(Number(x.id)),k=x.kind+":"+id;if(seen.has(k))continue;seen.add(k);
  out.push({kind:x.kind,id,favorite:!!x.favorite});
  if(out.length>=20)break // preserve older guest workspaces; new additions remain limited to ten
 }return out
}
