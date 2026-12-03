import test from "node:test";
import assert from "node:assert/strict";
import status,{services,probe,monitor,updateSnapshot} from "../../status-worker/index.mjs";
const fetcher=async url=>url.includes("roprofile.fun/health")?Response.json({name:"RoProfile",status:"online"}):url.includes("users.roblox.com")?Response.json({id:1}):url.includes("discord.com")?Response.json({url:"wss://gateway.discord.gg"}):new Response("<title>RoProfile</title>");
test("scheduled monitoring writes a single snapshot; public reads never probe",async()=>{
 let data=null,writes=0,requests=0;
 const env={ROPROFILE_STATUS:{get:async()=>data,put:async(k,v)=>{writes++;data=JSON.parse(v)}}};
 const time=Date.parse("2026-12-03T00:00:00Z");
 await monitor(env,time,async u=>{requests++;return fetcher(u)});
 assert.equal(writes,1);assert.equal(requests,4);assert.equal(data.services.bot.state,"unmonitored");assert.equal(data.services.api.state,"operational");
 await monitor(env,time,fetcher);assert.equal(writes,1);
 const r=await status.fetch(new Request("https://status.roprofile.fun/api/status"),env);assert.equal((await r.json()).checkedAt,time);assert.equal(writes,1);
 const html=await (await status.fetch(new Request("https://status.roprofile.fun/"),env)).text();
 assert.match(html,/RoProfile Status/);assert.match(html,/90-day history/);
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];assert.doesNotThrow(()=>new Function(script));
});
test("unknown and rate limited checks are distinct from confirmed success",async()=>{
 const s=services.find(x=>x.id==="api");
 assert.equal((await probe(s,async()=>new Response(null,{status:429}))).state,"degraded");
 assert.equal((await probe(s,async()=>Response.json({wrong:true}))).state,"unknown");
 assert.equal((await probe(s,async()=>new Response(null,{status:503}))).state,"outage");
});
test("history expires after 90 calendar days and no data is fabricated",()=>{
 const time=Date.parse("2026-12-03T00:00:00Z"),old={services:{api:{state:"operational",history:{"2026-08-01":{operational:1,degraded:0,outage:0}}}}};
 const d=updateSnapshot(old,{api:{state:"outage",ms:null}},time);
 assert.deepEqual(Object.keys(d.services.api.history),["2026-12-03"]);assert.equal(d.services.api.history["2026-12-03"].outage,1);
 assert.equal(d.incidents.length,1);assert.deepEqual(d.services.bot.history,{});
});

test("served browser script executes initial render without server-side helpers",async()=>{
 const html=await (await status.fetch(new Request("https://status.roprofile.fun/"),{})).text();
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 const node=()=>({children:[],dataset:{},textContent:"",append(...v){this.children.push(...v)},replaceChildren(){this.children=[]}});
 const nodes=new Map(),document={documentElement:{},getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},createElement:node,querySelectorAll(){return []}};
 new Function("document","localStorage","navigator","fetch","setInterval",script)(document,{getItem:()=>null},{language:"en"},async()=>Response.json({checkedAt:null,services:{},incidents:[]}),()=>{});
 assert.equal(nodes.get("rows").children.length,services.length);
 assert.equal(nodes.get("changes").children.length,1);
});
