import {activitySnapshot,initActivity,pruneActivity,recordActivity,validActivity} from "./editor-activity.js";
import {initStats,recordStat,snapshot,sections} from "./platform-stats.js";
// Shared admission control; no raw IPs or user IDs are persisted.
export function createLimiter(clock=Date.now){
 const buckets=new Map();
 return function admit({lane,actor,guild,cost=1}){
  const now=clock(),minute=Math.floor(now/60000),day=Math.floor(now/86400000);
  for(const [k,v] of buckets)if(v.expires<=now)buckets.delete(k);
  if(!["web","discord","page","editor"].includes(lane)||!actor||actor.length>128||![1,2].includes(cost))return {ok:false,retry:60};
  const rules=[["actor:"+lane+":"+actor, lane==="editor"?2:lane==="page"?12:lane==="web"?8:5,minute,60000,cost],["lane:"+lane,lane==="editor"?35:lane==="page"?90:lane==="web"?30:60,minute,60000,cost],["daily:"+lane,lane==="editor"?2500:lane==="page"?3000:lane==="web"?1000:2500,day,86400000,cost]];
  if(lane==="editor")rules.push(["actor-daily:editor:"+actor,60,day,86400000,cost]);
  if(lane==="discord"&&guild)rules.push(["guild:"+guild,25,minute,60000,cost]);
  for(const [key,max,window,period,units] of rules){const b=buckets.get(key);if((b?.count||0)+units>max)return {ok:false,retry:Math.max(1,Math.ceil(((window+1)*period-now)/1000))};}
  if(buckets.size>=10000)return {ok:false,retry:60};
  for(const [key,max,window,period,units] of rules){const b=buckets.get(key);buckets.set(key,{count:(b?.count||0)+units,expires:(window+1)*period});}
  return {ok:true};
 };
}
export class TrafficGuard {
 constructor(state){this.admit=createLimiter();this.sql=state?.storage?.sql;this.statsReady=false;this.lastCleanup="";this.storage=state?.storage;this.activityReady=false;this.activityCleanup=-1;}
 ensureStats(){if(!this.sql)throw Error("Storage unavailable");if(!this.statsReady){initStats(this.sql);this.statsReady=true;}}
 ensureActivity(){
  if(!this.activityReady){initActivity(this.sql);this.activityReady=true;}
 }
 async fetch(request){
  const path=new URL(request.url).pathname;
  if(path==="/editor-activity"){
   try{
    this.ensureActivity();
    if(request.method==="GET")return Response.json(activitySnapshot(this.sql));
    const {actor,batch}=await request.json();
    if(!validActivity(batch))return new Response(null,{status:400});
    const limit=this.admit({lane:"editor",actor});
    if(!limit.ok)return new Response(null,{status:429,headers:{"Retry-After":String(limit.retry)}});
    const now=Date.now(),hour=Math.floor(now/3600000);
    if(this.activityCleanup!==hour){pruneActivity(this.sql,now);this.activityCleanup=hour;}
    recordActivity(this.storage,batch,now);
    return new Response(null,{status:204});
   }catch{return new Response(null,{status:503});}
  }
  try{if(new URL(request.url).pathname==="/public-stats"&&request.method==="GET"){this.ensureStats();return Response.json(snapshot(this.sql));}if(new URL(request.url).pathname==="/discord-command"&&request.method==="POST"){this.ensureStats();recordStat(this.sql,"discordCommands");return new Response(null,{status:204});}const input=await request.json();if(input.lane==="page"&&!sections.includes(input.section))return Response.json({ok:false,retry:60},{status:400});const result=this.admit(input);if(result.ok){try{this.ensureStats();const day=new Date().toISOString().slice(0,10);if(this.lastCleanup!==day){snapshot(this.sql);this.lastCleanup=day;}recordStat(this.sql,input.lane==="page"?"page:"+input.section:input.lane);}catch{console.warn("platform_stats_write_unavailable");}}return Response.json(result);}catch{return Response.json({ok:false,retry:60},{status:400});}}
}
const local=createLimiter();
export async function admission(env,lane,actor,guild=null,cost=1,section=null){
 if(!actor)return {ok:false,retry:60};
 // Local rejection before cross-region RPC protects the coordinator from repetitive traffic.
 const input={lane,actor,guild,cost,section}, preliminary=local(input);
 if(!preliminary.ok)return preliminary;
 if(!env.TRAFFIC_GUARD){console.warn("traffic_guard_unbound");return {ok:false,retry:30};}
 try{
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(lane+":"+actor));
 const hashed=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
 const stub=env.TRAFFIC_GUARD.get(env.TRAFFIC_GUARD.idFromName("global-v1"));
 const result=await stub.fetch("https://guard.internal/admit",{method:"POST",body:JSON.stringify({...input,actor:hashed})});
 if(!result.ok)throw Error("guard unavailable");
 return await result.json();
 }catch{console.warn("traffic_guard_unavailable");return {ok:false,retry:30};}
}

let editorSnapshot=null,editorSnapshotPending=null;
async function readEditorActivity(stub){
 if(editorSnapshot&&Date.now()-editorSnapshot.updatedAt<300000)return Response.json(editorSnapshot);
 if(!editorSnapshotPending){
  editorSnapshotPending=(async()=>{
   const response=await stub.fetch("https://guard.internal/editor-activity");
   if(!response.ok)throw Error("Editor activity unavailable");
   editorSnapshot=await response.json();
   return editorSnapshot;
  })().finally(()=>{editorSnapshotPending=null;});
 }
 return Response.json(await editorSnapshotPending);
}
export async function editorActivity(env,request,actor){
 const stub=env.TRAFFIC_GUARD.get(env.TRAFFIC_GUARD.idFromName("global-v1"));
 if(request.method==="GET")return readEditorActivity(stub);
 const preliminary=local({lane:"editor",actor});
 if(!preliminary.ok)return new Response(null,{status:429,headers:{"Retry-After":String(preliminary.retry)}});
 const reader=request.body?.getReader();
 if(!reader)return new Response(null,{status:400});
 const buffer=new Uint8Array(256);
 let offset=0;
 while(true){
  const {done,value}=await reader.read();
  if(done)break;
  if(offset+value.length>buffer.length){await reader.cancel();return new Response(null,{status:413});}
  buffer.set(value,offset);offset+=value.length;
 }
 let batch;
 try{batch=JSON.parse(new TextDecoder().decode(buffer.subarray(0,offset)));}catch{return new Response(null,{status:400});}
 if(!validActivity(batch))return new Response(null,{status:400});
 const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("editor:"+actor));
 const hashed=Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,"0")).join("");
 return stub.fetch("https://guard.internal/editor-activity",{method:"POST",body:JSON.stringify({actor:hashed,batch})});
}
