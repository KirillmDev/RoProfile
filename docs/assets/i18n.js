/* First localization release: exact UI strings, never translate Roblox-provided content. */
(()=>{"use strict";
function language(){try{const p=JSON.parse(localStorage.getItem("roprofile.appearance.v1")||"{}");return ["uk","ru"].includes(p.language)?p.language:"en";}catch{return "en";}}
window.rpTranslate=s=>s;
const ready=import("/assets/locales.mjs?v=2.2.2").then(({tr})=>{window.rpTranslate=s=>tr(language(),s);});
function translate(){
 const lang=language();document.documentElement.lang=lang; if(lang==="en")return;
 const selectors=".site-nav,.site-footer,.rp-settings,.rp-search-panel,.rp-command-toolbar,#command-grid,.page-title,.page-lead,.eyebrow,.command-grid,.explorer-form,.desktop-install,.settings-trigger,.mobile-toggle,.rp-analytics-panel,.rp-analytics-settings,.calc-layout,.calculator-main";
 for(const root of document.querySelectorAll(selectors)){
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest("script,style,code,[data-no-translate]")?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});let n;while(n=walker.nextNode()){const key=n.nodeValue.trim();const t=window.rpTranslate(key);if(t!==key)n.nodeValue=n.nodeValue.replace(key,t);}
  for(const e of [root,...root.querySelectorAll("[placeholder],[aria-label],[title]")])for(const a of ["placeholder","aria-label","title"]){const v=e.getAttribute(a);if(v)e.setAttribute(a,window.rpTranslate(v));}
 }
}
const dom=new Promise(resolve=>document.readyState==="loading"?document.addEventListener("DOMContentLoaded",resolve,{once:true}):resolve());Promise.all([ready,dom]).then(()=>{translate();document.dispatchEvent(new Event("rp-language-ready"));});
})();
