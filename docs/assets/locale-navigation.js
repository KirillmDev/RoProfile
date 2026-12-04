/* Explicitly enabled by localized static documents. Never auto-redirect visitors. */
(()=>{
"use strict";
const config=document.currentScript?.dataset;
const languages=new Set(["en","uk","ru"]),language=config?.locale,route=config?.route;
if(!languages.has(language)||typeof route!=="string"||!/^\/(?:[a-z0-9-]+\/)*$/.test(route)||/^\/(uk|ru)\//.test(route))return;
const pathFor=lang=>languages.has(lang)?(lang==="en"?route:"/"+lang+route):null;
if(location.pathname!==pathFor(language))return;
function target(next){const path=pathFor(next);return path?path+location.search+location.hash:null}
function navigate(next){const url=target(next);if(!url)return false;if(next!==language)location.assign(url);return true}
// Synchronize older modules which still read the local preference, before they initialize.
try{const key="roprofile.appearance.v1";const stored=JSON.parse(localStorage.getItem(key)||"{}");if(stored?.language!==language)localStorage.setItem(key,JSON.stringify({...stored,language}));}catch{}
const known=new Set((config.routes||route).split(" ").filter(p=>/^\/(?:[a-z0-9-]+\/)*$/.test(p)));
function localHref(href){
 try{const u=new URL(href,location.href);if(u.origin!==location.origin||language==="en"||!known.has(u.pathname))return href;return "/"+language+u.pathname+u.search+u.hash}catch{return href}
}
function follow(event){const a=event.target?.closest?.("a[href]");if(!a||a.hasAttribute("download")||a.hasAttribute("data-no-localize"))return;const href=a.getAttribute("href"),next=localHref(href);if(next!==href)a.setAttribute("href",next)}
// Dynamic search, favorites and connected-tool anchors keep the active locale.
document.addEventListener?.("pointerdown",follow,true);
document.addEventListener?.("click",follow,true);
window.rpLocaleNavigation=Object.freeze({language,route,target,navigate,localHref});
})();
