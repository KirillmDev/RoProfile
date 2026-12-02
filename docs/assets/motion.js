/* Shared, optional motion. No layout changes or delayed result values. */
(()=>{
"use strict";
const root=document.documentElement,reduced=matchMedia("(prefers-reduced-motion: reduce)");
const active=new Set(),byElement=new WeakMap(),enabled=()=>root.dataset.motion==="on"&&!reduced.matches;
function cancel(el){const a=byElement.get(el);if(a){a.cancel();active.delete(a);byElement.delete(el)}}
function play(el,frames,options={}){if(!el?.isConnected||!enabled()||typeof el.animate!=="function")return;cancel(el);const a=el.animate(frames,{duration:220,easing:"cubic-bezier(.2,.75,.25,1)",...options});active.add(a);byElement.set(el,a);const clean=()=>{active.delete(a);if(byElement.get(el)===a)byElement.delete(el)};a.onfinish=clean;a.oncancel=clean}
function enter(el,delay=0){play(el,[{opacity:.68,transform:"translateY(7px)"},{opacity:1,transform:"translateY(0)"}],{duration:270,delay:Math.min(120,delay)})}
function value(el,delay=0){play(el,[{opacity:.7,transform:"translateY(4px)"},{opacity:1,transform:"translateY(0)"}],{duration:190,delay:Math.min(80,delay)})}
window.rpMotion={enabled,enter,value,cancel};
function stop(){if(!enabled()){for(const a of [...active])a.cancel();active.clear()}}
new MutationObserver(stop).observe(root,{attributes:true,attributeFilter:["data-motion"]});reduced.addEventListener?.("change",stop);
function start(){
 const selector=".rp-home-tool,.rp-home-card,.rp-home-section,.rp-platform-hero,.calc-panel,.calc-directory .command-card,.st-panel,.pg-panel,.ws-kpi,.ws-resource-card,.ws-widget,.ws-analytics-kpi,.ws-insight-panel,.explorer-result-header,.ex-field,.tr-inventory .tr-panel,.tr-summary .tr-panel,.tr-grid .tr-panel,.catalog-card,.rp-trading .ws-live-chart,.profile-result,.rp-stat-card,.rp-stats-card,[data-stat]";
 const seen=new WeakSet(),pending=new Set();
 const observer="IntersectionObserver"in window?new IntersectionObserver(entries=>{let i=0;for(const e of entries){if(!e.isIntersecting)continue;observer.unobserve(e.target);if(e.target.closest(".reveal-in,.rp-revealed")||e.target.matches(".command-card"))continue;enter(e.target,(i++%5)*30)}},{threshold:.08}):null;
 function watch(el){if(!observer||seen.has(el))return;seen.add(el);observer.observe(el)}
 function collect(node){if(node.nodeType!==1)return;if(node.matches(selector))watch(node);for(const el of node.querySelectorAll(selector))watch(el)}
 collect(document.body);
 let scheduled=false;
 const results="#explorer-result,#lookup-result,#api-output,#pg-inspector,#studio-tool .st-output,#ws-history-chart,#ws-analytics-extra,.ws-result,[data-stat]";
 const changed=new Set();
 function flush(){scheduled=false;for(const node of pending){if(node.isConnected)collect(node)}pending.clear();let i=0;for(const el of changed){if(i>=12)break;if(el.isConnected&&!el.hidden&&el.getClientRects().length){if(el.matches("[data-stat]"))value(el,(i++%4)*20);else enter(el,(i++%4)*20)}}changed.clear()}
 new MutationObserver(records=>{for(const r of records){for(const node of r.addedNodes)if(node.nodeType===1&&pending.size<100)pending.add(node);const target=r.target.nodeType===1?r.target:r.target.parentElement;const result=target?.closest(results);if(result&&changed.size<12&&!result.querySelector(".ex-status[data-type=loading],.lookup-loading"))changed.add(result)}if(!scheduled&&(pending.size||changed.size)){scheduled=true;requestAnimationFrame(flush)}}).observe(document.body,{childList:true,subtree:true});
 document.addEventListener("input",e=>{const el=e.target;if(!el.matches?.("input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=hidden]),textarea")||e.isComposing)return;play(el,[{color:"var(--accent)"},{color:"var(--text)"}],{duration:150})});
 document.addEventListener("change",e=>{if(e.target.matches?.("select"))value(e.target)});
 document.addEventListener("toggle",e=>{if(e.target.matches?.("details[open]")){const content=[...e.target.children].find(x=>x.tagName!=="SUMMARY");if(content)enter(content)}},true);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
