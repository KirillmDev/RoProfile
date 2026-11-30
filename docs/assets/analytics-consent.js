/* Optional analytics only. GTM is never fetched before opt-in. */
(function(){
"use strict";
const key="roprofile.analytics.v1",id="GTM-TL9MS6T8";
let choice=null,loaded=false;
try{choice=localStorage.getItem(key);}catch{}
if(!["allow","deny"].includes(choice))choice=null;
window.dataLayer=window.dataLayer||[];
function gtag(){window.dataLayer.push(arguments);}
const denied={ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied"};
gtag("consent","default",denied);
gtag("set","allow_google_signals",false);
gtag("set","allow_ad_personalization_signals",false);
function load(){if(loaded)return;loaded=true;gtag("consent","update",{...denied,analytics_storage:"granted"});window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});const s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtm.js?id="+id;document.head.append(s);}
function clearCookies(){for(const c of document.cookie.split(";")){const name=c.split("=")[0].trim();if(/^(_ga(?:_|$)|_gid$|_gat(?:_|$))/.test(name)){for(const domain of ["",location.hostname,"roprofile.fun",".roprofile.fun"]){document.cookie=name+"=; Max-Age=0; path=/"+(domain?"; domain="+domain:"")+"; Secure; SameSite=Lax";}}}}
function save(v){choice=v;try{localStorage.setItem(key,v);}catch{}if(v==="allow")load();else{gtag("consent","update",denied);clearCookies();if(loaded){location.reload();return;}}panel.hidden=true;settings.setAttribute("aria-expanded","false");settings.focus();}
const panel=document.createElement("section");panel.className="rp-analytics-panel";panel.setAttribute("aria-label","Optional analytics");panel.id="rp-analytics-panel";panel.hidden=choice!==null;
const heading=document.createElement("h2");heading.textContent="Analytics preferences";const description=document.createElement("p");description.textContent="Optional Google Analytics helps us understand which pages are useful. You can decline without losing any features.";const link=document.createElement("a");link.href="/privacy/";link.textContent="Privacy policy";description.append(" ",link);
const actions=document.createElement("div");actions.className="rp-analytics-actions";for(const [v,title] of [["deny","Decline"],["allow","Allow analytics"]]){const b=document.createElement("button");b.type="button";b.textContent=title;b.addEventListener("click",()=>save(v));actions.append(b);}panel.append(heading,description,actions);document.body.append(panel);
const settings=document.createElement("button");settings.type="button";settings.className="rp-analytics-settings";settings.textContent="Analytics preferences";settings.setAttribute("aria-controls",panel.id);settings.setAttribute("aria-expanded",String(!panel.hidden));settings.addEventListener("click",()=>{panel.hidden=!panel.hidden;settings.setAttribute("aria-expanded",String(!panel.hidden));if(!panel.hidden)actions.firstElementChild.focus();});(document.querySelector(".footer-bottom")||document.querySelector("footer")||document.body).append(settings);
if(choice==="allow")load();
})();
