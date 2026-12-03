import {tr as translate} from "./locales.mjs?v=2.4.14";
const root=document.querySelector("#rp-offline-tools");
if(root){
 const language=()=>document.documentElement.lang||"en",tr=s=>translate(language(),s);
 const button=root.querySelector("[data-offline-enable]"),install=root.querySelector("[data-offline-install]"),status=root.querySelector("[data-offline-status]");
 let prompt=null,busy=false;
 function say(value){status.textContent=tr(value)}
 function showInstall(){install.hidden=!prompt||!navigator.serviceWorker?.controller}
 window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();prompt=event;showInstall()});
 window.addEventListener("appinstalled",()=>{prompt=null;showInstall();say("RoProfile is installed.")});
 if(!("serviceWorker" in navigator)||!window.isSecureContext){button.disabled=true;say("Offline tools require a supported secure browser.")}
 else{
  navigator.serviceWorker.addEventListener("controllerchange",()=>{busy=false;button.disabled=false;button.textContent=tr("Offline tools ready");say("Offline tools ready. Online services and currency rates still require internet.");showInstall()});
  if(navigator.serviceWorker.controller){button.textContent=tr("Offline tools ready");say("Offline tools ready. Online services and currency rates still require internet.");showInstall()}
  button.onclick=async()=>{
   if(busy)return;busy=true;button.disabled=true;say("Preparing offline tools…");
   try{
    const reg=await navigator.serviceWorker.register("/service-worker.js",{scope:"/"});
    if(reg.active&&navigator.serviceWorker.controller){busy=false;button.disabled=false;button.textContent=tr("Offline tools ready");say("Offline tools ready. Online services and currency rates still require internet.");showInstall();return}
    const worker=reg.installing||reg.waiting;
    if(worker)worker.addEventListener("statechange",()=>{if(worker.state==="redundant"){busy=false;button.disabled=false;say("Offline download failed. Please retry online.")}});
    if(reg.waiting){busy=false;button.disabled=false;say("Close other RoProfile tabs and reopen to activate the offline update.")}
   }catch{busy=false;button.disabled=false;say("Offline download failed. Please retry online.")}
  };
  install.onclick=async()=>{if(!prompt)return;const p=prompt;prompt=null;showInstall();try{await p.prompt();await p.userChoice}catch{}};
 }
}
