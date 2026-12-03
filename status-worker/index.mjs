// RoProfile Status 1.0 — standalone Cloudflare Worker.
const KEY="snapshot:v1", DAY=86400000;
export const services=[
 {id:"website",name:"RoProfile Website",url:"https://roprofile.fun/"},
 {id:"api",name:"RoProfile API",url:"https://api.roprofile.fun/health"},
 {id:"roblox",name:"Roblox Public API",url:"https://users.roblox.com/v1/users/1"},
 {id:"discord",name:"Discord API",url:"https://discord.com/api/v10/gateway"},
 {id:"bot",name:"RoProfile Discord Bot"},
 {id:"oauth",name:"Roblox OAuth"},
 {id:"database",name:"Supabase Database"},
 {id:"provider",name:"RoTunnel Provider"}
];
export async function probe(service,fetcher=fetch){
 if(!service.url)return {state:"unmonitored",ms:null};
 const started=Date.now();
 try{
  const r=await fetcher(service.url,{method:"GET",redirect:"follow",signal:AbortSignal.timeout(8000),headers:{"Accept":service.id==="website"?"text/html":"application/json"}});
  const ms=Date.now()-started;
  if(r.status===429){await r.body?.cancel();return {state:"degraded",ms}}
  if(!r.ok){await r.body?.cancel();return {state:r.status>=500?"outage":"unknown",ms}}
  let valid=false;
  if(service.id==="website"){const html=await r.text();valid=html.includes("RoProfile");}
  else{const d=await r.json();valid=service.id==="api"?d.name==="RoProfile"&&d.status==="online":service.id==="roblox"?d.id===1:service.id==="discord"?typeof d.url==="string"&&d.url.startsWith("wss://"):false;}
  return {state:valid?(ms>=4000?"degraded":"operational"):"unknown",ms};
 }catch{return {state:"outage",ms:null}}
}
export function updateSnapshot(previous,results,time){
 const day=new Date(time).toISOString().slice(0,10),cutoff=new Date(time-89*DAY).toISOString().slice(0,10);
 const snapshot={version:1,checkedAt:time,services:{},incidents:Array.isArray(previous?.incidents)?previous.incidents.slice(-39):[]};
 for(const service of services){
  const old=previous?.services?.[service.id],current=results[service.id]??{state:"unknown",ms:null};
  const history=Object.fromEntries(Object.entries(old?.history??{}).filter(([k])=>k>=cutoff&&k<=day));
  if(service.url&&["operational","degraded","outage"].includes(current.state)){
   const row=history[day]??{operational:0,degraded:0,outage:0};
   row[current.state]++;history[day]=row;
  }
  if(old&&["operational","degraded","outage"].includes(old.state)&&["operational","degraded","outage"].includes(current.state)&&old.state!==current.state&&(old.state!=="operational"||current.state!=="operational"))
   snapshot.incidents.push({service:service.id,from:old.state,to:current.state,time});
  snapshot.services[service.id]={...current,history};
 }
 snapshot.incidents=snapshot.incidents.filter(x=>x.time>=time-90*DAY).slice(-40);
 return snapshot;
}
export async function monitor(env,time=Date.now(),fetcher=fetch){
 const previous=await env.ROPROFILE_STATUS.get(KEY,"json");
 // Duplicate scheduled invocations do not double-count a time slot.
 if(previous?.checkedAt>=time)return previous;
 const pairs=await Promise.all(services.map(async s=>[s.id,await probe(s,fetcher)]));
 const next=updateSnapshot(previous,Object.fromEntries(pairs),time);
 await env.ROPROFILE_STATUS.put(KEY,JSON.stringify(next));return next;
}
const labels={
 en:{title:"RoProfile Status",operational:"Operational",degraded:"Degraded performance",outage:"Probe failed",unknown:"No current data",unmonitored:"Not monitored",all:"All monitored services operational",issue:"Some monitored services have issues",waiting:"Monitoring data unavailable",history:"90-day history",ago:"90 days ago",today:"Today",incidents:"Recent status changes",none:"No recorded changes",updated:"Last check",note:"Checks every 5 minutes. Availability is based on successful recorded probes, not continuous or worldwide uptime. Gray means no data. Bot, OAuth, database and provider are not independently monitored yet.",stale:"Monitoring data is older than 15 minutes.",back:"RoProfile",uptime:"Probe success",refresh:"Refresh",service:"Service"},
 uk:{title:"Статус RoProfile",operational:"Працює",degraded:"Погіршена робота",outage:"Перевірка не пройшла",unknown:"Немає актуальних даних",unmonitored:"Не відстежується",all:"Усі відстежувані сервіси працюють",issue:"Проблеми з відстежуваними сервісами",waiting:"Дані моніторингу недоступні",history:"Історія за 90 днів",ago:"90 днів тому",today:"Сьогодні",incidents:"Останні зміни статусу",none:"Змін не зафіксовано",updated:"Остання перевірка",note:"Перевірки кожні 5 хвилин. Доступність ґрунтується на успішних зафіксованих перевірках, а не безперервній глобальній роботі. Сірий — немає даних. Бот, OAuth, база та провайдер поки не перевіряються окремо.",stale:"Дані моніторингу старші за 15 хвилин.",back:"RoProfile",uptime:"Успішні перевірки",refresh:"Оновити",service:"Сервіс"},
 ru:{title:"Статус RoProfile",operational:"Работает",degraded:"Снижена производительность",outage:"Проверка не пройдена",unknown:"Нет актуальных данных",unmonitored:"Не отслеживается",all:"Все отслеживаемые сервисы работают",issue:"У отслеживаемых сервисов есть проблемы",waiting:"Данные мониторинга недоступны",history:"История за 90 дней",ago:"90 дней назад",today:"Сегодня",incidents:"Последние изменения статуса",none:"Изменений не зафиксировано",updated:"Последняя проверка",note:"Проверки каждые 5 минут. Доступность основана на успешных зафиксированных проверках, а не непрерывной глобальной работе. Серый — нет данных. Бот, OAuth, база и провайдер пока не проверяются отдельно.",stale:"Данные мониторинга старше 15 минут.",back:"RoProfile",uptime:"Успешные проверки",refresh:"Обновить",service:"Сервис"}
};
// Keep browser code as a literal: Wrangler/esbuild must not inject server-side helpers into it.
const BROWSER_SOURCE="function browser(){\n const $=id=>document.getElementById(id),make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};\n let lang=\"en\",data=null;\n try{lang=localStorage.getItem(\"rp-status-language\")||navigator.language.slice(0,2)}catch{}\n if(!Object.hasOwn(labels,lang))lang=\"en\";$(\"language\").value=lang;\n const tr=k=>labels[lang][k]||k, day=86400000;\n function render(){\n  document.documentElement.lang=lang;document.title=tr(\"title\");for(const n of document.querySelectorAll(\"[data-t]\"))n.textContent=tr(n.dataset.t);\n  const stale=!data?.checkedAt||Date.now()-data.checkedAt>900000;\n  const active=services.filter(s=>s.url).map(s=>data?.services?.[s.id]?.state||\"unknown\");\n  const overall=stale||active.includes(\"unknown\")?\"waiting\":active.every(x=>x===\"operational\")?\"all\":\"issue\";\n  $(\"overall\").textContent=tr(overall);$(\"overall\").dataset.state=overall===\"all\"?\"operational\":overall===\"issue\"?\"degraded\":\"unknown\";\n  $(\"updated\").textContent=data?.checkedAt?tr(\"updated\")+\": \"+new Date(data.checkedAt).toLocaleString(lang):tr(\"waiting\");\n  $(\"stale\").textContent=stale&&data?.checkedAt?tr(\"stale\"):\"\";\n  $(\"rows\").replaceChildren();\n  for(const s of services){\n   const d=data?.services?.[s.id],state=!s.url?\"unmonitored\":stale?\"unknown\":d?.state||\"unknown\",row=make(\"section\",null,\"service\"),head=make(\"div\",null,\"service-head\");\n   const name=make(\"strong\",s.name),right=make(\"span\",tr(state),\"state\");right.dataset.state=state;head.append(name,right);row.append(head);\n   if(s.url){const h=d?.history||{},bar=make(\"div\",null,\"bars\");let total=0,ok=0;\n    for(let i=89;i>=0;i--){const date=new Date(Date.now()-i*day).toISOString().slice(0,10),v=h[date],n=v?v.operational+v.degraded+v.outage:0;total+=n;ok+=v?v.operational+v.degraded:0;const b=make(\"span\");b.dataset.state=!n?\"unknown\":v.outage?\"outage\":v.degraded?\"degraded\":\"operational\";b.title=date+\" · \"+(n?tr(\"uptime\")+\": \"+(100*(v.operational+v.degraded)/n).toFixed(2)+\"% (\"+n+\")\":tr(\"unknown\"));bar.append(b)}\n    const foot=make(\"div\",null,\"foot\");foot.append(make(\"span\",tr(\"ago\")),make(\"span\",total?tr(\"uptime\")+\": \"+(100*ok/total).toFixed(2)+\"%\":tr(\"unknown\")),make(\"span\",tr(\"today\")));row.append(bar,foot);\n   }\n   if(!stale&&Number.isFinite(d?.ms))row.append(make(\"small\",d.ms+\" ms\"));\n   $(\"rows\").append(row);\n  }\n  $(\"changes\").replaceChildren();\n  for(const e of [...(data?.incidents||[])].reverse().slice(0,10)){const s=services.find(s=>s.id===e.service);if(s)$(\"changes\").append(make(\"div\",s.name+\" · \"+tr(e.from)+\" → \"+tr(e.to)+\" · \"+new Date(e.time).toLocaleString(lang),\"change\"))}\n  if(!$(\"changes\").children.length)$(\"changes\").append(make(\"p\",tr(\"none\"),\"muted\"));\n }\n async function load(){if($(\"reload\").disabled)return;$(\"reload\").disabled=true;try{const r=await fetch(\"/api/status\");if(!r.ok)throw Error();data=await r.json()}catch{data=null}finally{$(\"reload\").disabled=false;render()}}\n $(\"language\").onchange=e=>{lang=e.target.value;try{localStorage.setItem(\"rp-status-language\",lang)}catch{}render()};\n $(\"reload\").onclick=load;render();load();setInterval(()=>{if(!document.hidden)load()},300000);\n}";
const PAGE='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RoProfile Status</title><meta name="description" content="Public service status and availability history for RoProfile."><style>'+
':root{color-scheme:dark;--bg:#0a101d;--panel:#141e30;--border:#2d405b;--text:#eff5ff;--muted:#a6b7cf;--accent:#83a8ff}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:15px/1.5 system-ui,sans-serif}main{max-width:920px;margin:auto;padding:28px 18px 50px}header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:32px}a{color:var(--accent);text-decoration:none}button,select{font:inherit;background:var(--panel);border:1px solid var(--border);color:var(--text);padding:9px 13px;border-radius:9px}button{cursor:pointer}button:disabled{opacity:.5}h1{font-size:clamp(30px,5vw,44px);margin:0 0 18px}h2{font-size:18px;margin:26px 0 12px}.overall{padding:18px;border:1px solid var(--border);border-radius:13px;background:var(--panel);font-weight:700;font-size:19px}.overall:before,.state:before{content:"";display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--s,#8190a5);margin-right:8px}.service{padding:17px 0;border-bottom:1px solid var(--border)}.service:last-child{border:0}.group{border:1px solid var(--border);border-radius:14px;background:var(--panel);padding:5px 18px}.service-head,.foot{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}.state{color:var(--s,#a6b7cf);font-size:13px}.bars{display:grid;grid-template-columns:repeat(90,minmax(0,1fr));gap:2px;margin:12px 0 5px}.bars span{height:27px;border-radius:2px;background:var(--s,#46536a)}[data-state=operational]{--s:#36c991}[data-state=degraded]{--s:#e8b949}[data-state=outage]{--s:#ef757d}.foot,small,.muted{color:var(--muted);font-size:12px}.change{padding:11px 0;border-bottom:1px solid var(--border);font-size:13px}.change:last-child{border:0}#stale{color:#e8b949}@media(max-width:500px){main{padding:20px 12px}.group{padding:4px 12px}.bars{gap:1px}.bars span{height:23px}.service-head{gap:4px}.state{font-size:12px}}@media(prefers-color-scheme:light){:root{color-scheme:light;--bg:#f4f7fb;--panel:#fff;--border:#d9e2ee;--text:#18253a;--muted:#52647e;--accent:#315fba}[data-state=operational]{--s:#16845b}[data-state=degraded]{--s:#9c6900}[data-state=outage]{--s:#b93646}}'+
'</style></head><body><main><header><a href="https://roprofile.fun/" data-t="back">RoProfile</a><div><select id="language" aria-label="Language"><option value="en">English</option><option value="uk">Українська</option><option value="ru">Русский</option></select> <button id="reload" data-t="refresh">Refresh</button></div></header><h1 data-t="title">RoProfile Status</h1><div class="overall" id="overall" role="status">Monitoring data unavailable</div><p id="updated" class="muted"></p><p id="stale"></p><h2 data-t="history">90-day history</h2><div id="rows" class="group"></div><h2 data-t="incidents">Recent status changes</h2><div id="changes" class="group"></div><p class="muted" data-t="note"></p></main><script>const labels='+JSON.stringify(labels)+';const services='+JSON.stringify(services.map(({id,name,url})=>({id,name,url:!!url})))+';('+BROWSER_SOURCE+')();</script></body></html>';
export default {
 async scheduled(event,env,ctx){await monitor(env,event.scheduledTime)},
 async fetch(request,env){
  const url=new URL(request.url);
  if(request.method!=="GET")return new Response("Method not allowed",{status:405,headers:{Allow:"GET"}});
  if(url.pathname==="/")return new Response(PAGE,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-cache","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'"}});
  if(url.pathname==="/api/status"){try{const data=await env.ROPROFILE_STATUS.get(KEY,{type:"json",cacheTtl:60});return Response.json(data??{checkedAt:null,services:{},incidents:[]},{headers:{"Cache-Control":"public, max-age=60","X-Content-Type-Options":"nosniff"}})}catch{return Response.json({error:"Status data unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}}
  return new Response("Not found",{status:404});
 }
};
