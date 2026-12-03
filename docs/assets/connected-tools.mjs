// Fixed internal routes, public numeric identifiers only. No storage or network.
const workspaceKinds=new Set(["game","group","asset","limited","bundle","badge","gamepass"]);
const endpointByKind=Object.freeze({profile:"user",game:"game",group:"group",asset:"asset",limited:"asset",bundle:"bundle",badge:"badge",universe:"universe"});
export function publicId(value){if(typeof value!=="string"&&typeof value!=="number")return null;const s=String(value);return /^\d{1,16}$/.test(s)&&Number.isSafeInteger(Number(s))&&Number(s)>0?String(Number(s)):null}
function path(base,params){return base+"?"+new URLSearchParams(params)}
export function workspaceIntent(search){const p=new URLSearchParams(search),kind=p.get("kind"),id=publicId(p.get("id"));if(!workspaceKinds.has(kind)||!id||p.getAll("kind").length!==1||p.getAll("id").length!==1)return null;return {kind,id}}
export function playgroundIntent(search,validate){const p=new URLSearchParams(search),endpoint=p.get("endpoint"),id=publicId(p.get("id"));if(!endpoint||!id||p.getAll("endpoint").length!==1||p.getAll("id").length!==1)return null;try{validate(endpoint,id);return {endpoint,id}}catch{return null}}
export function connectedResource(kind,data,placeInput=null){
 const f=data?.fields||{},id=publicId(data?.id),place=kind==="game"?publicId(f["Root Place ID"])||publicId(f["Place ID"])||publicId(placeInput):kind==="universe"?publicId(f["Place ID"])||id:null;
 const universe=kind==="game"||kind==="universe"?publicId(f["Universe ID"]):null;
 const verifiedId=kind==="profile"?publicId(f["User ID"]):id;
 return {kind,id:verifiedId,place,universe,price:publicPrice(f["Price (Robux)"])}
}
function publicPrice(value){if(typeof value!=="number"&&typeof value!=="string")return null;return /^\d+$/.test(String(value))&&Number.isSafeInteger(Number(value))&&Number(value)>=0&&Number(value)<=999999999999?String(Number(value)):null}
export function connectedLinks(kind,data,placeInput=null){
 const r=connectedResource(kind,data,placeInput),out=[],saveId=kind==="game"||kind==="universe"?r.place:r.id,saveKind=kind==="universe"?"game":kind;
 if(workspaceKinds.has(saveKind)&&saveId)out.push({label:"Open in Workspace",icon:"Grid",href:path("/workspace/",{kind:saveKind,id:saveId})});
 const endpoint=Object.hasOwn(endpointByKind,kind)?endpointByKind[kind]:null,id=kind==="game"?r.universe:kind==="universe"?r.place:r.id;
 if(endpoint&&id)out.push({label:"Open in API Playground",icon:"Code",href:path("/playground/",{endpoint,id})});
 if(["asset","limited","gamepass"].includes(kind)&&r.price!==null)out.push({label:"Estimate sales revenue",icon:"Revenue",href:path("/tools/revenue/",{price:r.price})});
 return out
}
export function calculatorIntent(search,definition,currencies=[]){
 const p=new URLSearchParams(search),values={};for(const [key,label,def,min,max] of definition.inputs){
  const v=p.get(key);if(v===null||p.getAll(key).length!==1)continue;
  if(Array.isArray(min)){if(min.includes(v))values[key]=v}else if(/^\d{1,12}$/.test(v)&&Number.isSafeInteger(Number(v))&&Number(v)>=min&&Number(v)<=max)values[key]=String(Number(v))
 }
 const code=p.get("currency");return {values,currency:p.getAll("currency").length===1&&currencies.includes(code)?code:null}
}
export function calculatorHref(kind,definition,values,currency,currencies){const q=new URLSearchParams();for(const [key] of definition.inputs){const v=values[key];if(v!==undefined)q.set(key,String(v))}if(currencies.includes(currency))q.set("currency",currency);const clean=calculatorIntent(q,definition,currencies),out=new URLSearchParams(clean.values);if(clean.currency)out.set("currency",clean.currency);return "/tools/"+kind+"/"+(out.size?"?"+out:"")}

export function playgroundExplorerLink(endpoint,value){
 const id=publicId(value);if(!id)return null;
 const kinds={user:"profile",friends:"profile",followers:"profile",following:"profile",game:"game",votes:"game",universe:"universe",group:"group",asset:"asset",badge:"badge",bundle:"bundle"};
 if(!Object.hasOwn(kinds,endpoint))return null;return path("/explorer/"+kinds[endpoint]+"/",["game","votes"].includes(endpoint)?{universeId:id}:{id})
}
