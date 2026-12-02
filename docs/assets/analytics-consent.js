/* Optional analytics only. GTM is never fetched before opt-in. */
(function(){
"use strict";
const key="roprofile.analytics.v2",id="GTM-TL9MS6T8";
let choice=null,loaded=false,counted=false;
try{choice=localStorage.getItem(key);if(choice===null&&localStorage.getItem("roprofile.analytics.v1")==="deny")choice="deny";}catch{}
if(!["allow","deny"].includes(choice))choice=null;
window.dataLayer=window.dataLayer||[];
function gtag(){window.dataLayer.push(arguments);}
const denied={ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied"};
gtag("consent","default",denied);
gtag("set","allow_google_signals",false);
gtag("set","allow_ad_personalization_signals",false);
function countPage(){if(counted||choice!=="allow"||!["roprofile.fun","www.roprofile.fun"].includes(location.hostname))return;counted=true;const p=location.pathname.split("/").filter(Boolean)[0]||"home",section=({home:"home",explorer:"explorer",tools:"calculators",workspace:"workspace",playground:"playground",discord:"discord",commands:"discord"})[p]||"other";fetch("https://api.roprofile.fun/api/platform-view?section="+encodeURIComponent(section),{method:"POST",credentials:"omit",referrerPolicy:"no-referrer",keepalive:true}).catch(()=>{});}
function load(){countPage();if(loaded)return;loaded=true;gtag("consent","update",{...denied,analytics_storage:"granted"});window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});const s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtm.js?id="+id;document.head.append(s);}
function clearCookies(){for(const c of document.cookie.split(";")){const name=c.split("=")[0].trim();if(/^(_ga(?:_|$)|_gid$|_gat(?:_|$))/.test(name)){for(const domain of ["",location.hostname,"roprofile.fun",".roprofile.fun"]){document.cookie=name+"=; Max-Age=0; path=/"+(domain?"; domain="+domain:"")+"; Secure; SameSite=Lax";}}}}
function save(v){choice=v;try{localStorage.setItem(key,v);localStorage.setItem("roprofile.analytics.v1",v);}catch{}if(v==="allow")load();else{gtag("consent","update",denied);clearCookies();if(loaded){location.reload();return;}}panel.hidden=true;settings.setAttribute("aria-expanded","false");settings.focus();}
const panel=document.createElement("section");panel.className="rp-analytics-panel";panel.setAttribute("aria-label","Optional analytics");panel.id="rp-analytics-panel";panel.hidden=choice!==null;
const heading=document.createElement("h2");heading.textContent="Analytics preferences";const description=document.createElement("p");description.textContent="Optional Google Analytics and aggregate page counts help us understand which tools are useful. You can decline without losing any features.";const link=document.createElement("a");link.href="/privacy/";link.textContent="Privacy policy";description.append(" ",link);
const actions=document.createElement("div");actions.className="rp-analytics-actions";for(const [v,title] of [["deny","Decline"],["allow","Allow analytics"]]){const b=document.createElement("button");b.type="button";b.textContent=title;b.addEventListener("click",()=>save(v));actions.append(b);}panel.append(heading,description,actions);document.body.append(panel);
const settings=document.createElement("button");settings.type="button";settings.className="rp-analytics-settings";settings.textContent="Analytics preferences";settings.setAttribute("aria-controls",panel.id);settings.setAttribute("aria-expanded",String(!panel.hidden));settings.addEventListener("click",()=>{panel.hidden=!panel.hidden;settings.setAttribute("aria-expanded",String(!panel.hidden));if(!panel.hidden)actions.firstElementChild.focus();});(document.querySelector(".footer-bottom")||document.querySelector("footer")||document.body).append(settings);
const calculators=["tax","reversetax","devex","split","revenue","ugcprofit"],commands=["profile","robux","avatar","banner","userid","compare","botinfo","ping","help","game","group","asset","limited","bundle","badge","gamepass",...calculators];
const allowed={add_to_discord:["website"],profile_search:["profile","compare","robux"],calculator_used:calculators,result_copied:calculators,command_copied:commands};
window.roprofileTrack=function(event,tool){if(choice!=="allow"||!loaded||!Object.hasOwn(allowed,event)||!allowed[event].includes(tool))return false;window.dataLayer.push({event,tool_name:tool});return true;};
document.addEventListener("click",function(e){const a=e.target.closest?.("a[href]");if(!a)return;try{const u=new URL(a.href);if(u.origin==="https://discord.com"&&u.pathname==="/oauth2/authorize"&&u.searchParams.get("client_id")==="1576901721110609971")window.roprofileTrack("add_to_discord","website");}catch{}},true);
if(choice==="allow")load();
})();
