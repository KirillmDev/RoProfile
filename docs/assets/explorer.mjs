import {classify} from "./search-core.mjs?v=2";
import {iconFor,kindIcons,kindLabels,formatField,safeRobloxUrl,prioritizedFields,assetTypes,recommendedTool,relationHref,fieldRelation,relatedToolLinks} from "./explorer-presentation.mjs?v=3.1";
import {tr as translate} from "./locales.mjs?v=2.4.22";
import {connectedLinks} from "./connected-tools.mjs?v=1";
const tr=s=>{let lang="en";try{lang=JSON.parse(localStorage.getItem("roprofile.appearance.v1")||"{}").language||"en"}catch{}return translate(lang,s)};
const form=document.querySelector(".explorer-form");
if(form){
 const input=document.querySelector("#explorer-id"),status=document.querySelector("#explorer-status"),result=document.querySelector("#explorer-result"),button=form.querySelector('button[type="submit"]'),clear=form.querySelector(".ex-clear");let timer=null,request=0,controller=null;
 const kind=form.dataset.kind,locale=()=>document.documentElement.lang||"en-US";
 const node=(tag,value,cls)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;if(cls)n.className=cls;return n};
 const icon=(name,size=20)=>{const img=node("img",null,"ex-icon");img.src="/assets/icons/"+name+(name==="RobuxWhite"||name==="Verified"?".png":".svg");img.alt="";img.width=img.height=size;img.setAttribute("aria-hidden","true");return img};
 const searchMode=kind==="game"?node("select"):null;
 if(searchMode){const label=node("label",null,"ex-search-mode");label.append(node("span",tr("Search by")));searchMode.setAttribute("aria-label",tr("Search by"));for(const [value,title] of [["place","Place ID or Roblox game URL"],["universe","Universe ID"]]){const o=node("option",tr(title));o.value=value;searchMode.append(o)}label.append(searchMode);form.querySelector(".ex-query-options")?.prepend(label);searchMode.onchange=()=>{const title=tr(searchMode.value==="universe"?"Universe ID":"Place ID or Roblox game URL");form.querySelector('label[for="explorer-id"]').textContent=title;input.placeholder=title;input.inputMode=searchMode.value==="universe"?"numeric":"text"}}
 function message(text,type="info"){status.replaceChildren();status.hidden=!text;if(!text)return;status.className="ex-status";status.dataset.type=type;status.append(icon(({loading:"Loader",error:"Error",success:"Success",info:"Information",warning:"Warning"})[type]||"Information"),node("span",tr(text)))}
 function recommend(target){status.replaceChildren();status.hidden=false;status.className="ex-status";status.dataset.type="warning";const link=node("a",null,"button button-outline ex-inline");link.href="/explorer/"+target.kind+"/?id="+encodeURIComponent(target.id);link.append(icon(kindIcons[target.kind]||"Explorer",18),node("span",tr("Open correct explorer")+" · "+tr(kindLabels[target.kind]||target.kind)));status.append(icon("Warning",20),node("span",tr("This resource belongs in another explorer.")),link)}
 function action(label,name,fn,small=false){const b=node("button",null,small?"ex-copy":"button button-outline ex-inline");b.type="button";b.append(icon(name,small?16:18));if(!small)b.append(node("span",tr(label)));b.title=b.getAttribute("aria-label")||tr(label);b.setAttribute("aria-label",tr(label));b.onclick=async()=>{try{await fn(b)}catch{message("Unable to complete action. Try again.","error")}};return b}
 async function copy(value,b){try{await navigator.clipboard.writeText(String(value));const prev=b.title;b.title=tr("Copied!");b.setAttribute("aria-label",tr("Copied!"));message("Copied!","success");setTimeout(()=>{b.title=prev;b.setAttribute("aria-label",prev)},1500)}catch{message("Clipboard unavailable. Select and copy the value manually.","warning")}}
 function download(data){const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"})),a=node("a");a.href=u;a.download="roprofile-"+kind+".json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
 function section(label,entries,featured=false,data={}){if(!entries.length)return;const wrap=node("section",null,"ex-data-section");wrap.append(node("h3",tr(label)));const fields=node("dl",null,"explorer-fields"+(featured?" ex-featured":""));for(const [k,v] of entries){const item=node("div",null,"ex-field"),dt=node("dt");dt.append(icon(iconFor(k),18),node("span",tr(k)));const dd=node("dd",k==="Asset type ID"&&assetTypes[v]?tr(assetTypes[v])+" ("+v+")":formatField(k,v,locale(),tr));const relation=fieldRelation(kind,k,v,data),href=relationHref(relation);if(href){const link=node("a",null,"ex-field-link");link.href=href;link.append(node("span",v==null?(relation.name||String(relation.id??relation.universeId)):dd.textContent),icon("Link",15));dd.replaceChildren(link)}if(v==null&&!href)item.dataset.missing="true";if(typeof v==="boolean")item.dataset.flag=String(v);if(typeof v==="string"&&["Created","Updated"].includes(k))dd.title=v;item.append(dt,dd);if(v!=null&&k.endsWith("ID")){item.append(action("Copy "+k,"Copy",b=>copy(v,b),true));item.classList.add("ex-has-copy")}fields.append(item)}wrap.append(fields);result.append(wrap)}
 function relationCard(role,ref,signal){const href=relationHref(ref);if(!href||!["profile","group"].includes(ref.kind))return null;
 const wrap=node("section",null,"ex-data-section ex-relation-section");wrap.append(node("h3",tr(role)));const link=node("a",null,"ex-relation-card");link.href=href;
 const preview=node("div",null,"ex-relation-preview"),meta=node("div",null,"ex-relation-meta"),type=node("small",tr(kindLabels[ref.kind])),title=node("strong"),details=node("div",null,"ex-relation-stats"),note=node("small",tr("Loading related details…"),"ex-relation-note");
 function setImage(value){const url=safeRobloxUrl(value,true);preview.replaceChildren(icon(kindIcons[ref.kind],30));if(url){const img=node("img",null,"ex-relation-image");img.alt="";img.onload=()=>{preview.replaceChildren(img)};img.onerror=()=>{};img.src=url}}
 function setIdentity(name,verified){title.replaceChildren(node("span",name||String(ref.id)));if(verified===true){const badge=icon("Verified",18);badge.title=tr("Verified");badge.setAttribute("aria-hidden","false");badge.alt=tr("Verified");title.append(badge)}}
 function metric(name,value){if(!Number.isSafeInteger(value)||value<0)return;const x=node("span");x.append(icon(iconFor(name),15),node("span",tr(name)+": "+value.toLocaleString(locale())));details.append(x)}
 setImage(null);setIdentity(ref.name,ref.verified);meta.append(type,title,details,note);const open=node("span",null,"ex-relation-open");open.append(node("span",tr("Open related explorer")),icon("Link",18));link.append(preview,meta,open);wrap.append(link);
 async function enrich(){try{const res=await fetch("https://api.roprofile.fun/api/"+ref.kind+"?"+new URLSearchParams({id:String(ref.id)}),{signal:AbortSignal.any([signal,AbortSignal.timeout(10000)])});if(!res.ok)throw Error("Unavailable");const data=await res.json();if(signal.aborted||!wrap.isConnected)return;
 if(ref.kind==="group"){if(String(data.id)!==String(ref.id))throw Error("Mismatch");setIdentity(data.name||ref.name,data.fields?.Verified??ref.verified);setImage(data.image);metric("Members",data.fields?.Members)}
 else{if(String(data.user?.id)!==String(ref.id))throw Error("Mismatch");const u=data.user;setIdentity(u.displayName&&u.username&&u.displayName!==u.username?u.displayName+" (@"+u.username+")":u.username||ref.name,u.verified??ref.verified);setImage(data.stats?.avatar);metric("Followers",data.stats?.followers)}
 if(data.cache?.stale){note.textContent=tr("Cached data: some information may be outdated.")}else note.hidden=true;window.rpMotion?.value(title);
 }catch{if(!signal.aborted&&wrap.isConnected)note.textContent=tr("Additional details temporarily unavailable")}}
 return {wrap,enrich}
 }
 function saleLocationSection(d){const loc=d.saleLocation;if(!loc||!["asset","limited"].includes(kind))return;const wrap=node("section",null,"ex-data-section ex-sale-location");wrap.append(node("h3",tr("Sale Location")));const summary=node("div",null,"ex-sale-summary");summary.append(icon("Game",22),node("strong",tr(loc.type||"Sale location type unavailable")));wrap.append(summary);
 const games=Array.isArray(loc.games)?loc.games:[],list=node("div",null,"ex-sale-games");
 for(const game of games){if(!game||typeof game!=="object")continue;const href=relationHref({kind:"game",universeId:game.universeId});if(!href)continue;const row=node("div",null,"ex-sale-game"),link=node("a",null,"ex-sale-game-link");link.href=href;const info=node("div");info.append(node("strong",game.name||tr("Experience")+" "+game.universeId),node("small",tr("Universe ID")+": "+game.universeId));link.append(icon("Game",24),info,icon("Link",16));row.append(link);if(Number.isSafeInteger(game.rootPlaceId)&&game.rootPlaceId>0){const a=node("a",null,"button button-outline ex-inline");a.href="https://www.roblox.com/games/"+game.rootPlaceId;a.target="_blank";a.rel="noopener noreferrer";a.append(icon("ExternalLink",16),node("span",tr("View on Roblox ↗")));row.append(a)}list.append(row)}
 if(list.childElementCount)wrap.append(list);else if(loc.type==="In-game only"||loc.type==="Marketplace and selected experiences")wrap.append(node("p",tr("Roblox did not return a list of eligible experiences."),"ex-sale-note"));
 wrap.append(node("p",tr("Sale locations indicate where original purchases are permitted, not whether copies are currently available or how to claim them."),"ex-sale-note"));result.append(wrap)}
 function show(d,signal,placeInput){result.replaceChildren();const head=node("div",null,"explorer-result-header"),preview=node("div",null,"ex-preview");const image=safeRobloxUrl(d.image,true);const fallback=()=>{preview.replaceChildren(icon(kindIcons[kind]||"Explorer",46));preview.classList.add("ex-placeholder")};fallback();if(image){const img=node("img",null,"ex-resource-image");img.alt=tr("Resource image");img.decoding="async";img.referrerPolicy="no-referrer";img.onload=()=>{if(!signal.aborted){preview.replaceChildren(img);preview.classList.remove("ex-placeholder")}};img.onerror=()=>{if(!signal.aborted)fallback()};img.src=image}const meta=node("div",null,"ex-result-meta"),label=node("div",null,"ex-result-kind");label.append(icon(kindIcons[kind]||"Explorer",17),node("span",tr(kind==="asset"&&assetTypes[d.fields?.["Asset type ID"]]?assetTypes[d.fields["Asset type ID"]]:kindLabels[kind]||kind)));const title=node("h2",d.name||tr("Roblox resource"));if(d.fields?.Verified===true){const verified=icon("Verified",22);verified.title=tr("Verified");verified.alt=tr("Verified");verified.removeAttribute("aria-hidden");title.append(verified)}meta.append(label,title);if(d.cache?.updatedAt&&Number.isFinite(Date.parse(d.cache.updatedAt)))meta.append(node("p",tr("Data updated")+" · "+new Date(d.cache.updatedAt).toLocaleString(locale()),"ex-cache-time"));head.append(preview,meta);result.append(head);
 const toolbar=node("div",null,"ex-toolbar"),url=safeRobloxUrl(d.url);if(url){const a=node("a",null,"button button-primary ex-inline");a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.append(icon("ExternalLink",18),node("span",tr("View on Roblox ↗")));toolbar.append(a);toolbar.append(action("Copy Roblox link","Share",b=>copy(url,b)))}toolbar.append(action("Copy JSON","Copy",b=>copy(JSON.stringify(d,null,2),b)),action("Export JSON","Download",()=>download(d)));for(const tool of [...relatedToolLinks(kind,d),...connectedLinks(kind,d,placeInput)]){const a=node("a",null,"button button-outline ex-inline");a.href=tool.href;a.append(icon(tool.icon,18),node("span",tr(tool.label)));toolbar.append(a)}result.append(toolbar);
 if(d.cache?.stale||d.cache?.partial){const notice=node("div",null,"ex-result-warning");notice.append(icon("Warning",18),node("span",tr(d.cache.stale?"Cached data: some information may be outdated.":"Some fields temporarily unavailable")));result.append(notice)}
 const {featured,details}=prioritizedFields(kind,d.fields);section(kind==="universe"?"Identifiers":"Overview",featured,true,d);const role=kind==="group"?"Owner":"Creator",related=!form.elements.compact?.checked?relationCard(role,d.relations?.[role],signal):null;if(related)result.append(related.wrap);section("Details",details,false,d);saleLocationSection(d);const assets=Array.isArray(d.relations?.items)?d.relations.items.filter(x=>relationHref(x)):[];if(assets.length&&!form.elements.compact?.checked){const section=node("section",null,"ex-data-section"),list=node("div",null,"ex-related-assets");section.append(node("h3",tr("Included assets")));for(const item of assets){const link=node("a",null,"ex-related-asset");link.href=relationHref(item);link.append(icon("Asset",18),node("span",item.name||String(item.id)),icon("Link",15));list.append(link)}section.append(list);result.append(section)}if(d.description){const desc=node("section",null,"ex-description-panel"),h=node("h3",tr("Description")),p=node("p",d.description,"explorer-description");desc.append(h,p);result.append(desc)}result.hidden=false;if(related)void related.enrich();
 }
 clear?.addEventListener("click",()=>{request++;controller?.abort();controller=null;clearInterval(timer);timer=null;input.value="";button.disabled=false;result.hidden=true;result.replaceChildren();form.removeAttribute("aria-busy");message("");input.focus()});
 let spotlightPlayed=false;
 function creatorSpotlight(data,signal){
  if(kind!=="game"||String(data.fields?.["Root Place ID"])!=="111262527555232")return;
  const lang=document.documentElement.lang.split("-")[0];
  const [label,description]=({
   en:["Creator Spotlight","Created by the developer of RoProfile"],
   uk:["Гра від творця","Створено розробником RoProfile"],
   ru:["Игра от создателя","Создано разработчиком RoProfile"]
  })[lang]||["Creator Spotlight","Created by the developer of RoProfile"];
  const badge=node("div",null,"ex-creator-spotlight");
  const star=node("span","✦");star.setAttribute("aria-hidden","true");
  badge.append(star,node("strong",label),node("span",description));
  result.querySelector(".ex-result-meta")?.append(badge);
  if(spotlightPlayed||document.documentElement.dataset.motion==="off"||matchMedia("(prefers-reduced-motion: reduce)").matches||signal.aborted)return;
  spotlightPlayed=true;
  const overlay=node("div",null,"ex-celebration");
  overlay.setAttribute("aria-hidden","true");
  const mobile=matchMedia("(max-width: 600px)").matches;
  overlay.append(node("div",null,"ex-celebration-atmosphere"),node("div",null,"ex-celebration-beam"));
  const stage=node("div",null,"ex-celebration-stage");
  const halo=node("div",null,"ex-celebration-halo");
  halo.append(node("i"),node("i"),node("i"));
  const banner=node("div",null,"ex-celebration-banner"),crest=node("div",null,"ex-celebration-crest");
  const artwork=safeRobloxUrl(data.image,true);
  if(artwork){const img=node("img");img.alt="";img.referrerPolicy="no-referrer";img.src=artwork;img.onerror=()=>crest.replaceChildren(node("span","✦"));crest.append(img)}else crest.append(node("span","✦"));
  const brand=node("div",null,"ex-celebration-brand");brand.append(node("span","✦"),node("small",label));
  banner.append(crest,brand,node("strong",data.name||"Huss Rooms"),node("span",description),node("div",null,"ex-celebration-rule"));
  stage.append(halo,banner);overlay.append(stage);
  const count=mobile?26:44;
  const colors=["#a98aff","#6bcaff","#f3e8ff","#7897ff","#6fe5ef","#d6b8ff"];
  for(let i=0;i<count;i++){
   const p=node("span",null,"ex-celebration-particle"+(i%4===0?" ex-celebration-star":i%4===1?" ex-celebration-diamond":i%4===2?" ex-celebration-spark":""));
   p.style.setProperty("--x",((i*73+17)%100)+"%");
   p.style.setProperty("--drift",((i*47)%241-120)+"px");
   p.style.setProperty("--spin",((i%2?1:-1)*(180+(i*29)%540))+"deg");
   p.style.setProperty("--delay",(420+(i*53)%620)+"ms");
   p.style.setProperty("--duration",(2100+(i*61)%750)+"ms");
   p.style.setProperty("--particle-color",colors[i%colors.length]);
   p.style.setProperty("--size",(5+i%7)+"px");
   overlay.append(p);
  }
  for(let i=0;i<(mobile?12:24);i++){
   const p=node("span",null,"ex-celebration-mote");
   p.style.setProperty("--x",((i*67+13)%100)+"%");
   p.style.setProperty("--y",((i*41+11)%100)+"%");
   p.style.setProperty("--delay",(i*67%600)+"ms");
   overlay.append(p);
  }
  for(let i=0;i<(mobile?14:24);i++){
   const angle=i*Math.PI*2/(mobile?14:24),p=node("span",null,"ex-celebration-ray");
   const radius=(mobile?120:225)+(i%3)*32;
   p.style.setProperty("--dx",Math.cos(angle)*radius+"px");
   p.style.setProperty("--dy",Math.sin(angle)*radius+"px");
   p.style.setProperty("--angle",angle*180/Math.PI+"deg");
   p.style.setProperty("--particle-color",colors[i%colors.length]);
   stage.append(p);
  }
  const header=result.querySelector(".explorer-result-header");
  header?.classList.add("ex-spotlight-active");
  document.body.append(overlay);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let expiry;
  const observer=new MutationObserver(()=>{if(document.documentElement.dataset.motion==="off")cleanup()});
  const cleanup=()=>{clearTimeout(expiry);overlay.remove();header?.classList.remove("ex-spotlight-active");observer.disconnect();reduced.removeEventListener?.("change",motionChanged);signal.removeEventListener("abort",cleanup)};
  const motionChanged=()=>{if(reduced.matches)cleanup()};
  observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-motion"]});
  reduced.addEventListener?.("change",motionChanged);
  expiry=setTimeout(cleanup,4400);
  signal.addEventListener("abort",cleanup,{once:true});
 }
 let scrollNextResult=false;
 function revealLinkedResult(current,signal){
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(current!==request||signal.aborted||result.hidden||!result.isConnected)return;
   const header=document.querySelector(".site-header"),position=header&&getComputedStyle(header).position;
   const offset=position==="sticky"||position==="fixed"?header.getBoundingClientRect().height:0;
   const reduced=document.documentElement.dataset.motion==="off"||matchMedia("(prefers-reduced-motion: reduce)").matches;
   window.scrollTo({top:Math.max(0,window.scrollY+result.getBoundingClientRect().top-offset-16),behavior:reduced?"instant":"smooth"});
  }));
 }
 form.addEventListener("submit",async e=>{e.preventDefault();const autoScroll=scrollNextResult;scrollNextResult=false;const current=++request;controller?.abort();controller=new AbortController();clearInterval(timer);timer=null;button.disabled=true;form.setAttribute("aria-busy","true");result.hidden=true;result.replaceChildren();message("Loading Roblox information…","loading");const activeController=controller,timeout=setTimeout(()=>activeController.abort(),25000);try{const universe=searchMode?.value==="universe";if(universe&&!/^\d+$/.test(input.value.trim()))throw Error("Invalid Universe ID");const parsed=classify(input.value,kind);if(parsed.suggestion){recommend(parsed.suggestion);return}if(parsed.error)throw Error(parsed.error);const params=new URLSearchParams(universe?{universeId:parsed.id}:parsed.username?{username:parsed.username}:{id:parsed.id});params.set("compact",String(form.elements.compact?.checked===true));const r=await fetch("https://api.roprofile.fun/api/"+kind+"?"+params,{signal:activeController.signal});let d;try{d=await r.json()}catch{d={}}if(current!==request)return;if(r.status===429){const wait=Math.max(1,Number(d?.retryAfter)||Number(r.headers.get("Retry-After"))||30),end=Date.now()+wait*1000;const tick=()=>{const s=Math.max(0,Math.ceil((end-Date.now())/1000));message(s?"Temporarily rate limited. Try again in "+s+" seconds.":"You can try again now.",s?"warning":"success");if(!s){clearInterval(timer);timer=null;button.disabled=false}};tick();timer=setInterval(tick,1000);return}if(r.status===422&&kind==="limited"&&parsed.id){recommend({kind:"asset",id:parsed.id});return}if(r.status===404){message("No matching resource found. Check the ID type or paste its official Roblox link.","warning");return}if(!r.ok)throw Error(typeof d?.error==="string"?d.error:"Request failed");if(!d||typeof d!=="object"||Array.isArray(d))throw Error("Invalid resource response.");if(kind==="profile"){const u=d.user,s=d.stats||{};if(!u||!Number.isSafeInteger(Number(u.id))||Number(u.id)<=0)throw Error("Invalid resource response.");d={kind,id:u.id,name:u.displayName+" (@"+u.username+")",description:form.elements.compact?.checked?null:u.description,url:"https://www.roblox.com/users/"+u.id+"/profile",image:s.avatar,fields:{"User ID":u.id,"Created":u.created,"Verified":u.verified,"Followers":s.followers,"Connections":s.connections,"Following":s.following},cache:d.cache}}if(kind!=="profile"&&(d.kind!==kind||!Number.isSafeInteger(Number(d.id))||Number(d.id)<=0||(!["game","universe"].includes(kind)&&String(Number(d.id))!==String(Number(parsed.id)))))throw Error("Invalid resource response.");const target=recommendedTool(kind,d);if(target){recommend(target);return}show(d,activeController.signal,kind==="game"&&!universe?parsed.id:null);message("");if(autoScroll)revealLinkedResult(current,activeController.signal);creatorSpotlight(d,activeController.signal);void import("./navigation.mjs?v=5").then(m=>m.recordResource({kind,id:d.id,name:d.name})).catch(()=>{});}catch(e){if(current===request)message(e.name==="AbortError"?"Request timed out. Try again.":e.message||"Unable to load Roblox data.","error")}finally{clearTimeout(timeout);if(current===request){form.removeAttribute("aria-busy");if(!timer)button.disabled=false}}});
 const params=new URLSearchParams(location.search);const initial=kind==="game"&&params.has("universeId")?params.get("universeId"):params.get("id")??params.get("username");if(kind==="game"&&params.has("universeId")){searchMode.value="universe";searchMode.onchange()}if(initial){input.value=initial;scrollNextResult=kind==="game";form.requestSubmit();scrollNextResult=false}
}
