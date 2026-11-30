/* Local appearance preferences; no network requests. */
(function(){
"use strict";
const root=document.documentElement,key="roprofile.appearance.v1";
const defaults={theme:"dark",accent:"blue",motion:"system",density:"comfortable"};
const allowed={theme:["dark","light","system"],accent:["blue","violet","teal"],motion:["system","on","off"],density:["comfortable","compact"]};
let prefs={...defaults};try{const saved=JSON.parse(localStorage.getItem(key)||"{}");for(const k in allowed)if(allowed[k].includes(saved?.[k]))prefs[k]=saved[k];}catch{}
const scheme=matchMedia("(prefers-color-scheme: dark)"),reduced=matchMedia("(prefers-reduced-motion: reduce)");
function apply(){root.dataset.theme=prefs.theme==="system"?(scheme.matches?"dark":"light"):prefs.theme;root.dataset.accent=prefs.accent;root.dataset.motion=prefs.motion==="off"||reduced.matches?"off":"on";root.dataset.density=prefs.density;const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=root.dataset.theme==="light"?"#f4f7fc":"#070b16";}
function save(){try{localStorage.setItem(key,JSON.stringify(prefs));}catch{}apply();}
apply();scheme.addEventListener?.("change",apply);reduced.addEventListener?.("change",apply);
document.addEventListener("DOMContentLoaded",()=>{
 const dialog=document.getElementById("preferences"),trigger=document.querySelector(".settings-trigger");
 const sync=()=>document.querySelectorAll("[data-pref]").forEach(el=>{el.value=prefs[el.dataset.pref];});
 if(dialog&&trigger){trigger.addEventListener("click",()=>{sync();dialog.showModal();});dialog.querySelectorAll(".settings-close,[data-close-preferences]").forEach(b=>b.addEventListener("click",()=>dialog.close()));dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});dialog.addEventListener("close",()=>trigger.focus());dialog.querySelectorAll("[data-pref]").forEach(el=>el.addEventListener("change",()=>{const k=el.dataset.pref;if(allowed[k].includes(el.value)){prefs[k]=el.value;save();}}));dialog.querySelector("[data-reset-preferences]").addEventListener("click",()=>{prefs={...defaults};save();sync();});}
 const top=document.querySelector(".back-top");if(top){const update=()=>{top.hidden=window.scrollY<600;};window.addEventListener("scroll",update,{passive:true});update();top.addEventListener("click",()=>window.scrollTo({top:0,behavior:root.dataset.motion==="off"?"instant":"smooth"}));}
 if("IntersectionObserver" in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){if(root.dataset.motion==="on")entry.target.classList.add("reveal-in");observer.unobserve(entry.target);}}),{threshold:.12});document.querySelectorAll(".feature-card,.use-card,.command-card,.lookup-panel,.faq-section,.cta-block").forEach(el=>observer.observe(el));}
});
})();