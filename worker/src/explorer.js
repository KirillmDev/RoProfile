import {cache} from "./roblox.js";
import {UpstreamError} from "./cache.js";
export const explorerNames=["game","group","asset"];
export const explorerCommands=explorerNames.map(name=>({name,description:"Explore public Roblox "+(name==="group"?"community":name)+" information",type:1,integration_types:[0,1],contexts:[0,1,2],options:[{name:"id",description:name==="game"?"Place ID or Roblox game link":name==="group"?"Community ID or Roblox link":"Asset ID or Roblox catalog link",type:3,required:true}]}));
export function parseExplorerId(kind,input){
 if(!explorerNames.includes(kind))throw new UpstreamError(400);
 let value=String(input??"").trim();
 if(!/^\d+$/.test(value)){
  let u;try{u=new URL(value);}catch{throw new UpstreamError(400);}
  if(u.protocol!=="https:"||!["roblox.com","www.roblox.com"].includes(u.hostname)||u.username||u.password||u.port)throw new UpstreamError(400);
  const prefixes={game:"games",group:"(?:groups|communities)",asset:"(?:catalog|library)"};const m=u.pathname.match(new RegExp("^/"+prefixes[kind]+"/(\\d+)(?:/|$)"));if(!m)throw new UpstreamError(400);value=m[1];
 }
 const id=Number(value);if(!Number.isSafeInteger(id)||id<=0)throw new UpstreamError(400);return id;
}
const text=(v,max=1024)=>typeof v==="string"?v.slice(0,max):null;
const num=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const date=v=>typeof v==="string"&&Number.isFinite(Date.parse(v))?v:null;
const bool=v=>typeof v==="boolean"?v:null;
const creator=v=>text(v?.name??v?.Name,150);
function image(d,id){const item=d?.data?.find(x=>String(x.targetId)===String(id));if(item?.state!=="Completed")return null;try{const u=new URL(item.imageUrl);return u.protocol==="https:"&&u.hostname.endsWith(".rbxcdn.com")&&!u.username&&!u.password&&!u.port?u.href:null;}catch{return null;}}
export function createExplorer(store=cache){
 return async function explore(kind,input,env={}){
 const id=parseExplorerId(kind,input), kv=env.ROPROFILE_CACHE;
 const read=(key,load,ttl=300)=>store.read("explorer:"+key,load,{ttl,stale:86400,kv});
 const req=url=>store.request(url,{redirect:"manual"});
 let entry, target=id, imageEndpoint;
 if(kind==="game"){
  const mapping=await read("place:"+id,async()=>{const d=await req("https://apis.roblox.com/universes/v1/places/"+id+"/universe");if(!Number.isSafeInteger(d?.universeId)||d.universeId<=0)throw new UpstreamError(404);return d.universeId;},86400);
  target=mapping.value;
  entry=await read("game:"+target,async()=>{const d=await req("https://games.roblox.com/v1/games?universeIds="+target);if(!Array.isArray(d?.data))throw new UpstreamError(503);const g=d.data.find(x=>x.id===target);if(!g)throw new UpstreamError(404);if(!num(g.rootPlaceId)||!text(g.name))throw new UpstreamError(503);return {kind,id:target,name:text(g.name,200),description:text(g.description),url:"https://www.roblox.com/games/"+g.rootPlaceId,fields:{"Universe ID":target,"Root Place ID":g.rootPlaceId,"Creator":creator(g.creator),"Playing":num(g.playing),"Visits":num(g.visits),"Favorites":num(g.favoritedCount),"Max players":num(g.maxPlayers),"Created":date(g.created),"Updated":date(g.updated)}};});
  imageEndpoint="https://thumbnails.roblox.com/v1/games/icons?universeIds="+target+"&size=150x150&format=Png&isCircular=false";
 }else if(kind==="group"){
  entry=await read("group:"+id,async()=>{const g=await req("https://groups.roblox.com/v1/groups/"+id);if(g?.id!==id||!text(g.name))throw new UpstreamError(503);return {kind,id,name:text(g.name,200),description:text(g.description),url:"https://www.roblox.com/communities/"+id,fields:{"Community ID":id,"Owner":text(g.owner?.username??g.owner?.displayName,150),"Members":num(g.memberCount),"Public entry":bool(g.publicEntryAllowed),"Verified":bool(g.hasVerifiedBadge)}};},600);
  imageEndpoint="https://thumbnails.roblox.com/v1/groups/icons?groupIds="+id+"&size=150x150&format=Png&isCircular=false";
 }else{
  entry=await read("asset:"+id,async()=>{const a=await req("https://economy.roblox.com/v2/assets/"+id+"/details");if(a?.AssetId!==id||!text(a.Name))throw new UpstreamError(503);return {kind,id,name:text(a.Name,200),description:text(a.Description),url:"https://www.roblox.com/catalog/"+id,fields:{"Asset ID":id,"Creator":creator(a.Creator),"Asset type ID":num(a.AssetTypeId),"Price (Robux)":num(a.PriceInRobux),"For sale":bool(a.IsForSale),"Limited":bool(a.IsLimited),"Limited unique":bool(a.IsLimitedUnique),"Created":date(a.Created),"Updated":date(a.Updated)}};},600);
  imageEndpoint="https://thumbnails.roblox.com/v1/assets?assetIds="+id+"&size=150x150&format=Png&isCircular=false";
 }
 const extras=await Promise.allSettled([read("icon:"+kind+":"+target,async()=>{const u=image(await req(imageEndpoint),target);if(!u)throw new UpstreamError(503);return u;},900),...(kind==="game"?[read("votes:"+target,async()=>{const d=await req("https://games.roblox.com/v1/games/votes?universeIds="+target);const v=d?.data?.find(x=>x.id===target);if(!v)throw new UpstreamError(503);return {"Likes":num(v.upVotes),"Dislikes":num(v.downVotes)};})]:[])]);
 const icon=extras[0].status==="fulfilled"?extras[0].value:null;
 const votes=extras[1]?.status==="fulfilled"?extras[1].value:null;
 return {...entry.value,fields:{...entry.value.fields,...(kind==="game"?votes?.value??{"Likes":null,"Dislikes":null}:{})},image:icon?.value??null,cache:{stale:entry.stale||extras.some(x=>x.status==="fulfilled"&&x.value.stale),partial:extras.some(x=>x.status==="rejected"),updatedAt:new Date(entry.storedAt).toISOString()}};
 };
}
export const explore=createExplorer();
