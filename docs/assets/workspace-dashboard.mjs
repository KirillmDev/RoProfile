import {workspaceIntent,connectedLinks,calculatorHref} from "./connected-tools.mjs?v=1";
import {CURRENCIES,getCurrency} from "./currency.mjs?v=1";
import {cleanWidgets,newWidget,duplicateWidget,addPack,defaultsFor,WIDGET_LIMIT} from "./workspace-widgets.mjs?v=1";
import {series,spark,interactiveChart,exportData,metricNames} from "./workspace-charts.mjs?v=3.1";
import {summarize,heatmap,milestones} from "./workspace-insights.mjs?v=2";
import {allowedTypes,matchesView,collectionFor} from "./workspace-views.mjs?v=2";
import {moveWidget,attachWidgetDrag} from "./workspace-reorder.mjs?v=1";
import {classify} from "./search-core.mjs";
import {definitions,calculate,rateLabels} from "./calculators.mjs";
import {attachNumber,calculatorValue} from "./calculator-number.mjs?v=1.2";
import {tr as translate} from "./locales.mjs?v=2.4.19";
import {portfolioSummary,analyticsWindow,withinWindow,coverage,workspaceStats as stats,normalizeObservations,collectionName,moveCandidates} from "./workspace-quality.mjs?v=1";
import {visibleResources,createResourceQueue,refreshResources,publicExport,cleanGuestItems,WORKSPACE_LIMIT,SORTS} from "./workspace-resources.mjs?v=2";
const language=()=>{try{const value=JSON.parse(localStorage.getItem("roprofile.appearance.v1")||"{}").language;return ["en","uk","ru"].includes(value)?value:"en"}catch{return "en"}},tr=s=>translate(language(),s);
const $=id=>document.getElementById(id),make=(t,s,c)=>{const n=document.createElement(t);if(s!=null)n.textContent=s;if(c)n.className=c;return n;},button=(s,f)=>{const b=make("button",tr(s),"button button-outline");b.type="button";b.onclick=f;return b;};
// Translate static page content before any user or Roblox-supplied data is rendered.
function localizeWorkspace(){
 const root=document.querySelector("main.ws");if(!root)return;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest("[data-no-translate],script,style,code,svg")?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
 let node;while(node=walker.nextNode()){const key=node.nodeValue.trim();if(key)node.nodeValue=node.nodeValue.replace(key,tr(key))}
 for(const el of root.querySelectorAll("[placeholder],[aria-label],[title]")){if(el.closest("[data-no-translate]"))continue;for(const attr of ["placeholder","aria-label","title"]){const v=el.getAttribute(attr);if(v)el.setAttribute(attr,tr(v))}}
}
localizeWorkspace();
const allowed=["game","group","asset","limited","gamepass","badge","bundle"],key="roprofile.workspace.v1";
function read(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
const guest=cleanGuestItems(read(key,[]));let items=guest.map(x=>({...x}));
let account=null,cloud=null,collections=[],view="all",ready=false,busy=false,cache=new Map();
const publicCacheKey="roprofile.workspace.public-cache.v1",rawPublicCache=read(publicCacheKey,{}),cachedPublic=rawPublicCache&&typeof rawPublicCache==="object"&&!Array.isArray(rawPublicCache)?rawPublicCache:{},metadataTTL=24*3600000;
function cacheKey(x){return x.kind+":"+x.id}
function cachedMetadata(x){const v=cache.get(cacheKey(x))||cachedPublic?.[cacheKey(x)];return v&&typeof v.name==="string"&&v.name.length>0&&Number.isFinite(v.fetchedAt)&&Date.now()-v.fetchedAt<7*metadataTTL?v:null}
function storeMetadata(x,d){const v={name:d.name.slice(0,200),fields:d.fields&&typeof d.fields==="object"?d.fields:{},image:image(d.image),updated:d.cache?.updatedAt||new Date().toISOString(),fetchedAt:Date.now(),stale:!!d.cache?.stale};cache.set(cacheKey(x),v);if(cachedPublic&&typeof cachedPublic==="object"){cachedPublic[cacheKey(x)]=v;const entries=Object.entries(cachedPublic).filter(([,v])=>v&&Number.isFinite(v.fetchedAt)&&Date.now()-v.fetchedAt<7*metadataTTL).sort((a,b)=>b[1].fetchedAt-a[1].fetchedAt).slice(0,60);write(publicCacheKey,Object.fromEntries(entries))}Object.assign(x,v);delete x.metaError;return v}
const metadataQueue=createResourceQueue({request:async x=>{const r=await fetch("https://api.roprofile.fun/api/"+x.kind+"?"+new URLSearchParams({id:x.id}),{signal:AbortSignal.timeout(15000)});if(!r.ok){const e=Error("Resource lookup failed");e.httpStatus=r.status;e.retryAfter=r.headers.get("Retry-After");throw e}const d=await r.json();if(d?.kind!==x.kind||typeof d.name!=="string"||!d.name.trim()||!d.fields||typeof d.fields!=="object"||Array.isArray(d.fields)||(x.kind==="game"?(!Number.isSafeInteger(Number(d.id))||Number(d.id)<=0||Number(d.fields["Universe ID"])!==Number(d.id)):String(d.id)!==String(x.id)))throw Error("Invalid resource response");return d}});
async function fetchMetadata(x){const d=await metadataQueue.get(x);storeMetadata(x,d);return d}
let hydrateGeneration=0;
function cancelHydration(){hydrateGeneration++;for(const x of items)x.metaLoading=false}
async function hydrateResources(){
 const gen=++hydrateGeneration,current=items.slice();
 for(const x of current){const v=cachedMetadata(x);if(v)Object.assign(x,v);x.metaLoading=!v||Date.now()-v.fetchedAt>=metadataTTL}
 render();
 for(const x of current){
  if(gen!==hydrateGeneration)return;if(!x.metaLoading)continue;
  let limited=false;
  try{await fetchMetadata(x)}catch(e){x.metaError=true;limited=e?.httpStatus===429}finally{x.metaLoading=false}
  if(gen!==hydrateGeneration)return;
  if(limited){for(const pending of current){if(pending.metaLoading){pending.metaLoading=false;pending.metaError=true}}status("Refresh paused by the API rate limit. Existing data is kept.");render();return}
  if(items.includes(x))render();
  await new Promise(r=>setTimeout(r,1100))
 }
}


const status=s=>$("workspace-status").textContent=tr(s);
function save(){if(!account)write(key,cleanGuestItems(items))}
function check(r){if(r.error)throw r.error;return r.data}
async function run(fn){if(!ready||busy)return;busy=true;renderLimits();try{await fn()}catch(e){status(e?.httpStatus===429?"Refresh paused by the API rate limit. Existing data is kept.":e?.code==="23514"?"Workspace limit reached. Remove an item first.":e?.code==="23505"?"That name or resource already exists.":"Operation failed. Please retry.")}finally{busy=false;renderLimits()}}
function image(url){try{const u=new URL(url);return u.protocol==="https:"&&u.hostname.endsWith(".rbxcdn.com")&&!u.username&&!u.password&&!u.port?u.href:null}catch{return null}}
function numeric(v){if(typeof v==="number"&&Number.isFinite(v)&&v>=0)return v;if(typeof v==="string"&&/^\d[\d,]*$/.test(v)){const n=Number(v.replaceAll(",",""));return Number.isFinite(n)?n:null}return null}
function metrics(){
 const p=portfolioSummary(items),note=m=>m.loaded+" / "+m.total+" "+tr("unique experiences loaded")+(m.cached?" · "+m.cached+" "+tr("cached or older than 24h"):"")+(m.unresolved?" · "+m.unresolved+" "+tr("unresolved bookmarks"):"");
 $("ws-metrics").replaceChildren(...[["Saved resources",items.length,"Workspace bookmarks"],["Favorites",items.filter(x=>x.favorite).length,"Starred resources"],["Concurrent players",p.playing.value?.toLocaleString(language())??"—",note(p.playing)],["Total visits",p.visits.value?.toLocaleString(language())??"—",note(p.visits)]].map(([l,n,d])=>{const e=make("article",null,"ws-kpi");e.append(make("small",tr(l)),make("strong",n),make("small",tr(d)));return e}))
}
function renderCollections(){const host=$("ws-collections"),q=$("ws-collection-search").value.trim().toLocaleLowerCase(language()),shown=collections.filter(c=>c.name.toLocaleLowerCase(language()).includes(q)).slice().sort((a,b)=>a.name.localeCompare(b.name,language()));host.replaceChildren();$("ws-collection-search").hidden=!account||!collections.length;if(!shown.length)host.append(make("small",tr(q?"No matching collections":account?"No collections yet":"Sign in to create collections")));for(const c of shown){const b=button("",()=>{switchView("collection:"+c.id)});b.textContent=c.name;b.title=c.name;b.setAttribute("aria-pressed",String(view==="collection:"+c.id));b.append(make("small",String(items.filter(x=>x.collectionId===c.id).length),"ws-collection-total"));host.append(b)}}
const listPrefs=read("roprofile.workspace.resource-view.v1",{});let resourceSort=SORTS.includes(listPrefs?.sort)?listPrefs.sort:"saved",resourceLayout=listPrefs?.layout==="list"?"list":"grid";
function shownResources(){return visibleResources(items,{view,query:$("ws-search").value,sort:resourceSort,locale:["en","uk","ru"].includes(language())?language():"en",kindLabel:k=>tr(resourceLabel(k))})}
function saveListPrefs(){write("roprofile.workspace.resource-view.v1",{sort:resourceSort,layout:resourceLayout})}
function render(){metrics();renderCollections();renderLimits();renderHistoryOptions();document.querySelectorAll("[data-view]").forEach(b=>{b.setAttribute("aria-pressed",String(b.dataset.view===view));b.dataset.count=String(items.filter(x=>matchesView(x,b.dataset.view)).length)});const q=$("ws-search").value.trim();const shown=shownResources();$("ws-view-count").textContent=shown.length+" / "+items.filter(x=>matchesView(x,view)).length+" "+tr("shown");$("ws-clear-search").hidden=!q;$("ws-sort").value=resourceSort;$("ws-layout-grid").setAttribute("aria-pressed",String(resourceLayout==="grid"));$("ws-layout-list").setAttribute("aria-pressed",String(resourceLayout==="list"));const list=$("workspace-list");const focused=list.contains(document.activeElement)?document.activeElement:null,focusId=focused?.closest("[data-resource-id]")?.dataset.resourceId,focusIndex=focused?.closest(".ws-resource")?Array.from(focused.closest(".ws-resource").querySelectorAll("button,a,select")).indexOf(focused):-1;list.dataset.layout=resourceLayout;list.replaceChildren();if(!shown.length)list.append(make("p",tr(q?"No matching resources. Try another search.":view==="favorites"?"No favorites yet. Star a saved resource to find it here.":view==="game"?"No saved experiences. Add a Place ID or experience URL.":view==="group"?"No saved communities. Add a community ID or URL.":view==="assets"?"No saved items. Choose an item type and add its ID.":view.startsWith("collection:")?"This collection is empty. Add a resource here or move an existing resource into it.":view==="unassigned"?"All saved resources are assigned to collections.":"No saved resources yet. Add a Roblox resource to get started."),"ws-empty"));for(const x of shown){const card=make("article",null,"ws-resource");card.dataset.resourceId=x.kind+":"+x.id;const head=make("div",null,"ws-resource-head"),title=make("div");const ph=make("span",resourceLabel(x.kind).slice(0,1),"ws-resource-placeholder");ph.setAttribute("aria-hidden","true");head.append(ph);if(image(x.image)){const img=make("img");img.alt="";img.loading="lazy";img.decoding="async";img.onerror=()=>{if(img.isConnected)img.replaceWith(ph)};img.src=image(x.image);ph.replaceWith(img)}title.append(make("h3",x.name||(x.metaLoading?"Loading "+resourceLabel(x.kind)+"…":resourceLabel(x.kind)+" #"+x.id)),make("small",tr(resourceLabel(x.kind))+" · "+x.id+(x.updated&&Number.isFinite(Date.parse(x.updated))?" · "+new Date(x.updated).toLocaleString(language()):"")));head.append(title);card.append(head);if(x.metaError)card.append(make("p",tr("Resource details unavailable. Use Refresh to retry."),"ws-resource-notice"));else if(x.stale)card.append(make("p",tr("Showing cached public statistics."),"ws-resource-notice"));if(x.fields){const dl=make("dl");for(const [k,v] of Object.entries(x.fields).filter(([k])=>["Playing","Visits","Favorites","Likes","Dislikes","Members","Price (Robux)","Universe ID","Creator","Recent average price (RAP)"].includes(k))){const d=make("div");d.append(make("dt",tr(k)),make("dd",v==null?"—":typeof v==="number"?v.toLocaleString(language()):String(v)));dl.append(d)}card.append(dl)}const actions=make("div",null,"ws-actions"),link=make("a",tr("Explorer ↗"),"button button-outline");link.href="/explorer/"+x.kind+"/?id="+encodeURIComponent(x.id);for(const tool of connectedLinks(x.kind,{id:x.kind==="game"?x.fields?.["Universe ID"]:x.id,fields:x.fields},x.kind==="game"?x.id:null).filter(t=>t.label!=="Open in Workspace")){const a=make("a",tr(tool.label),"button button-outline");a.href=tool.href;actions.append(a)}actions.append(link,button(x.favorite?"★ Starred":"☆ Favorite",()=>run(async()=>{const next=!x.favorite;if(account)check(await cloud.from("workspace_resources").update({favorite:next}).eq("id",x.rowId).eq("user_id",account.id));x.favorite=next;save();render()})),button("Refresh",()=>run(async()=>{cancelHydration();try{await refreshOne(x);status("Refresh complete.")}finally{save();render()}})),button("Remove",()=>run(async()=>{if(!confirm(tr("Remove this bookmark and its saved analytics history?")))return;if(account)check(await cloud.from("workspace_resources").delete().eq("id",x.rowId).eq("user_id",account.id));items=items.filter(y=>y!==x);if(account&&trackingReady)await loadTracking();save();render()})));if(account&&x.kind==="game"&&x.rowId)actions.prepend(button("Analytics ↗",()=>openGameAnalytics(x)));if(account){const sel=make("select");sel.setAttribute("aria-label",tr("Resource collection"));sel.append(new Option(tr("No collection"),""));for(const c of collections)sel.append(new Option(c.name,c.id));sel.value=x.collectionId||"";sel.onchange=()=>run(async()=>{check(await cloud.from("workspace_resources").update({collection_id:sel.value||null}).eq("id",x.rowId).eq("user_id",account.id));x.collectionId=sel.value||null;render()});actions.append(sel)}card.append(actions);list.append(card)}if(focusId&&focusIndex>=0){const next=Array.from(list.children).find(c=>c.dataset.resourceId===focusId)?.querySelectorAll("button,a,select")[focusIndex];next?.focus({preventScroll:true})}}
async function refreshOne(x){try{const owner=account?.id;const d=await fetchMetadata(x);if(owner&&account?.id===owner&&x.kind==="game"&&x.rowId&&!d.cache?.stale){const playing=numeric(d.fields?.Playing),visits=numeric(d.fields?.Visits);if(Number.isSafeInteger(playing)&&Number.isSafeInteger(visits)){await touchActivity();if(!ready||account?.id!==owner)return true;const {error}=await cloud.from("workspace_snapshots").upsert({user_id:owner,resource_id:x.rowId,day:new Date().toISOString().slice(0,10),playing,visits,sampled_at:new Date().toISOString()},{onConflict:"user_id,resource_id,day"});if(error)status("Statistics refreshed, but history could not be saved.");else if($("ws-history-game").value===x.rowId)await loadHistory().catch(()=>{$("ws-history-status").textContent="History unavailable."})}}return true}catch(e){x.metaError=true;throw e}}
async function loadCloud(){const owner=account?.id;if(!owner)return;const [r,c]=await Promise.all([cloud.from("workspace_resources").select("id,kind,roblox_id,favorite,collection_id").eq("user_id",account.id).order("created_at").limit(100),cloud.from("workspace_collections").select("id,name").eq("user_id",account.id).order("created_at").limit(100)]);if(account?.id!==owner)return;const nextItems=check(r).map(x=>({kind:x.kind,id:String(x.roblox_id),rowId:x.id,favorite:x.favorite,collectionId:x.collection_id,...cachedMetadata({kind:x.kind,id:String(x.roblox_id)})}));const nextCollections=check(c);items=nextItems;collections=nextCollections;if(view.startsWith("collection:")&&!collections.some(x=>"collection:"+x.id===view))view="all";if(trackingReady)await loadTracking().catch(()=>{});render();void hydrateResources()}
$("workspace-form").onsubmit=e=>{e.preventDefault();run(async()=>{const kind=$("kind").value;if(!allowedTypes(view).includes(kind))return;const q=classify($("resource").value,kind);if(q.error){status(q.error);return}const id=String(Number(q.id));if(!Number.isSafeInteger(Number(id))||Number(id)<=0){status("Enter a valid Roblox ID.");return}if(items.some(x=>x.kind===kind&&x.id===id)){status("Already saved. Find it in All resources and use its collection selector to move it.");return}if(items.length>=WORKSPACE_LIMIT){status("Workspace limit: 10 resources.");return}const owner=account?.id,x={kind,id,collectionId:collectionFor(view)};status("Checking Roblox resource…");try{await fetchMetadata(x)}catch(e){status(e.httpStatus===404?"Resource not found. Check the ID or URL.":e.httpStatus===429?"Roblox lookup is busy. Try again shortly.":"Unable to verify this resource. Please retry.");return}if(!ready||account?.id!==owner)return;if(owner){const row=check(await cloud.from("workspace_resources").insert({user_id:owner,kind,roblox_id:Number(id),collection_id:x.collectionId}).select("id").single());x.rowId=row.id}if(!ready||account?.id!==owner)return;items.push(x);$("resource").value="";save();status("Resource saved.");render();save()})};
$("ws-collection-form").onsubmit=e=>{e.preventDefault();run(async()=>{if(!account)return;const owner=account.id,name=collectionName($("ws-collection-name").value);if(!name)return;if(collections.length>=30){status("Collection limit: 30.");return;}const created=check(await cloud.from("workspace_collections").insert({user_id:owner,name}).select("id,name").single());if(account?.id!==owner)return;collections.push(created);view="collection:"+created.id;$("ws-search").value="";$("ws-collection-search").value="";$("ws-collection-name").value="";$("ws-collection-form").hidden=true;$("ws-new-collection").hidden=false;render();status("Collection created.")})};
$("refresh").onclick=()=>run(async()=>{
 cancelHydration();const selected=shownResources(),owner=account?.id;
 const progress=$("ws-refresh-progress");progress.max=Math.max(1,selected.length);progress.value=0;progress.hidden=false;
 status("Refreshing public statistics…");
 try{
  const result=await refreshResources(selected,refreshOne,{pause:()=>new Promise(r=>setTimeout(r,1100)),active:()=>ready&&account?.id===owner,onProgress:p=>{progress.value=p.completed+p.failed;status(tr("Refreshed resources")+": "+p.completed+" / "+p.total);render()}});
  save();status(result.limited?"Refresh paused by the API rate limit. Existing data is kept.":result.failed?"Some resources could not be refreshed. Existing cached details are retained.":"Refresh complete.");
 }finally{progress.hidden=true;render()}
});
$("sync").onclick=()=>syncCloud();$("import-local").onclick=()=>run(async()=>{const rows=(Array.isArray(guest)?guest:[]).filter(x=>allowedTypes(view).includes(x?.kind)&&Number.isSafeInteger(Number(x.id))&&Number(x.id)>0&&!items.some(y=>y.kind===x.kind&&Number(y.id)===Number(x.id))).slice(0,Math.max(0,10-items.length)).map(x=>({user_id:account.id,kind:x.kind,roblox_id:Number(x.id),favorite:!!x.favorite,collection_id:collectionFor(view)}));if(rows.length)check(await cloud.from("workspace_resources").upsert(rows,{onConflict:"user_id,kind,roblox_id",ignoreDuplicates:true}));await loadCloud();status("Guest import complete.")});
$("export").onclick=()=>{if(!ready)return;const blob=new Blob([JSON.stringify(publicExport(shownResources()),null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=make("a");a.href=url;a.download="roprofile-workspace.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$("ws-collection-search").oninput=renderCollections;
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>{switchView(b.dataset.view)});$("ws-search").oninput=render;
$("ws-clear-search").onclick=()=>{$("ws-search").value="";render();$("ws-search").focus()};
$("ws-sort").onchange=e=>{resourceSort=SORTS.includes(e.target.value)?e.target.value:"saved";saveListPrefs();render()};
for(const [id,layout] of [["ws-layout-grid","grid"],["ws-layout-list","list"]])$(id).onclick=()=>{resourceLayout=layout;saveListPrefs();render()};
const kindLabels={game:"Experience (Place ID)",group:"Community",asset:"Asset",limited:"Limited",gamepass:"Game pass",badge:"Badge",bundle:"Bundle"};
let configuredView=null,lastTouch=0,touchPending=null;
function switchView(next){if(busy)return;view=next;$("ws-search").value="";status("");render()}
function configureView(){const types=allowedTypes(view),sel=$("kind"),form=$("workspace-form");form.hidden=!types.length;if(configuredView!==view){const previous=sel.value;sel.replaceChildren(...types.map(k=>new Option(tr(kindLabels[k]),k)));if(types.includes(previous))sel.value=previous;configuredView=view;$("resource").value=""}$("ws-kind-label").hidden=types.length===1;form.classList.toggle("ws-fixed-kind",types.length===1);$("ws-input-label").textContent=tr(view==="game"?"Experience URL or Place ID":view==="group"?"Community URL or ID":"Roblox URL or ID");$("resource").placeholder=tr(view==="game"?"Enter Place ID or experience URL":view==="group"?"Enter community ID or URL":"Enter ID or link");form.querySelector("button").textContent=tr(view==="game"?"Add experience":view==="group"?"Add community":view==="assets"?"Add item":"Add resource");$("refresh").textContent=tr("Refresh shown");$("export").textContent=tr("Export shown");const count=shownResources().length;$("ws-bulk-move").hidden=!account||!count;$("ws-bulk-move").disabled=!ready||busy;$("sync").disabled=!account||busy;$("refresh").disabled=!ready||busy||!count;$("export").disabled=!ready||!count;$("import-local").hidden=!account||!Array.isArray(guest)||!guest.some(x=>x&&allowedTypes(view).includes(x.kind)&&!items.some(y=>y.kind===x.kind&&Number(y.id)===Number(x.id)))}
async function touchActivity(force=false){if(!account)return;if(touchPending)return touchPending;if(!force&&Date.now()-lastTouch<3600000)return;touchPending=(async()=>{check(await cloud.from("workspace_settings").upsert({user_id:account.id},{onConflict:"user_id",defaultToNull:false}));lastTouch=Date.now()})();try{await touchPending}finally{touchPending=null}}
async function initializeRetention(){const owner=account?.id;if(!owner)return;await touchActivity(true);if(account?.id!==owner)return;const settings=check(await cloud.from("workspace_settings").select("inactivity_days").eq("user_id",owner).single());if(account?.id!==owner)return;$("ws-retention-days").value=String(settings.inactivity_days);$("ws-history-settings").hidden=false}
$("ws-retention-form").onsubmit=e=>{e.preventDefault();run(async()=>{if(!account)return;const days=Number($("ws-retention-days").value);if(![7,14,30].includes(days))return;check(await cloud.from("workspace_settings").update({inactivity_days:days}).eq("user_id",account.id));lastTouch=Date.now();$("ws-retention-status").textContent=tr("Saved: history is deleted after")+" "+days+" "+tr("inactive days.")})};
for(const event of ["pointerdown","keydown"])document.addEventListener(event,()=>{if(ready&&account&&document.visibilityState==="visible")touchActivity().catch(()=>{})},{passive:true});

let historyRows=[],historyResource="",editMode="",editId="",tracking=[],trackingReady=false;
function renderLimits(){configureView();$("ws-account-action").disabled=account?$("roblox-logout").disabled||busy:$("roblox-login").disabled;$("ws-account-action").textContent=tr(account?"Sign out":"Continue with Roblox");$("ws-account-help").textContent=tr(account?"Your collections and tracked resources are stored in your account. Cloud preferences are optional.":"Sign in with Roblox to use collections, cloud preferences and automatic analytics.");const c=collections.find(x=>"collection:"+x.id===view);$("ws-resource-title").textContent=c?c.name:tr(({all:"All resources",game:"Experiences",group:"Communities",assets:"Assets & items",favorites:"Favorites",unassigned:"No collection"}[view]||"Resources"));$("ws-resource-count").textContent=items.length+" / "+WORKSPACE_LIMIT+" "+tr("saved");$("ws-collection-count").textContent=account?collections.length+" / 30":"";$("ws-collection-actions").hidden=!c||!account;$("ws-new-collection").disabled=!ready||busy||collections.length>=30;document.querySelector('[data-view="unassigned"]').hidden=!account;$("workspace-form").querySelector("button").disabled=!ready||busy||items.length>=WORKSPACE_LIMIT}
function renderHistoryOptions(){const sel=$("ws-history-game"),old=sel.value;const games=items.filter(x=>x.kind==="game"&&x.rowId);sel.replaceChildren(new Option(tr("Choose an experience"),""));for(const x of games)sel.append(new Option(x.name||(x.metaLoading?tr("Loading experience…"):tr("Experience")+" #"+x.id),x.rowId));if(games.some(x=>x.rowId===old))sel.value=old;else if(games.length===1)sel.value=games[0].rowId;$("ws-history-load").disabled=!account||!ready||(!sel.value&&analyticsTab!=="compare");if(sel.value!==historyResource){historyRows=[];automaticView=null;historyResource="";drawHistory()}renderTracking()}
function drawHistory(){const host=$("ws-history-chart");host.replaceChildren();if(!historyRows.length){host.append(make("p",tr("No recorded history for this experience yet. Refresh it to begin."),"ws-empty"));return}const key=$("ws-history-metric").value;if(key==="favorites"){host.append(make("p",tr("Favorites are only available in automatic history."),"ws-empty"));return}const observed=historyRows.filter(r=>numeric(r[key])!==null&&Number.isFinite(Date.parse(r.day)));if(!observed.length){host.append(make("p",tr("No recorded data"),"ws-empty"));return}const values=observed.map(r=>numeric(r[key])),first=values[0],last=values.at(-1),summary=make("div",null,"ws-history-summary");for(const [l,v] of [["Latest snapshot",last.toLocaleString()],["Change since first snapshot",values.length<2?"—":(last-first>0?"+":"")+(last-first).toLocaleString()],["Recorded days",String(values.length)]]){const n=make("div");n.append(make("small",tr(l)),make("strong",v));summary.append(n)}host.append(summary);host.append(interactiveChart(observed.map(r=>({t:Date.parse(r.day),v:numeric(r[key])})),{label:tr(metricNames[key])+" · "+tr("Manual snapshots"),step:86400000,daily:true,translate:tr}));const details=make("details"),s=make("summary",tr("View recorded values")),table=make("table"),head=make("tr");for(const l of ["Date (UTC)","Players","Visits"])head.append(make("th",tr(l)));table.append(head);for(const r of historyRows){const tr=make("tr");tr.append(make("td",r.day),make("td",numeric(r.playing)?.toLocaleString()??"—"),make("td",numeric(r.visits)?.toLocaleString()??"—"));table.append(tr)}details.append(s,table);host.append(details)}
async function loadHistory(){const generation=++historyGeneration,id=$("ws-history-game").value;if(analyticsTab!=="overview")return showExtra();if(!account||!id){historyRows=[];automaticView=null;historyResource="";drawHistory();$("ws-history-status").textContent=tr(account?"Select a saved experience":"Sign in to enable tracking");return}const period=$("ws-history-period").value;historyResource=id;$("ws-history-chart").replaceChildren(make("p",tr("Loading recorded history…"),"ws-empty"));$("ws-history-status").textContent=tr("Loading recorded history…");if(period!=="manual")return loadAutomatic(id,period,generation);automaticView=null;const date=new Date();date.setUTCDate(date.getUTCDate()-29);const rows=check(await cloud.from("workspace_snapshots").select("day,playing,visits").eq("user_id",account.id).eq("resource_id",id).gte("day",date.toISOString().slice(0,10)).order("day").limit(30));if(generation!==historyGeneration||analyticsTab!=="overview"||$("ws-history-game").value!==id||$("ws-history-period").value!==period)return;historyRows=rows;historyResource=id;drawHistory();$("ws-history-status").textContent=tr("History loaded.")}
async function requestHistory(){const next=historyGeneration+1;try{await loadHistory()}catch{if(next===historyGeneration&&analyticsTab==="overview"){$("ws-history-chart").replaceChildren(make("p",tr("Unable to load history. Refresh analytics to retry."),"ws-empty"));$("ws-history-status").textContent=tr("Unable to load history. Refresh analytics to retry.")}}}
$("ws-history-load").onclick=requestHistory;
$("ws-history-game").onchange=()=>{automaticView=null;renderHistoryOptions();requestHistory()};$("ws-history-metric").onchange=()=>{const a=automaticView;if(analyticsTab==="overview"&&a&&a.id===$("ws-history-game").value&&a.period===$("ws-history-period").value)drawAutomatic(a.rows,a.period,a.previous,a.window);else requestHistory()};
function renderTracking(){const id=$("ws-history-game").value,t=tracking.find(x=>x.resource_id===id);$("ws-tracking-count").textContent=tracking.length+" / 3 "+tr("tracked");$("ws-track-toggle").textContent=tr(t?"Stop tracking":"Enable tracking");$("ws-track-toggle").disabled=!account||!trackingReady||!id||(!t&&tracking.length>=3);$("ws-tracking-status").textContent=tr(t?"Tracking enabled · every 30 min · 7-day samples / 30-day summaries":!account?"Sign in to enable tracking":!id?"Select a saved experience":tracking.length>=3?"Tracking limit reached (3 games)":"Tracking is off")}
async function loadTracking(){const owner=account?.id;if(!owner)return;const next=check(await cloud.from("workspace_tracking").select("resource_id,universe_id,enabled_at").eq("user_id",owner));if(account?.id!==owner)return;tracking=next;trackingReady=true;renderTracking()}
$("ws-track-toggle").onclick=()=>run(async()=>{const id=$("ws-history-game").value,x=items.find(r=>r.rowId===id);if(!account||!x)return;const t=tracking.find(r=>r.resource_id===id);if(t){if(!confirm(tr("Stop tracking this experience? Automatic history will no longer be accessible.")))return;check(await cloud.from("workspace_tracking").delete().eq("user_id",account.id).eq("resource_id",id))}else{if(tracking.length>=3)return;await touchActivity(true);const r=await fetch("https://api.roprofile.fun/api/universe?"+new URLSearchParams({id:x.id}),{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error("Universe lookup failed");const d=await r.json(),uid=Number(d.fields?.["Universe ID"]);if(!Number.isSafeInteger(uid)||uid<=0)throw Error("Invalid universe");check(await cloud.from("workspace_tracking").insert({user_id:account.id,resource_id:id,universe_id:uid}))}await loadTracking();if($("ws-history-game").value===id)await loadHistory()});
let automaticView=null,historyGeneration=0;
function drawAutomatic(rows,period,previous=[],window=analyticsWindow(period)){const host=$("ws-history-chart");host.replaceChildren();const daily=period==="720",metric=$("ws-history-metric").value,step=daily?86400000:1800000,s=stats(rows,daily),t=tracking.find(x=>x.resource_id===$("ws-history-game").value);if(!s){const empty=make("div",null,"ws-analytics-empty");empty.append(make("h3",tr(t?"Waiting for the first samples":"Automatic tracking is off")),make("p",tr(t?"Statistics are collected every 30 minutes. Check again after the next scheduled cycle.":"Enable tracking for this experience, or choose Manual history.")));if(t)empty.append(make("small",tr("Tracking enabled")+": "+new Date(t.enabled_at).toLocaleString(language())));host.append(empty);return}
 const previousStats=stats(previous,false),summary=make("div",null,"ws-analytics-kpis"),fmt=v=>v==null?"—":Math.round(v).toLocaleString(language()),delta=v=>v==null?tr("Not enough samples"):(v>0?"+":"")+fmt(v)+" "+tr("since first point");
 for(const [label,value,change,key] of [["Latest observed CCU",s.latest,s.ccuChange,"playing"],["Observed peak CCU",s.peak,null,"playing"],["Average sampled CCU",s.avg,null,"playing"],["Total visits",s.visits,s.visitsChange,"visits"],["Favorites",s.favorites,s.favoritesChange,"favorites"]]){const card=make("article",null,"ws-analytics-kpi"),caption=make("small",tr(label)),n=make("strong",fmt(value)),foot=make("span",label.includes("peak")?tr("Highest sampled value"):label.includes("Average")?tr("Weighted by sample count"):delta(change));if(change!=null)foot.dataset.trend=change>0?"up":change<0?"down":"flat";card.append(caption,n,spark(series(rows,key,daily),step),foot);summary.append(card)}host.append(summary);
 const pts=series(rows,metric,daily),label=tr(daily&&metric==="playing"?"Daily average CCU":metricNames[metric]||"Metric");host.append(interactiveChart(pts,{label,step,daily,previous:series(previous,metric,false),translate:tr}));
 const quality=coverage(rows,window),lower=make("div",null,"ws-analytics-lower"),ins=make("section",null,"ws-insight-panel"),health=make("section",null,"ws-insight-panel");ins.append(make("h3",tr("Period insights")));const facts=[];if(s.points>1){facts.push(tr("Observed CCU range")+": "+fmt(s.low)+" – "+fmt(s.peak)+".");if(s.visitsChange!=null)facts.push(tr("Visits changed by")+" "+(s.visitsChange>0?"+":"")+fmt(s.visitsChange)+" "+tr("between the first and last recorded values."));if(s.favoritesChange!=null)facts.push(tr("Favorites changed by")+" "+(s.favoritesChange>0?"+":"")+fmt(s.favoritesChange)+".")}else facts.push(tr("More observations are needed to estimate changes."));if(previousStats&&previousStats.count>=2&&s.count>=2&&previousStats.avg>0){const pct=(s.avg/previousStats.avg-1)*100;facts.push(tr("Average sampled CCU versus previous 24h")+": "+(pct>0?"+":"")+pct.toFixed(1)+"% "+tr("(different sample coverage may affect comparison)."))}for(const fact of facts)ins.append(make("p",fact));
 health.append(make("h3",tr("Data health")));const next=new Date(Math.ceil((Date.now()+1)/1800000)*1800000),lastText=daily?new Date(s.lastAt).toISOString().slice(0,10)+" (UTC day)":new Date(s.lastAt).toLocaleString(language()),age=Date.now()-s.lastAt;const entries=[["Recorded samples",fmt(s.count)],[tr("Period coverage"),quality.observed+" / "+quality.expected+" ("+quality.percent+"%)"],[tr(daily?"Missing days in period":"Missing slots in period"),fmt(quality.missing)],[daily?"Latest summary":"Latest sample",lastText],["Next scheduled collection",t?next.toLocaleString(language()):"—"],["Status",!daily&&age>90*60000?"Delayed or missing samples":"Recorded history available"]];for(const [k,v] of entries){const row=make("div",null,"ws-health-row");row.append(make("small",tr(k)),make("strong",tr(v)));health.append(row)}const bar=make("progress");bar.max=quality.expected;bar.value=quality.observed;bar.setAttribute("aria-label",tr("Period coverage"));health.append(bar,make("small",tr("Coverage includes the entire selected period, even before tracking started. Missing observations are not estimated.")),make("small",tr("Scheduled time is approximate; a successful response is not guaranteed.")));lower.append(ins,health);host.append(lower);
 const actions=make("div",null,"ws-toolbar ws-analytics-export");actions.append(button("Export CSV",()=>exportData(rows,"csv")),button("Export JSON",()=>exportData(rows,"json")));host.append(actions);const details=make("details",null,"ws-observed-values"),sum=make("summary",tr("View recorded values")),table=make("table"),header=make("tr");for(const text of [daily?"Date (UTC)":"Sample time","Value"])header.append(make("th",tr(text)));table.append(header);for(const p of pts){const r=make("tr");r.append(make("td",daily?new Date(p.t).toISOString().slice(0,10):new Date(p.t).toLocaleString(language())),make("td",fmt(p.v)));table.append(r)}details.append(sum,table);host.append(details)
}
async function loadAutomatic(id,period,generation){const t=tracking.find(x=>x.resource_id===id),daily=period==="720",column=daily?"day":"bucket";if(!t){historyResource=id;automaticView=null;drawAutomatic([],period);$("ws-history-status").textContent=tr("Enable tracking to collect automatic history, or choose Manual history.");return}
 const window=analyticsWindow(period),since=new Date(window.queryStart).toISOString();const all=check(await cloud.from(daily?"workspace_game_daily":"workspace_game_samples").select(daily?"day,sample_count,peak,average_ccu,low,last_playing,first_visits,last_visits,last_favorites":"bucket,playing,visits,favorites").eq("universe_id",t.universe_id).gte(column,daily?since.slice(0,10):since).order(column).limit(400));if(generation!==historyGeneration||analyticsTab!=="overview"||$("ws-history-game").value!==id||$("ws-history-period").value!==period)return;const rows=withinWindow(all,window),previous=period==="24"?withinWindow(all,window,true):[];historyResource=id;automaticView={id,period,rows,previous,window};drawAutomatic(rows,period,previous,window);$("ws-history-status").textContent=tr(rows.length?"Recorded samples loaded.":"No samples in the selected period.");
}
$("ws-history-period").onchange=()=>requestHistory();

let analyticsTab="overview",analyticsRequest=0;
const extraHost=$("ws-analytics-extra");
const fmt=v=>v==null?"—":Number(v).toLocaleString(language());
function resourceLabel(kind){return ({game:"Experience",group:"Community",asset:"Asset",limited:"Limited",gamepass:"Game pass",badge:"Badge",bundle:"Bundle"})[kind]||"Resource"}
function gameLabel(t){const x=items.find(r=>r.rowId===t.resource_id);return x?.name||"Experience #"+(x?.id||t.universe_id)}
async function detailed(t){const window=analyticsWindow("168");return withinWindow(check(await cloud.from("workspace_game_samples").select("bucket,playing,visits,favorites").eq("universe_id",t.universe_id).gte("bucket",new Date(window.start).toISOString()).order("bucket").limit(400)),window)}
function emptyExtra(s){extraHost.replaceChildren(make("p",tr(s),"ws-empty"))}
function infoCard(label,value){const d=make("div");d.append(make("small",label),make("strong",value));return d}
function comparison(data){const table=make("table",null,"ws-compare-table"),thead=make("thead"),header=make("tr");for(const label of ["Experience","Latest CCU","Peak","Avg. CCU","Visits gained","Samples","Period coverage"])header.append(make("th",tr(label)));thead.append(header);table.append(thead);const tb=make("tbody");for(const [t,rows] of data){const s=summarize(rows),row=make("tr");for(const v of [gameLabel(t),fmt(s?.latest),fmt(s?.peak),fmt(s?.avg),fmt(s?.visits),fmt(s?.count),coverage(rows,analyticsWindow("168")).percent+"%"])row.append(make("td",v));tb.append(row)}table.append(tb);const wrap=make("div",null,"ws-table-scroll");wrap.append(table);extraHost.append(make("h3",tr("Tracked games · last 7 days")),make("p",tr("Compare observed values. Games with different coverage may not be directly comparable.")),wrap)}
function activity(rows){const cells=heatmap(rows),max=Math.max(1,...cells.flat().map(c=>c?.avg||0)),grid=make("div",null,"ws-heat-grid");grid.append(make("span",tr("UTC")));for(let h=0;h<24;h++)grid.append(make("span",h%3===0?String(h).padStart(2,"0"):""));for(const [i,day] of cells.entries()){grid.append(make("span",tr(["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][i])));for(const [hour,c] of day.entries()){const e=make("span",null,"ws-heat-cell");if(c)e.style.background="color-mix(in srgb, var(--accent) "+Math.round(15+85*c.avg/max)+"%, var(--panel))";e.title=tr(["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"][i])+" "+String(hour).padStart(2,"0")+":00 UTC · "+(c?fmt(c.avg)+" "+tr("avg players")+" ("+c.count+" "+tr("samples")+")":tr("No data"));e.setAttribute("aria-label",e.title);e.setAttribute("role","button");e.tabIndex=0;const reveal=()=>{const detail=extraHost.querySelector(".ws-heat-detail");if(detail)detail.textContent=e.title};e.onclick=reveal;e.onfocus=reveal;e.onkeydown=event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();reveal()}};grid.append(e)}}const wrap=make("div",null,"ws-table-scroll");wrap.append(grid);extraHost.append(make("h3",tr("Player activity · last 7 days")),make("p",tr("Average sampled CCU by UTC weekday and hour. Empty cells mean no observations.")),wrap,make("p",tr("Tap or focus a cell to inspect its recorded activity."),"ws-heat-detail"));const ranked=cells.flatMap((d,i)=>d.map((c,h)=>({c,i,h}))).filter(x=>x.c).sort((a,b)=>b.c.avg-a.c.avg);if(ranked.length){const x=ranked[0];extraHost.append(make("p",tr("Highest observed hourly average")+": "+tr(["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][x.i])+" "+String(x.h).padStart(2,"0")+":00 UTC · "+fmt(x.c.avg)+" "+tr("players")+" ("+x.c.count+" "+tr("samples")+")."))}}
function goals(t,rows){const s=summarize(rows);if(!s){emptyExtra("Goals become available once the first automatic sample arrives.");return}const key="roprofile.workspace.goals.v1."+account.id+"."+t.universe_id,stored=read(key,{}),form=make("form",null,"ws-goals-form"),sel=make("select"),input=make("input");for(const [v,l] of [["visits","Total visits"],["playing","Concurrent players"],["favorites","Favorites"]])sel.append(new Option(tr(l),v));sel.value=["visits","playing","favorites"].includes(stored?.metric)?stored.metric:"visits";input.type="number";input.min="1";input.max="9007199254740991";input.step="1";input.required=true;input.value=Number.isSafeInteger(stored?.target)?stored.target:"";const l1=make("label",tr("Goal metric")),l2=make("label",tr("Target"));l1.append(sel);l2.append(input);const saveBtn=make("button",tr("Save goal"),"button button-primary");form.append(l1,l2,saveBtn);const out=make("div",null,"ws-goal-progress");function show(){out.replaceChildren();const goal=read(key,{}),val={visits:s.latestVisits,playing:s.latest,favorites:s.latestFavorites}[goal?.metric],target=goal?.target;if(Number.isSafeInteger(target)&&target>0&&val!=null){out.append(make("strong",fmt(val)+" / "+fmt(target)),make("p",val>=target?tr("Goal reached in latest sample"):fmt(target-val)+" "+tr("remaining")));const bar=make("progress");bar.max=target;bar.value=Math.min(val,target);bar.setAttribute("aria-label",tr("Goal progress"));out.append(bar);out.append(button("Remove goal",()=>{write(key,null);input.value="";show()}))}else out.append(make("p",tr("Set a target to track your progress.")))}form.onsubmit=e=>{e.preventDefault();const n=Number(input.value);if(!Number.isSafeInteger(n)||n<=0)return;write(key,{metric:sel.value,target:n});show()};const m=milestones(s.latestVisits);extraHost.append(make("h3",tr("Visits milestones")),make("p",tr("Latest observed visits")+": "+fmt(s.latestVisits)+(m?.next?" · "+tr("Next milestone")+": "+fmt(m.next):"")),make("h3",tr("Personal goal")),form,out,make("small",tr("Goals are stored locally on this device. No notification is sent.")));show()}
async function showExtra(){const token=++analyticsRequest;const selected=$("ws-history-game").value,t=tracking.find(x=>x.resource_id===selected);extraHost.hidden=analyticsTab==="overview";$("ws-history-chart").hidden=analyticsTab!=="overview";$("ws-history-status").hidden=analyticsTab!=="overview";$("ws-history-period").closest("label").hidden=analyticsTab!=="overview";$("ws-history-metric").closest("label").hidden=analyticsTab!=="overview";for(const b of document.querySelectorAll("[data-analytics]"))b.setAttribute("aria-pressed",String(b.dataset.analytics===analyticsTab));if(analyticsTab==="overview")return;if(!account){emptyExtra("Sign in with Roblox to use automatic analytics.");return}if(!trackingReady){emptyExtra("Tracking information is not available yet.");return}if(analyticsTab!=="compare"&&!t){emptyExtra("Select a saved experience and enable tracking to unlock this view.");return}if(!tracking.length){emptyExtra("Enable tracking for a game to start comparing statistics.");return}emptyExtra("Loading recorded samples…");try{const uniqueTracking=[...new Map(tracking.map(t=>[String(t.universe_id),t])).values()];const data=analyticsTab==="compare"?await Promise.all(uniqueTracking.map(async t=>[t,await detailed(t)])):[[t,await detailed(t)]];if(token!==analyticsRequest||!account)return;extraHost.replaceChildren();if(analyticsTab==="compare")comparison(data);else if(!data[0][1].length)emptyExtra("No automatic samples yet. Check after the next collection cycle.");else if(analyticsTab==="activity")activity(data[0][1]);else goals(t,data[0][1])}catch{if(token===analyticsRequest)emptyExtra("Unable to load analytics. Use Refresh analytics to retry.")}}
for(const b of document.querySelectorAll("[data-analytics]"))b.onclick=()=>{if(busy)return;analyticsTab=b.dataset.analytics;showExtra();if(analyticsTab==="overview")requestHistory();renderHistoryOptions()};

const moveDialog=$("ws-move-dialog");let moveSelection=[],moveOwner=null;
function updateMovePreview(){
 const target=$("ws-move-target").value||null,n=moveCandidates(moveSelection,target).length;
 $("ws-move-count").textContent=n+" "+tr("resources will be moved. Other resources are unchanged.");
 $("ws-move-submit").disabled=!n||busy;
}
$("ws-bulk-move").onclick=()=>{
 if(!ready||busy||!account)return;
 moveOwner=account.id;moveSelection=shownResources().filter(x=>x.rowId).map(x=>({rowId:x.rowId,collectionId:x.collectionId}));
 const select=$("ws-move-target");select.replaceChildren(new Option(tr("No collection"),""),...collections.map(c=>new Option(c.name,c.id)));
 $("ws-move-status").textContent="";updateMovePreview();moveDialog.showModal()
};
$("ws-move-target").onchange=updateMovePreview;
$("ws-move-cancel").onclick=()=>{if(!busy)moveDialog.close()};
moveDialog.addEventListener("cancel",e=>{if(busy)e.preventDefault()});
$("ws-move-form").onsubmit=e=>{e.preventDefault();run(async()=>{
 if(!account||account.id!==moveOwner)return;
 const target=$("ws-move-target").value||null;
 if(target&&!collections.some(c=>c.id===target))return;
 const ids=moveCandidates(moveSelection,target);if(!ids.length)return;
 $("ws-move-submit").disabled=true;$("ws-move-cancel").disabled=true;
 try{
  const moved=check(await cloud.from("workspace_resources").update({collection_id:target}).eq("user_id",moveOwner).in("id",ids).select("id"));
  if(account?.id!==moveOwner)return;
  const set=new Set(moved.map(r=>r.id));for(const x of items)if(set.has(x.rowId))x.collectionId=target;
  moveDialog.close();render();status(set.size===ids.length?"Resources moved.":"Some resources changed elsewhere. Sync to review.")
 }catch{$("ws-move-status").textContent=tr("Unable to move resources. Please retry.")}
 finally{$("ws-move-cancel").disabled=false;$("ws-move-submit").disabled=false}
 })};
const editDialog=$("ws-collection-dialog");
function openCollectionEdit(mode){if(!ready||busy)return;const c=collections.find(x=>"collection:"+x.id===view);if(!c)return;editMode=mode;editId=c.id;$("ws-collection-dialog-title").textContent=tr(mode==="delete"?"Delete collection?":"Rename collection");$("ws-collection-message").textContent=mode==="delete"?tr("Delete collection?")+" “"+c.name+"” "+tr("Your resources and analytics will remain in All resources."):tr("Choose a new collection name.");$("ws-collection-edit-label").hidden=mode==="delete";$("ws-collection-edit-name").required=mode!=="delete";$("ws-collection-edit-name").value=c.name;$("ws-collection-edit-submit").textContent=tr(mode==="delete"?"Delete collection":"Save changes");editDialog.showModal()}
$("ws-rename").onclick=()=>openCollectionEdit("rename");$("ws-delete-collection").onclick=()=>openCollectionEdit("delete");$("ws-collection-edit-cancel").onclick=()=>editDialog.close();$("ws-collection-edit").onsubmit=e=>{e.preventDefault();run(async()=>{if(!account)return;const name=collectionName($("ws-collection-edit-name").value);if(editMode==="delete"){check(await cloud.from("workspace_collections").delete().eq("id",editId).eq("user_id",account.id));view="all"}else{if(!name)return;check(await cloud.from("workspace_collections").update({name}).eq("id",editId).eq("user_id",account.id))}editDialog.close();await loadCloud();status(editMode==="delete"?"Collection deleted. Resources retained.":"Collection renamed.")})};

const widgetKey="roprofile.workspace.widgets.v1";
let widgets=cleanWidgets(read(widgetKey,[{kind:"devex",values:{}}]));
let widgetQuery="";
function persistWidgets(){write(widgetKey,cleanWidgets(widgets))}
function widgetCount(){return widgets.length+" / "+WIDGET_LIMIT}
function reorderWidget(from,to){
 if(to<0||to>=widgets.length||from===to)return;
 widgets=moveWidget(widgets,from,to);persistWidgets();renderWidgets();
 $("ws-widget-announcement").textContent=tr("Widget moved to position")+": "+(to+1);
 $("ws-widgets").querySelectorAll(".ws-grip")[to]?.focus({preventScroll:true})
}
function widgetFocus(index){const card=$("ws-widgets").children[index];(card?.querySelector(".ws-grip")||$("ws-add-widget")).focus({preventScroll:true})}
function renderWidgets(){
 const host=$("ws-widgets");host.replaceChildren();$("ws-widget-count").textContent=widgetCount()+" "+tr("widgets");
 $("ws-add-widget").disabled=widgets.length>=WIDGET_LIMIT;
 $("ws-collapse-widgets").disabled=!widgets.length;$("ws-expand-widgets").disabled=!widgets.length;
 if(!widgets.length)host.append(make("p",tr("No widgets yet. Use Add widget to customize your dashboard."),"ws-empty"));
 for(const [i,w] of widgets.entries()){
  const d=definitions[w.kind],card=make("article",null,"ws-widget"),head=make("div",null,"ws-section-head");
  card.dataset.widgetKind=w.kind;
  const grip=button("⠿",()=>{});grip.className="ws-grip";grip.setAttribute("aria-label",tr("Reorder widget with arrow keys or drag"));grip.title=tr("Drag to reorder");
  const title=make("div",null,"ws-widget-title"),h=make("h3",w.label||tr(d.title));if(w.label)h.setAttribute("data-no-translate","");title.append(h);
  if(w.label)title.append(make("small",tr(d.title)));
  const controls=make("div",null,"ws-widget-controls"),prev=button("↑",()=>reorderWidget(i,i-1)),next=button("↓",()=>reorderWidget(i,i+1));
  prev.setAttribute("aria-label",tr("Move widget earlier"));next.setAttribute("aria-label",tr("Move widget later"));prev.disabled=i===0;next.disabled=i===widgets.length-1;controls.append(prev,next);
  head.append(grip,title,controls);card.append(head);
  const form=make("form"),out=make("div",null,"ws-result"),values={};form.id="ws-widget-fields-"+i;
  for(const [k,l,def,min,max] of d.inputs){
   const label=make("label",tr(l)),input=make(Array.isArray(min)?"select":"input");input.name=k;
   if(Array.isArray(min)){for(const option of min)input.append(new Option(tr(rateLabels[option]||option),option));input.value=w.values?.[k]??def}
   else attachNumber(input,w.values?.[k]??def,min,max,tr);
   values[k]=input;label.append(input);form.append(label)
  }
  const options=make("details",null,"ws-widget-options"),summary=make("summary",tr("Widget options")),optionBody=make("div",null,"ws-widget-option-body"),label=make("label",tr("Custom title")),name=make("input");
  name.type="text";name.maxLength=60;name.value=w.label||"";name.placeholder=tr(d.title);label.append(name);optionBody.append(label);
  const labelSave=button("Save title",()=>{w.label=name.value.trim().slice(0,60);persistWidgets();renderWidgets();widgetFocus(i)});
  const clone=button("Duplicate widget",()=>{widgets=duplicateWidget(widgets,i);persistWidgets();renderWidgets();widgetFocus(i+1)});clone.disabled=widgets.length>=WIDGET_LIMIT;
  const reset=button("Reset inputs",()=>{w.values=defaultsFor(w.kind);persistWidgets();renderWidgets();widgetFocus(i)});
  const remove=button("Remove",()=>{widgets.splice(i,1);persistWidgets();renderWidgets();widgetFocus(Math.min(i,widgets.length-1))});
  const actionRow=make("div",null,"ws-toolbar");const full=make("a",tr("Open full calculator"),"button button-outline");full.href=calculatorHref(w.kind,d,w.values,getCurrency(),CURRENCIES);actionRow.append(labelSave,clone,reset,remove,full);optionBody.append(actionRow);options.append(summary,optionBody);
  const toggle=button(w.collapsed?"Expand widget":"Collapse widget",()=>{w.collapsed=!w.collapsed;persistWidgets();form.hidden=w.collapsed;toggle.textContent=tr(w.collapsed?"Expand widget":"Collapse widget");toggle.setAttribute("aria-expanded",String(!w.collapsed))});
  toggle.classList.add("ws-widget-collapse");toggle.setAttribute("aria-controls",form.id);toggle.setAttribute("aria-expanded",String(!w.collapsed));form.hidden=w.collapsed;
  const bar=make("div",null,"ws-widget-bar");bar.append(toggle,options);card.append(bar,form,out);host.append(card);
  function update(save=false){
   out.replaceChildren();const inputValues=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,calculatorValue(v)]));
   try{const r=calculate(w.kind,inputValues);if(save){w.values=inputValues;persistWidgets()}full.href=calculatorHref(w.kind,d,inputValues,getCurrency(),CURRENCIES);
    out.append(make("small",tr(r.rows[0][0])),make("strong",tr(r.rows[0][1])));const dl=make("dl");
    for(const [k,v] of r.rows.slice(1)){const x=make("div");x.append(make("dt",tr(k)),make("dd",tr(v)));dl.append(x)}
    out.append(dl,make("small",tr(r.note)))
   }catch(e){full.href="/tools/"+w.kind+"/";out.append(make("small",tr(e.message)))}
  }
  form.oninput=()=>update(true);form.onsubmit=e=>{e.preventDefault();update(true)};
  attachWidgetDrag(grip,card,host,i,reorderWidget);update()
 }
}
const picker=$("ws-widget-dialog");
function renderPicker(){
 const host=$("ws-widget-picker");host.replaceChildren();$("ws-picker-count").textContent=widgetCount()+" "+tr("slots used");
 for(const [kind,d] of Object.entries(definitions)){
  if(widgetQuery&&![d.title,d.description,tr(d.title),tr(d.description)].join(" ").toLocaleLowerCase(language()).includes(widgetQuery))continue;
  const card=make("article",null,"ws-picker-card"),count=widgets.filter(w=>w.kind===kind).length;
  card.append(make("strong",tr(d.title)),make("p",tr(d.description)),make("small",count?count+" "+tr("on dashboard"):tr("Not added")));
  const b=button("+ Add to dashboard",()=>{if(widgets.length>=WIDGET_LIMIT)return;widgets.push(newWidget(kind));persistWidgets();renderWidgets();renderPicker();const next=[...host.querySelectorAll("button")].find(el=>el.dataset.kind===kind&&!el.disabled);(next||$("ws-dialog-done")).focus()});
  b.dataset.kind=kind;b.disabled=widgets.length>=WIDGET_LIMIT;card.append(b);host.append(card)
 }
 if(!host.children.length)host.append(make("p",tr("No matching calculators"),"ws-empty"));
 for(const b of document.querySelectorAll("[data-widget-pack]"))b.disabled=addPack(widgets,b.dataset.widgetPack).length===widgets.length
}
$("ws-widget-search").oninput=e=>{widgetQuery=e.target.value.trim().toLocaleLowerCase(language());renderPicker()};
for(const b of document.querySelectorAll("[data-widget-pack]"))b.onclick=()=>{widgets=addPack(widgets,b.dataset.widgetPack);persistWidgets();renderWidgets();renderPicker();$("ws-dialog-done").focus()};
for(const [id,collapsed] of [["ws-collapse-widgets",true],["ws-expand-widgets",false]])$(id).onclick=()=>{for(const w of widgets)w.collapsed=collapsed;persistWidgets();renderWidgets()};
$("ws-add-widget").onclick=()=>{widgetQuery="";$("ws-widget-search").value="";renderPicker();picker.showModal();$("ws-widget-search").focus()};
$("ws-dialog-close").onclick=$("ws-dialog-done").onclick=()=>picker.close();
picker.addEventListener("close",()=>{($("ws-add-widget").disabled?$("ws-collapse-widgets"):$("ws-add-widget")).focus()});
$("ws-new-collection").onclick=()=>{$("ws-collection-form").hidden=false;$("ws-new-collection").hidden=true;$("ws-collection-name").focus()};
$("ws-cancel-collection").onclick=()=>{$("ws-collection-form").hidden=true;$("ws-new-collection").hidden=false;$("ws-new-collection").focus()};
let workspaceMode="overview";
const wsRoot=document.querySelector("main.ws");
function selectWorkspaceMode(mode,load=true){if(!["overview","resources","analytics","calculators","settings"].includes(mode))return;workspaceMode=mode;wsRoot.dataset.mode=mode;$("ws-settings").hidden=mode!=="settings";$("ws-overview-guide").hidden=mode!=="overview";for(const b of document.querySelectorAll("[data-ws-mode]"))b.setAttribute("aria-pressed",String(b.dataset.wsMode===mode));if(mode==="analytics"||mode==="calculators"){const toggle=document.querySelector('[data-panel-toggle="ws-'+mode+'"]');if(toggle?.getAttribute("aria-expanded")==="false")toggle.click()}if(mode==="analytics"&&ready&&load)requestHistory()}
function openGameAnalytics(x){if(busy)return;selectWorkspaceMode("analytics",false);$("ws-history-game").value=x.rowId;renderHistoryOptions();analyticsTab="overview";showExtra();requestHistory();$("ws-analytics").scrollIntoView({block:"start"})}
for(const b of document.querySelectorAll("[data-ws-mode]"))b.onclick=()=>selectWorkspaceMode(b.dataset.wsMode);
for(const b of document.querySelectorAll("[data-ws-open]"))b.onclick=()=>{selectWorkspaceMode(b.dataset.wsOpen);document.querySelector("[data-ws-mode="+b.dataset.wsOpen+"]")?.focus()};
$("ws-open-appearance").onclick=()=>document.querySelector(".settings-trigger")?.click();
$("ws-reset-layout").onclick=()=>{resourceSort="saved";resourceLayout="grid";saveListPrefs();render();$("ws-layout-status").textContent=tr("Resource layout reset.")};
$("ws-account-action").onclick=()=>$(account?"roblox-logout":"roblox-login").click();
selectWorkspaceMode("overview");
$("ws-search").placeholder=tr("Search saved resources…");$("ws-collection-search").placeholder=tr("Search collections…");
for(const el of document.querySelectorAll("[data-ws-localize]"))el.textContent=tr(el.textContent.trim());
for(const el of document.querySelectorAll("[data-ws-label]"))el.setAttribute("aria-label",tr(el.dataset.wsLabel));


async function enableCloudPreferences(client,owner){
 const details=$("ws-cloud-preferences"),host=$("ws-cloud-preferences-panel");if(!details||!host)return;
 const [{mountPreferencesSync,preferencePanelTitle},{preferenceService,preferenceController}]=await Promise.all([import("./preferences-sync-panel.mjs?v=1"),import("./preferences-sync-service.mjs?v=1")]);
 const verified=await client.auth.getUser();if(verified.error||verified.data?.user?.id!==owner)return;
 let dispose=null,closed=false;
 const hide=()=>{closed=true;dispose?.();dispose=null;details.hidden=true;details.open=false};
 client.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"||!session?.user||session.user.id!==owner)hide()});
 details.querySelector("summary").textContent=preferencePanelTitle(language());
 details.addEventListener("toggle",()=>{if(closed||!details.open||dispose)return;try{dispose=mountPreferencesSync(host,preferenceController(preferenceService(client,owner),localStorage),{language:language(),autoReload:true})}catch{hide()}});
 if(!closed)details.hidden=false;
}
renderWidgets();render();
async function syncCloud(){
 if(!account||busy)return;const owner=account.id;busy=true;renderLimits();
 try{
  await loadCloud();if(account?.id!==owner)return;
  ready=true;$("account-status").textContent=tr("Cloud workspace");
  await Promise.all([initializeRetention().catch(()=>{$("ws-history-status").textContent=tr("Analytics retention settings unavailable.")}),loadTracking().catch(()=>{$("ws-history-status").textContent=tr("Automatic tracking unavailable.")})]);
  if(account?.id!==owner)return;render();if(workspaceMode==="analytics")void requestHistory();status("Workspace synced.")
 }catch{
  if(account?.id===owner){$("account-status").textContent=tr("Cloud unavailable. Use Sync to retry.");status("Cloud unavailable. Use Sync to retry.")}
 }finally{busy=false;renderLimits()}
}
try{
 const auth=await import("./workspace-auth.mjs?v=1");cloud=auth.sb;
 $("roblox-login").onclick=async()=>{try{check(await auth.login())}catch{$("account-status").textContent=tr("Sign-in failed. Please retry.")}};
 $("roblox-logout").onclick=async()=>{
  if(!account||busy)return;busy=true;renderLimits();
  try{check(await cloud.auth.signOut({scope:"local"}));location.replace("/workspace/")}catch{$("account-status").textContent=tr("Sign-out failed. Please retry.");busy=false;renderLimits()}
 };
 const session=check(await cloud.auth.getSession()).session;
 if(session){
  account=check(await cloud.auth.getUser()).user;const owner=account.id;
  cloud.auth.onAuthStateChange((e,session)=>{if(account&&(e==="SIGNED_OUT"||session?.user?.id!==account.id)){ready=false;cancelHydration();historyGeneration++;analyticsRequest++;items=[];collections=[];tracking=[];account=null;render();location.replace("/workspace/")}});
  void enableCloudPreferences(cloud,owner).catch(()=>{});items=[];render();
  const identity=account.identities?.find(x=>x.provider==="custom:roblox"),m=identity?.identity_data||account.user_metadata||{},username=m.preferred_username||m.user_name||m.username;
  $("ws-name").textContent=m.nickname||m.full_name||m.name||username||tr("Roblox account");$("ws-handle").textContent=username?"@"+username:"";
  const avatar=image(m.picture||m.avatar_url);if(avatar){$("ws-avatar").src=avatar;$("ws-avatar").hidden=false}
  $("roblox-login").hidden=true;$("roblox-logout").hidden=false;$("sync").hidden=false;$("ws-new-collection").hidden=false;
  $("account-status").textContent=tr("Cloud workspace");await syncCloud();
  const id=String(identity?.id||m.sub||"");
  if(account?.id===owner&&/^\d+$/.test(id)&&Number.isSafeInteger(Number(id))){
   fetch("https://api.roprofile.fun/api/profile?"+new URLSearchParams({id,compact:"true"}),{signal:AbortSignal.timeout(12000)}).then(r=>r.ok?r.json():null).then(d=>{if(account?.id===owner&&d?.user?.verified===true&&String(d.user.id)===id){const badge=make("span",tr("✓"),"ws-badge");badge.title=tr("Roblox Verified Badge");$("ws-name").append(badge)}}).catch(()=>{})
  }
 }else{$("account-status").textContent=tr("Guest · Local storage");$("roblox-login").disabled=false;ready=true;void hydrateResources()}
}catch{
 $("account-status").textContent=tr(account?"Cloud unavailable. Use Sync to retry.":"Cloud unavailable. Local workspace remains available.");if(!account){ready=true;void hydrateResources()}
}
renderLimits();renderHistoryOptions();
const incoming=workspaceIntent(location.search);if(incoming){selectWorkspaceMode("resources",false);switchView("all");const existing=items.find(x=>x.kind===incoming.kind&&x.id===incoming.id);if(existing){$("ws-search").value=incoming.id;render();status("Resource already saved.")}else{$("kind").value=incoming.kind;$("resource").value=incoming.id;status("Resource prepared. Select Add resource to save it.")}if(ready)history.replaceState(history.state,"",location.pathname+location.hash)}
