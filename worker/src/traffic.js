// Shared admission control; no raw IPs or user IDs are persisted.
export function createLimiter(clock=Date.now){
 const buckets=new Map();
 return function admit({lane,actor,guild,cost=1}){
  const now=clock(),minute=Math.floor(now/60000),day=Math.floor(now/86400000);
  for(const [k,v] of buckets)if(v.expires<=now)buckets.delete(k);
  if(!["web","discord"].includes(lane)||!actor||actor.length>128||![1,2].includes(cost))return {ok:false,retry:60};
  const rules=[["actor:"+lane+":"+actor, lane==="web"?8:5,minute,60000,cost],["lane:"+lane,lane==="web"?30:60,minute,60000,cost],["daily:"+lane,lane==="web"?1000:2500,day,86400000,cost]];
  if(lane==="discord"&&guild)rules.push(["guild:"+guild,25,minute,60000,cost]);
  for(const [key,max,window,period,units] of rules){const b=buckets.get(key);if((b?.count||0)+units>max)return {ok:false,retry:Math.max(1,Math.ceil(((window+1)*period-now)/1000))};}
  if(buckets.size>=10000)return {ok:false,retry:60};
  for(const [key,max,window,period,units] of rules){const b=buckets.get(key);buckets.set(key,{count:(b?.count||0)+units,expires:(window+1)*period});}
  return {ok:true};
 };
}
export class TrafficGuard {
 constructor(){this.admit=createLimiter();}
 async fetch(request){try{return Response.json(this.admit(await request.json()));}catch{return Response.json({ok:false,retry:60},{status:400});}}
}
const local=createLimiter();
export async function admission(env,lane,actor,guild=null,cost=1){
 if(!actor)return {ok:false,retry:60};
 // Local rejection before cross-region RPC protects the coordinator from repetitive traffic.
 const input={lane,actor,guild,cost}, preliminary=local(input);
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
