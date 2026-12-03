import {tr as translate} from "./locales.mjs?v=2.4.14";
const $=s=>document.querySelector(s),enable=$("#pwa-enable"),install=$("#pwa-install"),remove=$("#pwa-remove"),status=$("#pwa-status"),prefix="roprofile-offline-";
const tr=s=>translate(document.documentElement.lang,s);
let pendingPrompt=null,lastMessage="Offline tools are not enabled.";
function message(s){lastMessage=s;status.textContent=tr(s)}
const supported="serviceWorker" in navigator&&"caches" in window&&window.isSecureContext;
const isOwn=r=>r&&[r.active,r.waiting,r.installing].some(w=>w&&new URL(w.scriptURL).pathname==="/sw.js");
async function current(){const r=await navigator.serviceWorker.getRegistration("/app/");return isOwn(r)?r:null}
async function draw(){if(!supported){enable.disabled=true;message("Offline setup is unavailable in this browser.");return}
 try{const r=await current(),names=await caches.keys(),ready=!!r?.active&&names.some(n=>n.startsWith(prefix));remove.hidden=!r&&!names.some(n=>n.startsWith(prefix));enable.disabled=ready;message(ready?"Offline tools are ready on this device.":"Offline tools are not enabled.");}catch{message("Offline setup is unavailable in this browser.")}}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();pendingPrompt=e;install.hidden=false});
window.addEventListener("appinstalled",()=>{pendingPrompt=null;install.hidden=true;message("RoProfile is installed.")});
install.onclick=async()=>{if(!pendingPrompt)return;const p=pendingPrompt;pendingPrompt=null;install.hidden=true;try{await p.prompt();await p.userChoice}catch{message("Use your browser menu to install RoProfile.")}};
function active(reg){return new Promise((resolve,reject)=>{if(reg.active?.state==="activated")return resolve();let timer=setTimeout(()=>reject(Error("timeout")),45000);const watch=()=>{const w=reg.installing||reg.waiting||reg.active;if(!w)return;const change=()=>{if(reg.active?.state==="activated"||w.state==="activated"){clearTimeout(timer);resolve()}else if(w.state==="redundant"){clearTimeout(timer);reject(Error("setup failed"))}};w.addEventListener("statechange",change);change()};reg.addEventListener("updatefound",watch);watch()})}
enable.onclick=async()=>{if(!supported)return;enable.disabled=true;remove.disabled=true;message("Preparing offline tools…");try{const existing=await navigator.serviceWorker.getRegistration("/app/");if(existing&&!isOwn(existing))throw Error("different service worker");const reg=await navigator.serviceWorker.register("/sw.js",{scope:"/",updateViaCache:"none"});await active(reg);await draw()}catch{enable.disabled=false;message("Offline setup failed. Check your connection and retry.")}finally{remove.disabled=false}};
remove.onclick=async()=>{enable.disabled=true;remove.disabled=true;try{const r=await current();if(r)await r.unregister();for(const n of await caches.keys())if(n.startsWith(prefix))await caches.delete(n);remove.hidden=true;enable.disabled=false;message("Offline files removed.")}catch{message("Could not remove offline files. Try again.")}finally{remove.disabled=false;enable.disabled=false}};
function localize(){const root=document.querySelector(".rp-app-page");for(const n of root.querySelectorAll("h1,h2,p:not(#pwa-status),button,a")){if(n.childElementCount===0&&!n.hasAttribute("data-no-translate"))n.textContent=tr(n.textContent.trim())}message(lastMessage)}
document.addEventListener("rp-language-ready",localize);localize();void draw();
