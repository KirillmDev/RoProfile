import {user,thumbnail,stats,freshness} from "./roblox.js";
// RoProfile v1.7.0 Cloudflare backend. Secrets stay in Cloudflare, never in GitHub.
const VERSION="1.7.1", SITE="https://roprofile.fun/", ORIGIN="https://roprofile.fun", APP="1576901721110609971";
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
const websiteButtons=()=>buttons(["Website",SITE,"Website"],["Commands",SITE+"commands/","Commands"],["Terms",SITE+"terms/","Terms"],["Privacy",SITE+"privacy/","Privacy"]);
const commandIcons={profile:"Profile",robux:"RobuxWhite",avatar:"Avatar",banner:"Banner",userid:"UserID",compare:"Compare",botinfo:"Bot",ping:"Ping",help:"Help"};
const errorMessage=(content)=>({embeds:[embed("Unable to complete request",{color:0xef4444,description:label("Error",content)})]});
const commands={profile:"View Roblox account information",robux:"Generate a simulated Robux report",avatar:"View a Roblox avatar",banner:"View a full body Roblox avatar",userid:"Find a Roblox user ID",compare:"Compare two Roblox accounts",botinfo:"View RoProfile information",ping:"Check RoProfile status",help:"View all RoProfile commands"};
function fields(u,s){const meta=freshness(u,s);return [f(label("Profile","Display Name"),u.displayName),f("Username","@"+u.name),f(label("UserID","User ID"),"`"+u.id+"`"),f(label("Calendar","Join Date"),new Date(u.created).toLocaleDateString("en-US",{dateStyle:"long",timeZone:"UTC"})),f(label("AccountAge","Account Age"),age(u.created)),f("Verification",u.hasVerifiedBadge?label("Verified","Verified"):"Not verified"),f(label("Connections","Connections"),fmt(s.connections)),f(label("Followers","Followers"),fmt(s.followers)),f(label("Following","Following"),fmt(s.following)),f(label("AccountStatus","Account Status"),u.isBanned?label("Error","Banned"):label("Success","Not banned")),...(meta.stale||meta.partial?[f("Data freshness",meta.stale?"Cached data • "+(meta.updatedAt||"Unknown time")+(meta.partial?" • Some fields unavailable":""):"Some fields temporarily unavailable",false)]:[])];}
async function handle(i,e){await getEmojis(e);const c=i.data.name,o=Object.fromEntries((i.data.options||[]).map(x=>[x.name,x.value]));
if(c==="help")return {embeds:[embed("RoProfile — Command directory",{description:label("Information","Explore public Roblox accounts in Discord or on the web."),fields:[
f(label("Profile","Account tools"),["profile","userid","compare"].map(k=>label(commandIcons[k],"`/"+k+"` — "+commands[k])).join("\n"),false),
f(label("Avatar","Avatars & entertainment"),["avatar","banner","robux"].map(k=>label(commandIcons[k],"`/"+k+"` — "+commands[k])).join("\n"),false),
f(label("Bot","Utility"),["botinfo","ping","help"].map(k=>label(commandIcons[k],"`/"+k+"` — "+commands[k])).join("\n"),false)
]})],components:websiteButtons()};
if(c==="botinfo")return {embeds:[embed("About RoProfile",{description:label("Bot","An independent Roblox utility for Discord and the web."),thumbnail:{url:SITE+"assets/RoProfile_Logo.png"},fields:[
f(label("Developer","Version"),VERSION),f(label("Commands","Slash commands"),Object.keys(commands).length),f(label("Online","Status"),"Online"),
f(label("Statistics","Loaded app emojis"),Object.keys(emojis).length||"Unavailable"),f(label("Globe","Platforms"),"Discord & Web"),f(label("Privacy","Data"),"Public Roblox information"),
f(label("Information","Robux reports"),"User-entered fictional amounts, not real balances.",false)
]})],components:[...websiteButtons(),...buttons(["Add to Discord","https://discord.com/oauth2/authorize?client_id="+APP,"Bot"])]};
if(c==="compare"){const users=await Promise.all([user(o.username,e),user(o.username2,e)]);const ss=await Promise.all(users.map(u=>stats(u.id,e)));return {embeds:users.map((u,j)=>embed(u.displayName+" (@"+u.name+")",{url:url(u.id),fields:fields(u,ss[j]),...(ss[j].avatar?{thumbnail:{url:ss[j].avatar}}:{})})),components:buttons(["First profile",url(users[0].id),"Profile"],["Second profile",url(users[1].id),"Profile"])};}
if(!["profile","robux","avatar","banner","userid"].includes(c))return errorMessage("Unknown command. Use /help.");
const u=await user(o.username,e),p=url(u.id);if(c==="userid")return {embeds:[embed("Roblox User ID",{url:p,description:label("UserID","**@"+u.name+"**"),fields:[f("User ID","`"+u.id+"`",false)]})],components:buttons(["View Roblox Profile",p,"Profile"])};
if(c==="avatar"||c==="banner"){const imageResult=await thumbnail(u.id,c==="banner",e),image=imageResult.value;return {embeds:[embed(u.displayName+" — "+(c==="banner"?"Full avatar":"Avatar"),{url:p,...(image?{image:{url:image}}:{description:"Avatar unavailable."}),...(imageResult.stale?{footer:{text:"RoProfile • Cached avatar • Updated "+new Date(imageResult.storedAt).toISOString()}}:{})})],components:buttons(["View Roblox Profile",p,"Profile"])};}
const s=await stats(u.id,e),ff=fields(u,s);if(c==="robux"){if(!Number.isSafeInteger(o.amount)||o.amount<0||o.amount>999999999999)return errorMessage("Enter a whole fictional amount from 0 to 999,999,999,999.");ff.push(f(label("Wallet","Simulated Robux Balance"),"**"+(emojis.RobuxWhite||"R$")+" "+fmt(o.amount)+"**",false));}else if(u.description)ff.push(f("About",u.description.slice(0,980),false));
return {embeds:[embed(u.displayName+" (@"+u.name+")",{url:p,fields:ff,timestamp:new Date().toISOString(),...(s.avatar?{thumbnail:{url:s.avatar}}:{}),footer:{text:c==="robux"?"RoProfile • Fictional balance • Not actual Robux":"RoProfile v"+VERSION+" • Public Roblox data"}})],components:c==="robux"?[{type:1,components:[{type:2,style:1,label:"Detailed",...buttonEmoji("Statistics"),custom_id:"rp:balance:standard:"+(i.member?.user?.id||i.user?.id||"0")},{type:2,style:2,label:"Compact",...buttonEmoji("Wallet"),custom_id:"rp:balance:compact:"+(i.member?.user?.id||i.user?.id||"0")}]},...buttons(["View Roblox Profile",p,"Profile"])]:buttons(["View Roblox Profile",p,"Profile"])};}

// No new slash-command registration required: users switch presentation with
// buttons. The disclosure remains visible in BOTH styles.
function handleBalanceButton(i){
  const parts=(i.data?.custom_id||"").split(":");
  if(parts.length!==4||parts[0]!=="rp"||parts[1]!=="balance"||!["standard","compact"].includes(parts[2]))return {type:4,data:{...msg("Unknown control."),flags:64}};
  const who=i.member?.user?.id||i.user?.id;
  if(!who||who!==parts[3])return {type:4,data:{...msg("Only the person who ran /robux can change this display."),flags:64}};
  const original=i.message||{},embeds=original.embeds||[];
  if(embeds.length!==1)return {type:4,data:{...msg("This report can no longer be updated."),flags:64}};
  const copy=JSON.parse(JSON.stringify(embeds[0]));
  const last=copy.fields?.[copy.fields.length-1];
  if(!last||!/(Robux Balance|Fictional Robux)/i.test(last.name))return {type:4,data:{...msg("Report balance field missing."),flags:64}};
  const icon=last.name.match(/^<a?:[^>]+>\s*/)?.[0]||"";
  last.name=icon+(parts[2]==="compact"?"Fictional Robux":"Simulated Robux Balance");
  copy.footer={text:"RoProfile • Fictional balance • Not actual Robux"};
  return {type:7,data:{embeds:[copy],components:(original.components||[]).map(row=>({type:row.type,components:row.components.map(b=>{const {id,...clean}=b;return clean.custom_id?.startsWith("rp:balance:")?{...clean,style:clean.custom_id.split(":")[2]===parts[2]?1:2}:clean;})})),allowed_mentions:{parse:[]}}};
}
async function complete(i,e){let d;try{d=await handle(i,e);}catch(err){console.error("command error",err?.message);d=errorMessage(err?.message==="User not found"?"No Roblox account found with that username.":err?.message==="Invalid Roblox username"?"Enter a valid Roblox username.":err?.message==="API 429"?"Roblox is rate limiting requests. Try again shortly.":"Roblox data is temporarily unavailable. Try again later.");}try{const r=await fetch("https://discord.com/api/v10/webhooks/"+i.application_id+"/"+i.token+"/messages/@original",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({...d,allowed_mentions:{parse:[]}})});if(!r.ok)console.error("Discord callback",r.status);}catch{console.error("Discord callback unavailable");}}
function cors(r){return {"Access-Control-Allow-Origin":[ORIGIN,"https://www.roprofile.fun","https://kirillmdev.github.io"].includes(r.headers.get("Origin"))?r.headers.get("Origin"):"null","Vary":"Origin","Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"Content-Type","X-Content-Type-Options":"nosniff","Cache-Control":"public, max-age=30"};}
const webLimits=new Map();
function webAllowed(r){const now=Date.now(),ip=r.headers.get("CF-Connecting-IP");if(!ip)return true;for(const [k,v] of webLimits){if(v.until<=now)webLimits.delete(k);}let v=webLimits.get(ip);if(!v){if(webLimits.size>=2048)return false;v={count:0,until:now+60000};webLimits.set(ip,v);}return ++v.count<=30;}
async function lookup(r,e){const h=cors(r);try{const u=await user(new URL(r.url).searchParams.get("username"),e),s=await stats(u.id,e);return Response.json({user:{id:u.id,username:u.name,displayName:u.displayName,created:u.created,verified:!!u.hasVerifiedBadge,description:u.description||"",banned:!!u.isBanned},stats:s,cache:freshness(u,s)},{headers:h});}catch(err){const bad=["Invalid Roblox username","User not found"].includes(err?.message);return Response.json({error:bad?err.message:"Roblox API temporarily unavailable"},{status:bad?400:err?.status===429?429:503,headers:{...h,"Cache-Control":"no-store",...(err?.status===429?{"Retry-After":String(Math.max(1,Math.ceil((err.retryAfter||5000)/1000)))}:{})}});}}
export default {async fetch(r,e,ctx){const path=new URL(r.url).pathname;if(path==="/health"&&r.method==="GET")return Response.json({name:"RoProfile",version:VERSION,status:"online",integrations:{kv:!!e.ROPROFILE_CACHE,openCloudConfigured:!!e.ROBLOX_OPEN_CLOUD_API_KEY}},{headers:{"Cache-Control":"no-store"}});
if(path==="/api/profile"&&r.method==="OPTIONS")return new Response(null,{status:204,headers:cors(r)});
if(path==="/api/profile"&&r.method==="GET"){if(!webAllowed(r))return Response.json({error:"Too many requests. Try again in a minute."},{status:429,headers:{...cors(r),"Retry-After":"60","Cache-Control":"no-store"}});return lookup(r,e);}
if(path!=="/"||r.method!=="POST")return new Response("Not found",{status:404});
const raw=await r.text();if(!await verify(r,raw,e))return new Response("Invalid signature",{status:401});let i;try{i=JSON.parse(raw);}catch{return new Response("Invalid JSON",{status:400});}
if(i.type===1)return Response.json({type:1});if(i.type===3)return Response.json(handleBalanceButton(i));if(i.type===2){if(i.data?.name==="ping")return Response.json({type:4,data:msg(label("Ping","Pong! RoProfile v"+VERSION+" is online."))});ctx.waitUntil(complete(i,e));return Response.json({type:5});}return new Response("Unsupported interaction",{status:400});}};