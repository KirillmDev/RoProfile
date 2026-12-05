export function parseImageAsset(value){
 const input=value.trim();
 const id=input.match(/^(?:rbxassetid:\/\/)?([1-9]\d{0,17})$/i)?.[1];
 if(id)return {id,store:false};
 try{
  const url=new URL(input);
  if(url.origin!=="https://create.roblox.com"||url.username||url.password)return null;
  const id=url.pathname.match(/^\/store\/asset\/([1-9]\d{0,17})(?:\/[^/]+)?\/?$/)?.[1];
  return id?{id,store:true}:null;
 }catch{return null;}
}

export function imageApiOrigin(location=globalThis.location){
 return ["localhost","127.0.0.1"].includes(location?.hostname)&&
  new URLSearchParams(location.search).get("localApi")==="1"?location.origin:"https://api.roprofile.fun";
}

export function thumbnailLoader(fetcher=fetch){
 const entries=new Map(),pending=new Map();
 let timer;
 async function flush(){
  const batch=[...pending].slice(0,8);
  for(const [id] of batch)pending.delete(id);
  let images={},ttl=60_000;
  try{
   const response=await fetcher(imageApiOrigin()+"/api/asset-thumbnails?ids="+batch.map(([id])=>id).join(","),{
    credentials:"omit",signal:AbortSignal.timeout(11000)
   });
   if(response.ok){images=(await response.json()).images??{};ttl=300_000;}
   else if(response.status===429)ttl=Math.max(ttl,(Number(response.headers.get("Retry-After"))||0)*1000);
  }catch{}
  for(const [id,resolve] of batch){
   let href=null;
   try{
    const url=new URL(images[id]);
    if(url.protocol==="https:"&&url.hostname.endsWith(".rbxcdn.com")&&!url.username&&!url.password&&!url.port)href=url.href;
   }catch{}
   entries.get(id).expires=Date.now()+(href?ttl:ttl===300_000?60_000:ttl);
   resolve(href);
  }
  if(pending.size)timer=setTimeout(flush,25);else timer=undefined;
 }
 return id=>{
  if(!/^[1-9]\d{0,15}$/.test(id)||!Number.isSafeInteger(Number(id)))return Promise.resolve(null);
  const entry=entries.get(id);
  if(entry?.expires>Date.now())return entry.promise;
  if(entries.size>=160){
   const oldest=[...entries].find(([,value])=>value.expires!==Infinity);
   if(!oldest)return Promise.resolve(null);
   entries.delete(oldest[0]);
  }
  const promise=new Promise(resolve=>pending.set(id,resolve));
  entries.set(id,{promise,expires:Infinity});
  if(!timer)timer=setTimeout(flush,25);
  return promise;
 };
}

export function catalogFromLinks(text){
 const entries=new Map();
 for(const line of text.split(/\r?\n/)){
  const asset=parseImageAsset(line);
  if(!asset?.store)continue;
  entries.set(asset.id,{storeId:asset.id,imageId:"",url:"https://create.roblox.com/store/asset/"+asset.id,
   name:"",author:"",category:"",tags:[],description:""});
 }
 return {version:1,assets:[...entries.values()]};
}

export function readAssetCatalog(document){
 if(document?.version!==1||!Array.isArray(document.assets))return [];
 return document.assets.slice(0,500).flatMap(item=>{
  if(!item||typeof item!=="object")return [];
  const link=typeof item.url==="string"?parseImageAsset(item.url):null;
  if(!link?.store||link.id!==item.storeId)return [];
  const image=typeof item.imageId==="string"?parseImageAsset(item.imageId):null;
  const value=key=>typeof item[key]==="string"?item[key].slice(0,240):"";
  return [{storeId:link.id,imageId:image&&!image.store?image.id:"",
   name:value("name"),author:value("author"),category:value("category"),description:value("description"),
   tags:Array.isArray(item.tags)?item.tags.filter(tag=>typeof tag==="string").slice(0,20).map(tag=>tag.slice(0,48)):[]}];
 });
}
