import {createProviders} from "./providers.js";
import {cache} from "./roblox.js";
import {UpstreamError} from "./cache.js";
export const explorerNames=["game","group","asset","limited","bundle","badge","gamepass","universe"];
export const explorerCommands=explorerNames.map(name=>({name,description:name==="universe"?"Convert a Roblox Place ID to Universe ID":"Explore public Roblox "+(name==="group"?"community":name)+" information",type:1,integration_types:[0,1],contexts:[0,1,2],options:[{name:"id",description:["game","universe"].includes(name)?"Place ID or Roblox game link":name==="group"?"Community ID or Roblox link":"Matching Roblox ID or link",type:3,required:true},{name:"compact",description:"Show only the main information (default: false)",type:5,required:false}]}));
export function parseExplorerId(kind,input){
 if(!explorerNames.includes(kind))throw new UpstreamError(400);
 let value=String(input??"").trim();
 if(!/^\d+$/.test(value)){
  let u;try{u=new URL(value);}catch{throw new UpstreamError(400);}
  if(u.protocol!=="https:"||!["roblox.com","www.roblox.com"].includes(u.hostname)||u.username||u.password||u.port)throw new UpstreamError(400);
  const prefixes={game:"games",universe:"games",group:"(?:groups|communities)",asset:"(?:catalog|library)",limited:"catalog",bundle:"bundles",badge:"badges",gamepass:"game-pass"};const m=u.pathname.match(new RegExp("^/"+prefixes[kind]+"/(\\d+)(?:/|$)"));if(!m)throw new UpstreamError(400);value=m[1];
 }
 const id=Number(value);if(!Number.isSafeInteger(id)||id<=0)throw new UpstreamError(400);return id;
}
const text=(v,max=1024)=>typeof v==="string"?v.slice(0,max):null;
const uuid=v=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)?v:null;
const rap=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER?v:null;
const num=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const date=v=>typeof v==="string"&&Number.isFinite(Date.parse(v))?v:null;
const bool=v=>typeof v==="boolean"?v:null;
const creator=v=>text(v?.name??v?.Name,150);
const positive=v=>Number.isSafeInteger(v)&&v>0?v:null;
// Economy numeric types and Catalog string types are different schemas. Never conflate them.
const economySaleTypes={5:"Marketplace and all experiences",6:"In-game only",7:"Marketplace and selected experiences"};
const catalogSaleTypes={shoponly:"Marketplace only",marketplaceonly:"Marketplace only",shopandalluniverses:"Marketplace and all experiences",shopandallexperiences:"Marketplace and all experiences",marketplaceandallexperiences:"Marketplace and all experiences",experiencesdevapionly:"In-game only",experiencesanddevapionly:"In-game only",experiencesonly:"In-game only",shopandexperiencesbyid:"Marketplace and selected experiences",shopanduniversesbyid:"Marketplace and selected experiences",marketplaceandexperiencesbyid:"Marketplace and selected experiences"};
export function normalizeSaleLocation(d){
 const economy=d?.SaleLocation, catalog=d?.saleLocation??d?.collectibleItemDetail?.saleLocation;
 const loc=economy??catalog??null,raw=loc?.SaleLocationType??loc?.saleLocationType??loc?.type??d?.saleLocationType;
 const key=typeof raw==="string"?raw.toLowerCase().replace(/[^a-z]/g,""):raw;const type=typeof raw==="string"&&Object.hasOwn(catalogSaleTypes,key)?catalogSaleTypes[key]:economy&&typeof raw==="number"&&Object.hasOwn(economySaleTypes,key)?economySaleTypes[key]:null;
 const values=loc?.enabledUniverseIds??loc?.EnabledUniverseIds??loc?.UniverseIds??loc?.universeIds??d?.universeIds;
 const ids=Array.isArray(values)?[...new Set(values.filter(positive))].slice(0,20):[];
 if(!type&&!ids.length)return null;
 return {type:type??null,universeIds:ids};
}
export function mergeSaleLocations(primary,secondary){
 if(!primary)return secondary??null;if(!secondary)return primary;
 return {type:primary.type??secondary.type,universeIds:primary.universeIds.length?primary.universeIds:secondary.universeIds};
}

export function creatorRelation(v){const type=String(v?.type??v?.Type??v?.CreatorType??"").toLowerCase(),kind=type==="group"?"group":type==="user"?"profile":null,id=positive(v?.creatorTargetId??v?.CreatorTargetId??v?.id??v?.Id),name=creator(v);return kind&&id?{kind,id,name,verified:bool(v?.hasVerifiedBadge??v?.HasVerifiedBadge)}:null}
export function ownerRelation(v){const id=positive(v?.userId??v?.id);return id?{kind:"profile",id,name:text(v.username??v.displayName,150),verified:bool(v.hasVerifiedBadge)}:null}
export function bundleRelations(items){return Array.isArray(items)?items.filter(v=>String(v?.type).toLowerCase()==="asset"&&positive(v.id)).slice(0,60).map(v=>({kind:"asset",id:v.id,name:text(v.name,150)})):[]}
export function experienceRelation(v){const id=positive(v?.rootPlaceId);return id?{kind:"game",id,name:text(v.name,150)}:positive(v?.id)?{kind:"game",universeId:v.id,name:text(v.name,150)}:null}
function image(d,id){const item=d?.data?.find(x=>String(x.targetId)===String(id));if(item?.state!=="Completed")return null;try{const u=new URL(item.imageUrl);return u.protocol==="https:"&&u.hostname.endsWith(".rbxcdn.com")&&!u.username&&!u.password&&!u.port?u.href:null;}catch{return null;}}
export function createExplorer(store=cache){
 const publicGet=createProviders((...args)=>store.request(...args));
 return async function explore(kind,input,env={},options={}){
 const id=parseExplorerId(kind,input), kv=env.ROPROFILE_CACHE;
 const read=(key,load,ttl=300)=>store.read("explorer:"+key,load,{ttl,stale:86400,kv});
 const req=url=>store.request(url,{redirect:"manual"});
 let entry, target=id, imageEndpoint, collectible=null, market=null;
 if(kind==="game"||kind==="universe"){
  const mapping=kind==="game"&&options.universe===true?{value:id,stale:false,storedAt:Date.now()}:await read("place:"+id,async()=>{const d=await req("https://apis.roblox.com/universes/v1/places/"+id+"/universe");if(!Number.isSafeInteger(d?.universeId)||d.universeId<=0)throw new UpstreamError(404);return d.universeId;},86400);
  target=mapping.value;
  if(kind==="universe")return {kind,id:target,name:"Place to Universe",description:null,url:"https://www.roblox.com/games/"+id,fields:{"Place ID":id,"Universe ID":target},image:null,cache:{stale:mapping.stale,partial:false,updatedAt:new Date(mapping.storedAt).toISOString()}};
  entry=await read("game:v2:"+target,async()=>{const d=await req("https://games.roblox.com/v1/games?universeIds="+target);if(!Array.isArray(d?.data))throw new UpstreamError(503);const g=d.data.find(x=>x.id===target);if(!g)throw new UpstreamError(404);if(!num(g.rootPlaceId)||!text(g.name))throw new UpstreamError(503);return {kind,id:target,name:text(g.name,200),description:text(g.description),url:"https://www.roblox.com/games/"+g.rootPlaceId,relations:{Creator:creatorRelation(g.creator)},fields:{"Universe ID":target,"Root Place ID":g.rootPlaceId,"Creator":creator(g.creator),"Playing":num(g.playing),"Visits":num(g.visits),"Favorites":num(g.favoritedCount),"Max players":num(g.maxPlayers),...(text(g.genre_l1??g.genre,100)?{"Genre":text(g.genre_l1??g.genre,100)}:{}),...(num(g.price)!==null?{"Access price (Robux)":num(g.price)}:{}),...(bool(g.copyingAllowed)!==null?{"Copying allowed":g.copyingAllowed}:{}),"Created":date(g.created),"Updated":date(g.updated)}};});
  imageEndpoint="https://thumbnails.roblox.com/v1/games/icons?universeIds="+target+"&size=150x150&format=Png&isCircular=false";
 }else if(kind==="group"){
  entry=await read("group:v2:"+id,async()=>{const g=await req("https://groups.roblox.com/v1/groups/"+id);if(g?.id!==id||!text(g.name))throw new UpstreamError(503);return {kind,id,name:text(g.name,200),description:text(g.description),url:"https://www.roblox.com/communities/"+id,relations:{Owner:ownerRelation(g.owner)},fields:{"Community ID":id,"Owner":text(g.owner?.username??g.owner?.displayName,150),"Members":num(g.memberCount),"Public entry":bool(g.publicEntryAllowed),"Verified":bool(g.hasVerifiedBadge)}};},600);
  imageEndpoint="https://thumbnails.roblox.com/v1/groups/icons?groupIds="+id+"&size=150x150&format=Png&isCircular=false";
 }else if(kind==="asset"||kind==="limited"){
  const marketTask=kind==="limited"?(read("marketplace:v3:"+id,async()=>{const d=await publicGet("https://catalog.roblox.com/v1/catalog/items/"+id+"/details?itemType=Asset",env,null,d=>{if(String(d?.id)!==String(id))throw new UpstreamError(503,0,true);return d});return {restrictions:Array.isArray(d.itemRestrictions)?d.itemRestrictions.filter(x=>typeof x==="string"):[],collectible:uuid(d.collectibleItemId),lowest:num(d.lowestResalePrice),quantity:num(d.totalQuantity),saleLocation:normalizeSaleLocation(d)};},600)).then(value=>({value}),error=>({error})):null;
  entry=await read("asset:v4:"+id,async()=>{const a=await req("https://economy.roblox.com/v2/assets/"+id+"/details");if(a?.AssetId!==id||!text(a.Name))throw new UpstreamError(503);return {kind:"asset",id,name:text(a.Name,200),description:text(a.Description),collectibleItemId:uuid(a.CollectibleItemId??a.collectibleItemId),saleLocation:normalizeSaleLocation(a),url:"https://www.roblox.com/catalog/"+id,relations:{Creator:creatorRelation(a.Creator)},fields:{"Asset ID":id,"Creator":creator(a.Creator),"Asset type ID":num(a.AssetTypeId),"Price (Robux)":num(a.PriceInRobux),"For sale":bool(a.IsForSale),"Limited":bool(a.IsLimited),"Limited unique":bool(a.IsLimitedUnique),"Created":date(a.Created),"Updated":date(a.Updated)}};},600);
  imageEndpoint="https://thumbnails.roblox.com/v1/assets?assetIds="+id+"&size=150x150&format=Png&isCircular=false";
  if(kind==="limited"){
   collectible=entry.value.collectibleItemId;const classic=entry.value.fields.Limited===true||entry.value.fields["Limited unique"]===true;
   const result=await marketTask;if(result.error){if(!classic&&!collectible)throw result.error;}else market=result.value;
   collectible=market?.value.collectible??collectible;
   if(!classic&&!collectible&&!market?.value.restrictions.some(x=>["Limited","LimitedUnique","Collectible"].includes(x)))throw new UpstreamError(422);
   entry={...entry,value:{...entry.value,fields:{...entry.value.fields,"Limited":true,"Collectible item ID":collectible,"Lowest resale price":market?.value.lowest??null,"Total quantity":market?.value.quantity??null}}};
  }
 }else if(kind==="bundle"){
  entry=await read("bundle:v2:"+id,async()=>{const b=await req("https://catalog.roblox.com/v1/bundles/"+id+"/details");if(b?.id!==id||!text(b.name))throw new UpstreamError(503);return {kind,id,name:text(b.name,200),description:text(b.description),url:"https://www.roblox.com/bundles/"+id,relations:{Creator:creatorRelation(b.creator),items:bundleRelations(b.items)},fields:{"Bundle ID":id,"Creator":creator(b.creator),"Bundle type":text(b.bundleType,100),"Price (Robux)":num(b.product?.priceInRobux),"For sale":bool(b.product?.isForSale),"Item count":Array.isArray(b.items)?b.items.length:null,"Included items":Array.isArray(b.items)?b.items.map(x=>text(x.name,80)).filter(Boolean).join(", ").slice(0,900):null}};},600);
  imageEndpoint="https://thumbnails.roblox.com/v1/bundles/thumbnails?bundleIds="+id+"&size=150x150&format=Png&isCircular=false";
 }else if(kind==="badge"){
  entry=await read("badge:v2:"+id,async()=>{const b=await req("https://badges.roblox.com/v1/badges/"+id);if(b?.id!==id||!text(b.name))throw new UpstreamError(503);const rarity=b.statistics?.winRatePercentage;return {kind,id,name:text(b.name,200),description:text(b.description),url:"https://www.roblox.com/badges/"+id,relations:{Experience:experienceRelation(b.awardingUniverse)},fields:{"Badge ID":id,"Experience":text(b.awardingUniverse?.name,150),"Universe ID":num(b.awardingUniverse?.id),"Enabled":bool(b.enabled),"Awarded":num(b.statistics?.awardedCount),"Awarded (past day)":num(b.statistics?.pastDayAwardedCount),"Win rate":typeof rarity==="number"&&Number.isFinite(rarity)&&rarity>=0&&rarity<=100?rarity.toFixed(2)+"%":null,"Created":date(b.created),"Updated":date(b.updated)}};},600);
  imageEndpoint="https://thumbnails.roblox.com/v1/badges/icons?badgeIds="+id+"&size=150x150&format=Png&isCircular=false";
 }else if(kind==="gamepass"){
  entry=await read("gamepass:v2:"+id,async()=>{const p=await req("https://apis.roblox.com/game-passes/v1/game-passes/"+id+"/product-info");if(!text(p?.Name??p?.name))throw new UpstreamError(503);const returned=p.TargetId??p.targetId??p.GamePassId??p.gamePassId;if(returned!=null&&String(returned)!==String(id))throw new UpstreamError(503);return {kind,id,name:text(p.Name??p.name,200),description:text(p.Description??p.description),url:"https://www.roblox.com/game-pass/"+id,relations:{Creator:creatorRelation(p.Creator??p.creator)},fields:{"Gamepass ID":id,"Creator":creator(p.Creator??p.creator),"Price (Robux)":num(p.PriceInRobux??p.priceInRobux),"For sale":bool(p.IsForSale??p.isForSale),"Product ID":num(p.ProductId??p.productId),"Created":date(p.Created??p.created),"Updated":date(p.Updated??p.updated)}};},600);
  imageEndpoint="https://thumbnails.roblox.com/v1/game-passes?gamePassIds="+id+"&size=150x150&format=Png&isCircular=false";
 }
 const extras=await Promise.allSettled([read("icon:"+kind+":"+target,async()=>{const u=image(await req(imageEndpoint),target);if(!u)throw new UpstreamError(503);return u;},900),...(kind==="game"?[read("votes:"+target,async()=>{const d=await req("https://games.roblox.com/v1/games/votes?universeIds="+target);const v=d?.data?.find(x=>x.id===target);if(!v)throw new UpstreamError(503);const up=num(v.upVotes),down=num(v.downVotes),total=up!==null&&down!==null?up+down:null;return {"Likes":up,"Dislikes":down,...(total>0?{"Approval rating":(100*up/total).toFixed(1)+"%"}:{})};})]:kind==="limited"?[read("resale:v4:"+(collectible??id),async()=>{
 const url=collectible?"https://apis.roblox.com/marketplace-sales/v1/item/"+collectible+"/resale-data":"https://economy.roblox.com/v1/assets/"+id+"/resale-data";
 const validate=d=>{if(!d||typeof d!=="object"||Array.isArray(d)||(!Object.hasOwn(d,"recentAveragePrice")&&!Object.hasOwn(d,"sales")&&!Array.isArray(d.priceDataPoints)))throw new UpstreamError(503,0,true);return d};
 const d=collectible?await publicGet(url,env,null,validate):validate(await req(url));
 const normalize=(values,validator)=>Array.isArray(values)?values.filter(x=>typeof x?.date==="string"&&Number.isFinite(Date.parse(x.date))&&validator(x.value)!==null).map(x=>({date:new Date(x.date).toISOString(),value:x.value})).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)).slice(-180):null;
 const points=normalize(d.volumeDataPoints,num),price=normalize(d.priceDataPoints,rap);
 const cutoff=Date.now()-30*86400000;
 const recent=points===null?null:points.filter(x=>Date.parse(x.date)>=cutoff&&Date.parse(x.date)<=Date.now()).reduce((sum,x)=>sum+x.value,0);
 return {history:{price,volume:points},fields:{"Recent average price (RAP)":rap(d.recentAveragePrice),"Original price":num(d.originalPrice),"Sales":num(d.sales),"Sales (last 30 days)":recent,"Available copies":num(d.numberRemaining),"Total copies":num(d.assetStock),"Resale data source":collectible?"Marketplace Sales":"Legacy Economy"}};},600)]:[])]);
 // Resolve only explicit public universe IDs, using one bounded batch. Keep IDs even if name lookup fails.
 let saleLocation=mergeSaleLocations(entry.value.saleLocation,market?.value?.saleLocation);
 if(kind==="asset"&&!saleLocation&&[2,8,11,12,17,18,19,41,42,43,44,45,46,47,61,64,65,66,67,68,69,70,71,72,76,77,79].includes(entry.value.fields["Asset type ID"])){
  try{const data=await read("marketplace:v3:"+id,async()=>{const d=await publicGet("https://catalog.roblox.com/v1/catalog/items/"+id+"/details?itemType=Asset",env,null,d=>{if(String(d?.id)!==String(id))throw new UpstreamError(503,0,true);return d});return {restrictions:Array.isArray(d.itemRestrictions)?d.itemRestrictions.filter(x=>typeof x==="string"):[],collectible:uuid(d.collectibleItemId),lowest:num(d.lowestResalePrice),quantity:num(d.totalQuantity),saleLocation:normalizeSaleLocation(d)};},600);saleLocation=data.value.saleLocation}catch{}
 }
 if(saleLocation?.universeIds.length){const ids=saleLocation.universeIds;let games=[];try{const found=await read("sale-games:"+[...ids].sort((a,b)=>a-b).join(","),async()=>{const d=await req("https://games.roblox.com/v1/games?universeIds="+ids.join(","));if(!Array.isArray(d?.data))throw new UpstreamError(503);return d.data.filter(g=>ids.includes(g?.id)).map(g=>({universeId:g.id,rootPlaceId:positive(g.rootPlaceId),name:text(g.name,150)}))},600);games=found.value}catch{}saleLocation={...saleLocation,games:ids.map(universeId=>games.find(g=>g.universeId===universeId)??{universeId,rootPlaceId:null,name:null})}}
 const icon=extras[0].status==="fulfilled"?extras[0].value:null;
 const votes=extras[1]?.status==="fulfilled"?extras[1].value:null;
 return {...entry.value,kind,...(saleLocation?{saleLocation}:{}),fields:{...entry.value.fields,...(kind==="game"?votes?.value??{"Likes":null,"Dislikes":null}:kind==="limited"?votes?.value?.fields??{"Recent average price (RAP)":null,"Sales":null,"Available copies":null,"Total copies":null}:{})},image:icon?.value??null,...(kind==="limited"?{history:votes?.value?.history??null}:{}),cache:{stale:entry.stale||!!market?.stale||extras.some(x=>x.status==="fulfilled"&&x.value.stale),partial:extras.some(x=>x.status==="rejected")||(kind==="limited"&&(!market||votes?.value?.fields?.["Recent average price (RAP)"]==null)),updatedAt:new Date(entry.storedAt).toISOString(),...(kind==="limited"?{marketUpdatedAt:votes?new Date(votes.storedAt).toISOString():null,marketStale:!!votes?.stale||!!market?.stale}: {})}};
 };
}
export const explore=createExplorer();

export const compactFields={universe:["Place ID","Universe ID"],game:["Creator","Playing","Visits","Likes","Dislikes"],group:["Owner","Members","Verified"],asset:["Creator","Price (Robux)","For sale","Asset type ID"],limited:["Creator","Recent average price (RAP)","Lowest resale price","Available copies"],bundle:["Creator","Price (Robux)","For sale","Item count"],badge:["Experience","Awarded","Win rate","Enabled"],gamepass:["Creator","Price (Robux)","For sale"]};
export function compactResult(d,compact=false){if(!compact)return d;const keys=compactFields[d.kind]||[];return {...d,description:null,fields:Object.fromEntries(Object.entries(d.fields).filter(([k])=>keys.includes(k))),compact:true};}

// Public collectible market data uses the modern Marketplace Sales route.
