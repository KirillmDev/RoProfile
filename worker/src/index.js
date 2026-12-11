import {creatorStoreImages} from "./creator-store-images.js";
import {CURRENCIES} from "../../docs/assets/currency.mjs";
import {assetThumbnails} from "./asset-thumbnails.js";
import {publicInventory} from "./inventory.js";
import {publicPlatformStats,sections,countDiscordCommand} from "./platform-stats.js";
import {tr,localeOf} from "../../docs/assets/locales.mjs";
import {explore,explorerNames,explorerCommands,compactResult} from "./explorer.js";
import {retrySeconds,retryTimestamp} from "./retry.js";
import {installStats} from "./install-stats.js";
import {playground} from "./playground.js";
import {exchangeRates,exchangeHistory} from "./exchange-rates.js";
import {admission,editorActivity} from "./traffic.js";
export {TrafficGuard} from "./traffic.js";
import {calculate,definitions} from "../../docs/assets/calculators.mjs";
import {user,userById,thumbnail,stats,freshness} from "./roblox.js";
// RoProfile v2.2.1 Cloudflare backend. Secrets stay in Cloudflare, never in GitHub.
const VERSION="2.2.1", SITE="https://roprofile.fun/", ORIGIN="https://roprofile.fun", APP="1576901721110609971";
const fmt=n=>n==null?"Unavailable":Number(n).toLocaleString("en-US");
const f=(name,value,inline=true)=>({name,value:String(value),inline});
const msg=content=>({content,allowed_mentions:{parse:[]}});
const url=id=>"https://www.roblox.com/users/"+id+"/profile";
const hex=s=>{if(!s||!/^([0-9a-f]{2})+$/i.test(s))throw Error("hex");return Uint8Array.from(s.match(/../g),x=>parseInt(x,16));};
async function verify(r,raw,env){try{const t=r.headers.get("X-Signature-Timestamp"),s=r.headers.get("X-Signature-Ed25519");if(!t||!s||!Number.isFinite(+t)||Math.abs(Date.now()/1000-(+t))>300)return false;const k=await crypto.subtle.importKey("raw",hex(env.DISCORD_PUBLIC_KEY),{name:"Ed25519"},false,["verify"]);return await crypto.subtle.verify("Ed25519",k,hex(s),new TextEncoder().encode(t+raw));}catch{return false;}}
async function api(endpoint,opts={}){const r=await fetch(endpoint,{...opts,signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error("API "+r.status);return r.json();}
function age(s){const a=new Date(s),b=new Date();let m=(b.getUTCFullYear()-a.getUTCFullYear())*12+b.getUTCMonth()-a.getUTCMonth();const at=n=>{const d=new Date(Date.UTC(a.getUTCFullYear(),a.getUTCMonth()+n,1));d.setUTCDate(Math.min(a.getUTCDate(),new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));return d;};if(at(m)>b)m--;m=Math.max(0,m);return Math.floor(m/12)+"y "+m%12+"m "+Math.max(0,Math.floor((b-at(m))/86400000))+"d";}
let emojis={},refresh=0;
async function getEmojis(env){if(!env.DISCORD_BOT_TOKEN||Date.now()<refresh)return;try{const d=await api("https://discord.com/api/v10/applications/"+APP+"/emojis",{headers:{Authorization:"Bot "+env.DISCORD_BOT_TOKEN,"User-Agent":"DiscordBot ("+SITE+", "+VERSION+")"}});emojis=Object.fromEntries((d.items||[]).map(x=>[x.name,"<"+(x.animated?"a":"")+":"+x.name+":"+x.id+">"]));refresh=Date.now()+3600000;}catch{refresh=Date.now()+60000;}}
const label=(id,t)=>(emojis[id]?emojis[id]+" ":"")+t;
const embed=(title,other={})=>({title,color:0x5865f2,footer:{text:"RoProfile v"+VERSION+" • Unofficial Roblox utility"},...other});
function buttonEmoji(key){const match=emojis[key]?.match(/^<(a?):([^:]+):(\d+)>$/);return match?{emoji:{id:match[3],name:match[2],animated:match[1]==="a"}}:{};}
const buttons=(...items)=>[{type:1,components:items.map(([label,url,key="Link"])=>({type:2,style:5,label,url,...buttonEmoji(key)}))}];
const websiteButtons=(lang="en")=>buttons([tr(lang,"Website"),SITE,"Website"],[tr(lang,"Calculators"),SITE+"tools/","Wallet"],[tr(lang,"Commands"),SITE+"commands/","Commands"],[tr(lang,"Terms"),SITE+"terms/","Terms"],[tr(lang,"Privacy"),SITE+"privacy/","Privacy"]);
const commandIcons={profile:"Profile",robux:"RobuxWhite",avatar:"Avatar",banner:"Banner",userid:"UserID",compare:"Compare",botinfo:"Bot",ping:"Ping",help:"Help"};
const errorMessage=(content,lang="en")=>({embeds:[embed(tr(lang,"Unable to complete request"),{color:0xef4444,description:label("Error",tr(lang,content))})]});
const rateMessage=(seconds,upstream=true,lang="en")=>({embeds:[embed(tr(lang,"Temporarily rate limited"),{color:0xf0b232,description:tr(lang,upstream?"Roblox is temporarily limiting requests.":"RoProfile is busy or you reached the request limit."),fields:[f(tr(lang,"Try again"),"<t:"+retryTimestamp(seconds)+":R>",false),f(tr(lang,"Status"),tr(lang,"Cooling down"),false)],footer:{text:"RoProfile • "+tr(lang,"Automatic rate limit protection")}})]});
const commands={...Object.fromEntries(explorerCommands.map(c=>[c.name,c.description])),profile:"View Roblox account information",robux:"Generate a simulated Robux report",avatar:"View a Roblox avatar",banner:"View a full body Roblox avatar",userid:"Find a Roblox user ID",compare:"Compare two Roblox accounts",botinfo:"View RoProfile information",ping:"Check RoProfile status",help:"View all RoProfile commands",...Object.fromEntries(Object.entries(definitions).map(([k,v])=>[k,v.description]))};
function fields(u,s,lang='en'){const t=s=>tr(lang,s);const meta=freshness(u,s);return [f(label("Profile",t("Display Name")),u.displayName),f(t("Username"),"@"+u.name),f(label("UserID",t("User ID")),"`"+u.id+"`"),f(label("Calendar",t("Join Date")),new Date(u.created).toLocaleDateString(lang,{dateStyle:"long",timeZone:"UTC"})),f(label("AccountAge",t("Account Age")),age(u.created)),f(t("Verification"),u.hasVerifiedBadge==null?t("Unavailable"):u.hasVerifiedBadge?label("Verified",t("Verified")):t("Not verified")),f(label("Connections",t("Connections")),fmt(s.connections)),f(label("Followers",t("Followers")),fmt(s.followers)),f(label("Following",t("Following")),fmt(s.following)),f(label("AccountStatus",t("Account Status")),u.isBanned==null?t("Unavailable"):u.isBanned?label("Error",t("Banned")):label("Success",t("Not banned"))),...(meta.stale||meta.partial?[f(t("Data freshness"),meta.stale?t("Cached data")+" • "+(meta.updatedAt||t("Unknown time"))+(meta.partial?" • "+t("Some fields unavailable"):""):t("Some fields temporarily unavailable"),false)]:[])];}
async function handle(i,e){const lang=localeOf(i.locale),t=s=>tr(lang,s);await getEmojis(e);const c=i.data.name,o=Object.fromEntries((i.data.options||[]).map(x=>[x.name,x.value]));
if(explorerNames.includes(c)){const d=compactResult(await explore(c,o.id,e),o.compact===true),icons={"Playing":"Players","Visits":"Visits","Favorites":"Star","Likes":"Like","Dislikes":"Dislike","Creator":"Developer","Owner":"Owner","Members":"Members","Created":"Created","Updated":"Updated","Price (Robux)":"RobuxWhite","Universe ID":"Universe","Root Place ID":"Place","Badge ID":"Badge","Bundle ID":"Bundle","Gamepass ID":"Gamepass","Recent average price (RAP)":"Statistics","Awarded":"Success","Win rate":"Chart","Item count":"Package"};return {embeds:[embed(c==="universe"?t(d.name):d.name,{url:d.url,description:d.description||undefined,fields:[...Object.entries(d.fields).map(([k,v])=>f(label(icons[k]||"Information",t(k)),v==null?t("Unavailable"):typeof v==="boolean"?v?t("Yes"):t("No"):typeof v==="number"&&k.endsWith("ID")?String(v):typeof v==="number"?fmt(v):v)),...(d.cache.stale||d.cache.partial?[f(t("Data freshness"),d.cache.stale?t("Cached data")+" • "+d.cache.updatedAt:t("Some fields temporarily unavailable"),false)]:[])],...(d.image?{thumbnail:{url:d.image}}:{})})],components:buttons([t("View on Roblox"),d.url,"ExternalLink"],[t("Web Explorer"),SITE+"explorer/"+c+"/","Explorer"])};}
if(c==="help")return {embeds:[embed(t("RoProfile — Command directory"),{description:label("Information",t("Explore public Roblox accounts in Discord or on the web.")),fields:[
f(label("Profile",t("Account tools")),["profile","userid","compare"].map(k=>label(commandIcons[k],"`/"+k+"` — "+t(commands[k]))).join("\n"),false),
f(label("Avatar",t("Avatars & entertainment")),["avatar","banner","robux"].map(k=>label(commandIcons[k],"`/"+k+"` — "+t(commands[k]))).join("\n"),false),
f(label("Explorer",t("Roblox Explorer")),explorerCommands.map(k=>"`/"+k.name+"` — "+t(k.description)).join("\n"),false),
f(label("Wallet",t("Calculators")),Object.entries(definitions).map(([k,v])=>"`/"+k+"` — "+t(v.title)).join("\n"),false),
f(label("Bot",t("Utility")),["botinfo","ping","help"].map(k=>label(commandIcons[k],"`/"+k+"` — "+t(commands[k]))).join("\n"),false)
]})],components:websiteButtons(lang)};
if(c==="botinfo")return {embeds:[embed(t("About RoProfile"),{description:label("Bot",t("An independent Roblox utility for Discord and the web.")),thumbnail:{url:SITE+"assets/logos/RoProfile_Logo.png"},fields:[
f(label("Developer",t("Version")),VERSION),f(label("Commands",t("Slash commands")),Object.keys(commands).length),f(label("Online",t("Status")),"Online"),
f(label("Statistics",t("Loaded app emojis")),Object.keys(emojis).length||"Unavailable"),f(label("Globe",t("Platforms")),"Discord & Web"),f(label("Privacy",t("Data")),"Public Roblox information"),
f(label("Information",t("Robux reports")),"User-entered fictional amounts, not real balances.",false)
]})],components:[...websiteButtons(lang),...buttons([t("Add to Discord"),"https://discord.com/oauth2/authorize?client_id="+APP,"Bot"])]};
if(c==="compare"){const users=await Promise.all([user(o.username,e),user(o.username2,e)]);const ss=await Promise.all(users.map(u=>stats(u.id,e)));return {embeds:users.map((u,j)=>embed(u.displayName+" (@"+u.name+")",{url:url(u.id),fields:fields(u,ss[j],lang),...(ss[j].avatar?{thumbnail:{url:ss[j].avatar}}:{})})),components:buttons([t("First profile"),url(users[0].id),"Profile"],[t("Second profile"),url(users[1].id),"Profile"])};}
if(!["profile","robux","avatar","banner","userid"].includes(c))return errorMessage(t("Unknown command. Use /help."),lang);
const u=await user(o.username,e),p=url(u.id);if(c==="userid")return {embeds:[embed(t("Roblox User ID"),{url:p,description:label("UserID","**@"+u.name+"**"),fields:[f(t("User ID"),"`"+u.id+"`",false)]})],components:buttons([t("View Roblox Profile"),p,"Profile"])};
if(c==="avatar"||c==="banner"){const imageResult=await thumbnail(u.id,c==="banner",e),image=imageResult.value;return {embeds:[embed(u.displayName+" — "+(c==="banner"?t("Full avatar"):t("Avatar")),{url:p,...(image?{image:{url:image}}:{description:t("Avatar unavailable.")}),...(imageResult.stale?{footer:{text:"RoProfile • Cached avatar • Updated "+new Date(imageResult.storedAt).toISOString()}}:{})})],components:buttons([t("View Roblox Profile"),p,"Profile"])};}
const s=await stats(u.id,e),ff=fields(u,s,lang);if(c==="robux"){if(!Number.isSafeInteger(o.amount)||o.amount<0||o.amount>999999999999)return errorMessage(t("Enter a whole fictional amount from 0 to 999,999,999,999."),lang);ff.push(f(label("Wallet",t("Simulated Robux Balance")),"**"+(emojis.RobuxWhite||"R$")+" "+fmt(o.amount)+"**",false));}else if(u.description)ff.push(f(t("About"),u.description.slice(0,980),false));
return {embeds:[embed(u.displayName+" (@"+u.name+")",{url:p,fields:ff,timestamp:new Date().toISOString(),...(s.avatar?{thumbnail:{url:s.avatar}}:{}),footer:{text:c==="robux"?"RoProfile • "+t("Fictional balance")+" • "+t("Not actual Robux"):"RoProfile v"+VERSION+" • "+t("Public Roblox data")}})],components:c==="robux"?[{type:1,components:[{type:2,style:1,label:t("Detailed"),...buttonEmoji("Statistics"),custom_id:"rp:balance:standard:"+(i.member?.user?.id||i.user?.id||"0")},{type:2,style:2,label:t("Compact"),...buttonEmoji("Wallet"),custom_id:"rp:balance:compact:"+(i.member?.user?.id||i.user?.id||"0")}]},...buttons([t("View Roblox Profile"),p,"Profile"])]:buttons([t("View Roblox Profile"),p,"Profile"])};}

// No new slash-command registration required: users switch presentation with
// buttons. The disclosure remains visible in BOTH styles.
function handleBalanceButton(i){const t=s=>tr(i.locale,s);
  const parts=(i.data?.custom_id||"").split(":");
  if(parts.length!==4||parts[0]!=="rp"||parts[1]!=="balance"||!["standard","compact"].includes(parts[2]))return {type:4,data:{...msg(t("Unknown control.")),flags:64}};
  const who=i.member?.user?.id||i.user?.id;
  if(!who||who!==parts[3])return {type:4,data:{...msg(t("Only the person who ran /robux can change this display.")),flags:64}};
  const original=i.message||{},embeds=original.embeds||[];
  if(embeds.length!==1)return {type:4,data:{...msg(t("This report can no longer be updated.")),flags:64}};
  const copy=JSON.parse(JSON.stringify(embeds[0]));
  const last=copy.fields?.[copy.fields.length-1];
  if(!last||!["en","uk","ru"].some(lang=>["Simulated Robux Balance","Fictional Robux"].some(k=>last.name.endsWith(tr(lang,k)))))return {type:4,data:{...msg(t("Report balance field missing.")),flags:64}};
  const icon=last.name.match(/^<a?:[^>]+>\s*/)?.[0]||"";
  last.name=icon+t(parts[2]==="compact"?"Fictional Robux":"Simulated Robux Balance");
  copy.footer={text:"RoProfile • "+t("Fictional balance")+" • "+t("Not actual Robux")};
  return {type:7,data:{embeds:[copy],components:(original.components||[]).map(row=>({type:row.type,components:row.components.map(b=>{const {id,...clean}=b;return clean.custom_id?.startsWith("rp:balance:")?{...clean,style:clean.custom_id.split(":")[2]===parts[2]?1:2}:clean;})})),allowed_mentions:{parse:[]}}};
}
async function complete(i,e){let d;try{d=await handle(i,e);}catch(err){console.error("command error",err?.message);d=err?.status===429?rateMessage(retrySeconds(err.retryAfter),true,i.locale):errorMessage(err?.status===400?"Enter a valid Roblox ID or matching link.":err?.status===404?"Roblox item not found.":err?.status===422?"This asset is not a Limited item.":err?.message==="User not found"?"No Roblox account found with that username.":err?.message==="Invalid Roblox username"?"Enter a valid Roblox username.":"Roblox data is temporarily unavailable. Try again later.",i.locale);}try{const r=await fetch("https://discord.com/api/v10/webhooks/"+i.application_id+"/"+i.token+"/messages/@original",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({...d,allowed_mentions:{parse:[]}})});if(!r.ok)console.error("Discord callback",r.status);}catch{console.error("Discord callback unavailable");}}
function boundedRequest(task,ms=30000){let timer;return Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Object.assign(new Error("Upstream deadline exceeded"),{status:504})),ms)})]).finally(()=>clearTimeout(timer));}
function cors(r){return {"Access-Control-Allow-Origin":[ORIGIN,"https://www.roprofile.fun","https://kirillmdev.github.io"].includes(r.headers.get("Origin"))?r.headers.get("Origin"):"null","Vary":"Origin","Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"Content-Type","X-Content-Type-Options":"nosniff","Cache-Control":"public, max-age=30"};}
async function lookup(r,e){const h=cors(r);try{const params=new URL(r.url).searchParams;const id=params.get("id");const u=id!==null?await userById(/^\d+$/.test(id)?Number(id):NaN,e):await user(params.get("username"),e),s=await stats(u.id,e);return Response.json({user:{id:u.id,username:u.name,displayName:u.displayName,created:u.created,verified:u.hasVerifiedBadge??null,description:u.description||"",banned:u.isBanned??null},stats:s,cache:freshness(u,s)},{headers:h});}catch(err){const bad=err?.status===400||["Invalid Roblox username","User not found"].includes(err?.message);return Response.json({error:bad?err.message:"Roblox API temporarily unavailable"},{status:bad?400:err?.status===404?404:err?.status===429?429:503,headers:{...h,"Cache-Control":"no-store",...(err?.status===429?{"Retry-After":String(retrySeconds(err.retryAfter))}:{})}});}}
export default {async fetch(r,e,ctx){const path=new URL(r.url).pathname;if(path==="/health"&&r.method==="GET")return Response.json({name:"RoProfile",version:VERSION,status:"online",integrations:{kv:!!e.ROPROFILE_CACHE,openCloudConfigured:!!e.ROBLOX_OPEN_CLOUD_API_KEY,rotunnelEnabled:e.ROTUNNEL_ENABLED==="true"}},{headers:{"Cache-Control":"no-store"}});
if(path==="/api/editor-activity"){
 const headers={...cors(r),"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Cache-Control":"no-store"};
 if(r.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(r.method==="POST"&&![ORIGIN,"https://www.roprofile.fun"].includes(r.headers.get("Origin")))return new Response(null,{status:403,headers});
 if(["GET","POST"].includes(r.method)){
  try{
   const result=await editorActivity(e,r,r.headers.get("CF-Connecting-IP"));
   if(result.ok&&r.method==="GET")headers["Cache-Control"]="public, max-age=300";
   for(const name of ["Content-Type","Retry-After"])if(result.headers.has(name))headers[name]=result.headers.get(name);
   return new Response(result.body,{status:result.status,headers});
  }catch{return new Response(null,{status:503,headers});}
 }
}
if(path==="/api/platform-stats"&&r.method==="OPTIONS")return new Response(null,{status:204,headers:cors(r)});
if(path==="/api/platform-stats"&&r.method==="GET"){const d=await publicPlatformStats(e);return Response.json(d||{error:"Statistics unavailable"},{status:d?200:503,headers:{...cors(r),"Cache-Control":d?"public, max-age=300":"no-store"}});}
if(path==="/api/platform-view"&&r.method==="OPTIONS")return new Response(null,{status:204,headers:{...cors(r),"Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"}});
if(path==="/api/platform-view"&&r.method==="POST"){const h={...cors(r),"Cache-Control":"no-store"};if(!["https://roprofile.fun","https://www.roprofile.fun"].includes(r.headers.get("Origin")))return new Response(null,{status:403,headers:h});const section=new URL(r.url).searchParams.get("section");if(!sections.includes(section))return new Response(null,{status:400,headers:h});const a=await admission(e,"page",r.headers.get("CF-Connecting-IP"),null,1,section);return new Response(null,{status:a.ok?204:429,headers:h});}
if(path==="/api/stats"&&r.method==="OPTIONS")return new Response(null,{status:204,headers:cors(r)});
if(path==="/api/stats"&&r.method==="GET"){const data=await installStats(e);return Response.json(data||{servers:null,userInstalls:null,updatedAt:null,approximate:true},{status:data?200:503,headers:{...cors(r),"Cache-Control":data?"public, max-age=300":"public, max-age=30"}});}
if(path==="/api/exchange-rates"&&r.method==="OPTIONS")return new Response(null,{status:204,headers:cors(r)});
if(path==="/api/exchange-rates"&&r.method==="GET"){
 const h={...cors(r),"Access-Control-Expose-Headers":"Retry-After"};
 if(new URL(r.url).search)return Response.json({error:"Unexpected parameters"},{status:400,headers:{...h,"Cache-Control":"no-store"}});
 const a=await admission(e,"web",r.headers.get("CF-Connecting-IP"),null,1);
 if(!a.ok)return Response.json({error:"Request limit reached"},{status:429,headers:{...h,"Retry-After":String(a.retry),"Cache-Control":"no-store"}});
 try{const data=await boundedRequest(exchangeRates(e),12000);return Response.json(data,{headers:{...h,"Cache-Control":data.cache.stale?"public, max-age=60":"public, max-age=900"}})}catch(err){const status=err.status===429?429:503;return Response.json({error:"Exchange rates unavailable"},{status,headers:{...h,"Cache-Control":"no-store",...(status===429?{"Retry-After":String(retrySeconds(err.retryAfter))}:{})}})}
}
if(path==="/api/exchange-history"&&r.method==="OPTIONS")return new Response(null,{status:204,headers:cors(r)});
if(path==="/api/exchange-history"&&r.method==="GET"){
 const h={...cors(r),"Access-Control-Expose-Headers":"Retry-After"};
 const q=new URL(r.url).searchParams,quote=q.get("currency"),days=q.get("days");
 if(q.size!==2||!CURRENCIES.includes(quote)||!["30","90","365"].includes(days))return Response.json({error:"Unexpected parameters"},{status:400,headers:{...h,"Cache-Control":"no-store"}});
 const a=await admission(e,"web",r.headers.get("CF-Connecting-IP"),null,1);
 if(!a.ok)return Response.json({error:"Request limit reached"},{status:429,headers:{...h,"Retry-After":String(a.retry),"Cache-Control":"no-store"}});
 try{const data=await boundedRequest(exchangeHistory(e,quote,Number(days)),12000);return Response.json(data,{headers:{...h,"Cache-Control":data.stale?"public, max-age=60":"public, max-age=900"}})}catch(err){const status=err.status===429?429:503;return Response.json({error:"Exchange history unavailable"},{status,headers:{...h,"Cache-Control":"no-store",...(status===429?{"Retry-After":String(retrySeconds(err.retryAfter))}:{})}})}
}
if(path==="/api/playground"&&r.method==="OPTIONS")return new Response(null,{status:204,headers:cors(r)});
if(path==="/api/playground"&&r.method==="GET"){
 const h={...cors(r),"Cache-Control":"no-store","Access-Control-Expose-Headers":"Retry-After"};
 const q=new URL(r.url).searchParams;
 if(!/^[a-z]+$/.test(q.get("endpoint")||"")||!/^\d{1,16}$/.test(q.get("id")||""))return Response.json({error:"Invalid endpoint or ID"},{status:400,headers:h});
 const a=await admission(e,"web",r.headers.get("CF-Connecting-IP"),null,2);
 if(!a.ok)return Response.json({error:"Request limit reached"},{status:429,headers:{...h,"Retry-After":String(a.retry)}});
 try{return Response.json(await boundedRequest(playground(q.get("endpoint"),q.get("id"),e)),{headers:h});}
 catch(err){const status=err.message==="Invalid endpoint or ID"?400:[400,403,404,429,504].includes(err.status)?err.status:503;return Response.json({error:status===400?"Invalid endpoint or ID":status===429?"Temporarily rate limited":"Roblox request unavailable"},{status,headers:{...h,...(status===429?{"Retry-After":String(retrySeconds(err.retryAfter))}:{})}});}
}
if(path==="/api/creator-store-images"&&r.method==="OPTIONS")return new Response(null,{status:204,headers:cors(r)});
if(path==="/api/creator-store-images"&&r.method==="GET"){
 const h={...cors(r),"Cache-Control":"no-store","Access-Control-Expose-Headers":"Retry-After"};
 const a=await admission(e,"web",r.headers.get("CF-Connecting-IP"),null,2);
 if(!a.ok)return Response.json({error:"Request limit reached"},{status:429,headers:{...h,"Retry-After":String(a.retry)}});
 try{return Response.json(await boundedRequest(creatorStoreImages(new URL(r.url).searchParams)),{headers:h});}
 catch(error){
  const status=[400,429,504].includes(error.status)?error.status:503;
  return Response.json({error:"Creator Store search unavailable"},{status,headers:{
   ...h,...(status===429?{"Retry-After":String(retrySeconds(error.retryAfter))}:{})
  }});
 }
}
if(path==="/api/asset-thumbnails"&&r.method==="OPTIONS")return new Response(null,{status:204,headers:cors(r)});
if(path==="/api/asset-thumbnails"&&r.method==="GET"){const h={...cors(r),"Access-Control-Expose-Headers":"Retry-After"};const a=await admission(e,"web",r.headers.get("CF-Connecting-IP"),null,1);if(!a.ok)return Response.json({error:"Request limit reached"},{status:429,headers:{...h,"Retry-After":String(a.retry),"Cache-Control":"no-store"}});try{return Response.json(await boundedRequest(assetThumbnails(new URL(r.url).searchParams,e)),{headers:h})}catch(err){const status=[400,429,504].includes(err.status)?err.status:503;return Response.json({error:status===400?"Invalid asset IDs":status===429?"Request limit reached":"Thumbnails unavailable"},{status,headers:{...h,"Cache-Control":"no-store",...(status===429?{"Retry-After":String(retrySeconds(err.retryAfter))}:{})}})}}
if(path==="/api/public-inventory"&&r.method==="OPTIONS")return new Response(null,{status:204,headers:{...cors(r),"Cache-Control":"no-store"}});
if(path==="/api/public-inventory"&&r.method==="GET"){const h={...cors(r),"Cache-Control":"no-store","Access-Control-Expose-Headers":"Retry-After"};const a=await admission(e,"web",r.headers.get("CF-Connecting-IP"),null,2);if(!a.ok)return Response.json({error:"Request limit reached"},{status:429,headers:{...h,"Retry-After":String(a.retry)}});try{return Response.json(await boundedRequest(publicInventory(new URL(r.url).searchParams,e)),{headers:h})}catch(err){const status=[400,401,403,404,429,504].includes(err.status)?err.status:503;return Response.json({error:status===401||status===403?"Inventory is private or unavailable to anonymous viewers.":status===400?"Invalid username, ID or page cursor.":status===404?"User or inventory not found.":status===429?"Request limit reached.":status===504?"Roblox inventory took too long to respond. Try again later.":"Inventory temporarily unavailable."},{status,headers:{...h,...(status===429?{"Retry-After":String(retrySeconds(err.retryAfter))}:{})}})}}
const candidate=path.startsWith("/api/")?path.slice(5):"";const kind=explorerNames.includes(candidate)?candidate:null;
if(kind&&r.method==="OPTIONS")return new Response(null,{status:204,headers:cors(r)});
if(kind&&r.method==="GET"){const h={...cors(r),"Access-Control-Expose-Headers":"Retry-After"};const a=await admission(e,"web",r.headers.get("CF-Connecting-IP"),null,2);if(!a.ok)return Response.json({error:"Request limit reached",retryAfter:a.retry},{status:429,headers:{...h,"Retry-After":String(a.retry),"Cache-Control":"no-store"}});try{const params=new URL(r.url).searchParams,universe=params.get("universeId");if(universe!==null&&(kind!=="game"||params.has("id")||!/^\d+$/.test(universe)))throw Object.assign(new Error("Invalid Universe ID"),{status:400});const data=await boundedRequest(explore(kind,universe??params.get("id"),e,{universe:universe!==null}));return Response.json(compactResult(data,params.get("compact")==="true"),{headers:h});}catch(err){const status=[400,404,422,429,504].includes(err.status)?err.status:503;const retry=status===429?retrySeconds(err.retryAfter):null;return Response.json({error:status===400?"Invalid ID or Roblox link":status===404?"Not found":status===422?"This asset is not a Limited item":status===429?"Temporarily rate limited":status===504?"Roblox data took too long to respond. Try again later.":"Roblox data temporarily unavailable",...(retry?{retryAfter:retry}:{})},{status,headers:{...h,"Cache-Control":"no-store",...(retry?{"Retry-After":String(retry)}:{})}});}}
if(path==="/api/profile"&&r.method==="OPTIONS")return new Response(null,{status:204,headers:cors(r)});
if(path==="/api/profile"&&r.method==="GET"){const a=await admission(e,"web",r.headers.get("CF-Connecting-IP"));if(!a.ok)return Response.json({error:"Too many requests or service busy. Try again later."},{status:429,headers:{...cors(r),"Retry-After":String(a.retry),"Cache-Control":"no-store"}});return lookup(r,e);}
if(path!=="/"||r.method!=="POST")return new Response("Not found",{status:404});
const raw=await r.text();if(!await verify(r,raw,e))return new Response("Invalid signature",{status:401});let i;try{i=JSON.parse(raw);}catch{return new Response("Invalid JSON",{status:400});}
if(i.type===1)return Response.json({type:1});if(i.type===3)return Response.json(handleBalanceButton(i));if(i.type===2){if(i.data?.type===1||i.data?.type==null){ctx.waitUntil(countDiscordCommand(e));}if(Object.hasOwn(definitions,i.data?.name)){try{const c=i.data.name,o=Object.fromEntries((i.data.options||[]).map(x=>[x.name,x.value])),result=calculate(c,o);return Response.json({type:4,data:{embeds:[embed(tr(i.locale,result.title),{fields:result.rows.map(([k,v])=>f(tr(i.locale,k),tr(i.locale,v))),description:tr(i.locale,result.note)})],components:buttons([tr(i.locale,"Web calculator"),SITE+"tools/"+c+"/","Wallet"]),allowed_mentions:{parse:[]}}});}catch(err){return Response.json({type:4,data:{...errorMessage(err.message,i.locale),flags:64}});}}if(i.data?.name==="ping")return Response.json({type:4,data:msg(label("Ping","Pong! RoProfile v"+VERSION+" is online."))});if(["profile","robux","avatar","banner","userid","compare",...explorerNames].includes(i.data?.name)){const a=await admission(e,"discord",i.member?.user?.id||i.user?.id,i.guild_id||null,i.data.name==="compare"||explorerNames.includes(i.data.name)?2:1);if(!a.ok)return Response.json({type:4,data:{...rateMessage(a.retry,false,i.locale),flags:64}});}ctx.waitUntil(complete(i,e));return Response.json({type:5});}return new Response("Unsupported interaction",{status:400});}};