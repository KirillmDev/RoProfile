// Public aggregate counts only; never return the raw Discord application object.
export function publicCounts(app,now=Date.now()){
 const count=x=>Number.isSafeInteger(x)&&x>=0?x:null;
 return {servers:count(app.approximate_guild_count),userInstalls:count(app.approximate_user_install_count),updatedAt:new Date(now).toISOString(),approximate:true};
}
export function createInstallStats({fetcher=(url,options)=>globalThis.fetch(url,options),clock=Date.now}={}){
 let entry=null,pending=null,nextAttempt=0;
 return async function get(env){
  if(entry&&clock()-Date.parse(entry.updatedAt)<900000)return entry;
  if(pending)return pending;
  if(!env.DISCORD_BOT_TOKEN){console.warn("discord_install_stats_missing_token");return entry;}
  if(clock()<nextAttempt)return entry;
  nextAttempt=clock()+60000;
  pending=(async()=>{
   let stage="kv_read";
   try{
    let saved=null;try{if(env.ROPROFILE_CACHE)saved=await env.ROPROFILE_CACHE.get("rp:discord-installs:v1","json");}catch{console.warn("discord_install_stats_kv_read_failed");}
    if(saved&&saved.approximate===true&&Number.isFinite(Date.parse(saved.updatedAt))&&clock()-Date.parse(saved.updatedAt)<86400000){
     entry={servers:Number.isSafeInteger(saved.servers)&&saved.servers>=0?saved.servers:null,userInstalls:Number.isSafeInteger(saved.userInstalls)&&saved.userInstalls>=0?saved.userInstalls:null,updatedAt:saved.updatedAt,approximate:true};
     if(clock()-Date.parse(entry.updatedAt)<900000)return entry;
    }
    stage="discord_fetch";
    const response=await fetcher("https://discord.com/api/v10/applications/@me",{headers:{Authorization:"Bot "+env.DISCORD_BOT_TOKEN,"User-Agent":"DiscordBot (https://roprofile.fun/, 2.0.0)"},redirect:"manual",signal:AbortSignal.timeout(5000)});
    if(response.status>=300&&response.status<400){console.warn("discord_install_stats_redirect",response.status);throw Error("Unexpected Discord redirect");}
    if(!response.ok){console.warn("discord_install_stats_http",response.status);throw Error("Discord HTTP");}
    stage="discord_json";
    const app=await response.json();
    if(app.id!=="1576901721110609971"){console.warn("discord_install_stats_application_mismatch");throw Error("Application mismatch");}
    stage="normalize";
    const fresh=publicCounts(app,clock());
    if(fresh.servers===null&&fresh.userInstalls===null){console.warn("discord_install_stats_counts_missing");throw Error("Counts unavailable");}
    entry=fresh;
    try{await env.ROPROFILE_CACHE?.put("rp:discord-installs:v1",JSON.stringify(entry),{expirationTtl:86400});}catch{}
    return entry;
   }catch(error){console.warn("discord_install_stats_unavailable",stage,error?.name==="TimeoutError"?"timeout":error?.name==="TypeError"?(/illegal invocation/i.test(error.message)?"illegal_invocation":"type_error"):"upstream");return entry&&clock()-Date.parse(entry.updatedAt)<86400000?entry:null;}
  })();
  try{return await pending;}finally{pending=null;}
 };
}
export const installStats=createInstallStats();
