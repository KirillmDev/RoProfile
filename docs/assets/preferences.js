/* Local appearance preferences; no network requests. */
(function(){
"use strict";
const root=document.documentElement,key="roprofile.appearance.v1";
const defaults={theme:"dark",accent:"blue",motion:"system",density:"comfortable",language:"en"};
const allowed={theme:["dark","light","system"],accent:["blue","violet","teal"],motion:["system","on","off"],density:["comfortable","compact"],language:["en","uk","ru"]};
let prefs={...defaults};try{const saved=JSON.parse(localStorage.getItem(key)||"{}");for(const k in allowed)if(allowed[k].includes(saved?.[k]))prefs[k]=saved[k];}catch{}
if(window.rpLocaleNavigation)prefs.language=window.rpLocaleNavigation.language;
const scheme=matchMedia("(prefers-color-scheme: dark)"),reduced=matchMedia("(prefers-reduced-motion: reduce)");
function apply(){root.dataset.theme=prefs.theme==="system"?(scheme.matches?"dark":"light"):prefs.theme;root.dataset.accent=prefs.accent;root.dataset.motion=prefs.motion==="off"||reduced.matches?"off":"on";root.dataset.density=prefs.density;root.lang=prefs.language;const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=root.dataset.theme==="light"?"#f4f7fc":"#070b16";}
function save(){try{localStorage.setItem(key,JSON.stringify(prefs));}catch{}apply();}
apply();scheme.addEventListener?.("change",apply);reduced.addEventListener?.("change",apply);
document.addEventListener("DOMContentLoaded",()=>{
 // Keep the site's shared header/footer branding in sync with the status page.
 for(const image of document.querySelectorAll(".site-header a.brand > img,.site-footer a.brand > img")){
  if(image.getAttribute("src")?.endsWith("/RoProfile_Logo.png"))image.setAttribute("src","/favicon.png");
 }
 const trigger=document.querySelector(".settings-trigger")||document.createElement("button");
 if(!trigger.isConnected){trigger.type="button";trigger.className="settings-trigger";trigger.setAttribute("aria-label","Appearance settings");trigger.innerHTML='<img src="/assets/icons/Settings.svg" width="20" height="20" alt="">';const header=document.querySelector(".header-inner");if(header)header.insertBefore(trigger,header.querySelector(".desktop-install")||null);}
 let dialog=document.getElementById("preferences");if(!dialog){dialog=document.createElement("dialog");dialog.id="preferences";document.body.append(dialog);}
 dialog.className="preferences-dialog rp-settings";dialog.setAttribute("aria-labelledby","preferences-title");
 dialog.innerHTML='<div class="preferences-heading"><div><span class="eyebrow">PREFERENCES</span><h2 id="preferences-title">Settings</h2><p class="muted">Customize your RoProfile experience.</p></div><button type="button" class="settings-close" aria-label="Close settings"><svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="rp-settings-section"><h3>Appearance</h3><div class="rp-theme-options" role="group" aria-label="Theme">'+[["dark","Moon","Dark"],["light","Sun","Light"],["system","Monitor","System"]].map(([v,icon,label])=>'<button type="button" data-choice="theme" data-value="'+v+'" aria-pressed="false"><span class="rp-theme-preview '+v+'"><i></i><i></i><i></i></span><span><img src="/assets/icons/'+icon+'.svg" alt="" width="16" height="16">'+label+'</span></button>').join("")+'</div><div class="rp-setting-row"><div><strong>Accent color</strong><small>Choose your interface highlight.</small></div><div class="rp-accent-options" role="group" aria-label="Accent color">'+[["blue","Ocean blue","#7299ff"],["violet","Violet","#aa90ff"],["teal","Teal","#56d6c8"]].map(([v,n,c])=>'<button type="button" data-choice="accent" data-value="'+v+'" aria-label="'+n+'" title="'+n+'" aria-pressed="false" style="--swatch:'+c+'"></button>').join("")+'</div></div></div><div class="rp-settings-section"><h3>Interface</h3><div class="rp-setting-row"><div><label for="rp-language">Language</label><small>Choose your interface language.</small></div><select id="rp-language" data-pref="language"><option value="en">English</option><option value="uk">Українська</option><option value="ru">Русский</option></select></div><div class="rp-setting-row"><div><label for="rp-motion">Animations</label><small>Control transitions and effects.</small></div><select id="rp-motion" data-pref="motion"><option value="system">System default</option><option value="on">Enabled</option><option value="off">Reduced</option></select></div><div class="rp-setting-row"><div><label for="rp-density">Layout density</label><small>Adjust spacing across the website.</small></div><select id="rp-density" data-pref="density"><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></div></div><div class="rp-settings-section"><h3>Privacy</h3><div class="rp-consent-card"><div class="rp-consent-head"><strong>Analytics preferences</strong><span class="rp-consent-status" data-analytics-status role="status" data-no-translate>Not selected</span></div><p>Optional analytics and cookies. Change your choice at any time.</p><div class="rp-analytics-actions" role="group" aria-label="Analytics preferences"><button type="button" data-set-analytics="deny" aria-pressed="false">Decline</button><button type="button" data-set-analytics="allow" aria-pressed="false">Allow analytics</button></div><small data-analytics-storage role="status" data-no-translate></small><details class="rp-storage-info"><summary>Cookies and local storage</summary><p>Essential local storage remembers settings, saved tools and optional sign-in sessions. Google Analytics cookies are optional. Advertising consent is disabled.</p><a href="/privacy/#cookies">Cookie and storage information</a></details></div></div><div class="rp-settings-footer"><small>Saved on this device</small><div class="preferences-actions"><button class="button button-outline" type="button" data-reset-preferences>Reset defaults</button><button class="button button-primary" type="button" data-close-preferences>Done</button></div></div>';
 const tr=s=>window.rpTranslate?.(s)||s;
 // A native select is retained as a fallback. Inline SVG flags work even without emoji fonts.
 const languageSelect=dialog.querySelector("#rp-language");
 const flag=(id)=>'<svg aria-hidden="true" focusable="false" width="24" height="16" viewBox="0 0 24 16" xmlns="http://www.w3.org/2000/svg">'+({
 en:'<path fill="#012169" d="M0 0h24v16H0z"/><path stroke="#fff" stroke-width="4" d="m0 0 24 16M24 0 0 16"/><path stroke="#C8102E" stroke-width="1.6" d="m0 0 24 16M24 0 0 16"/><path stroke="#fff" stroke-width="5" d="M12 0v16M0 8h24"/><path stroke="#C8102E" stroke-width="3" d="M12 0v16M0 8h24"/>',
 uk:'<path fill="#0057B7" d="M0 0h24v8H0z"/><path fill="#FFD700" d="M0 8h24v8H0z"/>',
 ru:'<path fill="#fff" d="M0 0h24v16H0z"/><path fill="#0039A6" d="M0 5.333h24v5.334H0z"/><path fill="#D52B1E" d="M0 10.667h24V16H0z"/>'
 })[id]+'</svg>';
 // A reusable native-select-backed overlay. The browser top layer avoids clipping
 // in scrollable dialogs; older browsers keep the native select.
 const overlayStyle=document.createElement("style");
 overlayStyle.id="rp-select-style";
 overlayStyle.textContent=`

 /* Shared dropdown skin: keep native form controls and their event contracts.
    A customizable native picker is a top-layer overlay in supporting browsers.
    Older browsers retain the functional native menu. */
 body select:not([multiple]):not([size]),body select[size="1"]:not([multiple]){
   color:var(--text);background-color:var(--control-bg);border:1px solid var(--panel-border);border-radius:10px;max-width:100%;box-sizing:border-box;
 }
 body select:not([multiple]) option{color:var(--text);background-color:var(--control-bg)}
 body select:not([multiple]):focus-visible{outline:2px solid var(--accent);outline-offset:2px}
 /* Global custom menus use native select controls as their unchanged layout anchors. */
 .rp-custom-selects body select:not([multiple]):is(:not([size]),[size="0"],[size="1"]):not([hidden]):not([data-native-select]){
   appearance:none!important;cursor:pointer;padding-inline-end:32px;
   background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);
   background-position:calc(100% - 16px) 50%,calc(100% - 11px) 50%;
   background-size:5px 5px;background-repeat:no-repeat;
 }
 .rp-custom-selects body select:disabled{cursor:default}
 .rp-custom-selects body select[aria-expanded=true]{outline:2px solid var(--accent);outline-offset:2px}
 .rp-global-select-popup{min-width:0}
 .rp-select-group{font-size:11px;color:var(--secondary-text);font-weight:650;padding:6px 8px 2px;overflow-wrap:anywhere}
 #preferences .settings-close{box-sizing:border-box;display:grid;place-items:center;width:40px;height:40px;min-width:40px;min-height:40px;flex:0 0 40px;padding:0;line-height:1}
 #preferences .settings-close>svg{display:block;width:18px;height:18px;margin:0;flex:none;pointer-events:none}
 .rp-select-wrap{min-width:0;position:relative}
 .rp-settings .rp-select-wrap{flex:0 1 46%;max-width:48%;width:100%}
 .rp-select-wrap>select[hidden]{display:none!important}
 .rp-select-trigger{display:flex;align-items:center;gap:9px;width:100%;min-height:44px;box-sizing:border-box;border:1px solid var(--panel-border);border-radius:10px;padding:10px 12px;color:var(--text);background:var(--control-bg);font:inherit;font-size:13px;text-align:left;cursor:pointer}
 .rp-select-trigger:focus-visible,.rp-select-trigger[aria-expanded=true]{outline:2px solid var(--accent);outline-offset:2px}
 .rp-select-trigger:disabled{opacity:.55;cursor:default}
 .rp-select-value{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 .rp-select-trigger svg,.rp-select-option svg{flex:none}
 .rp-select-chevron{margin-inline-start:auto;flex:none}
 .rp-select-popup{position:fixed;inset:auto;margin:0;box-sizing:border-box;max-width:calc(100vw - 16px);min-width:0;padding:5px;overflow:auto;overscroll-behavior:contain;border:1px solid var(--panel-border);border-radius:10px;background:var(--control-bg);color:var(--text);box-shadow:0 8px 26px #0005}
 .rp-select-popup:popover-open{display:grid;gap:3px}
 .rp-select-option{display:flex;align-items:center;gap:9px;width:100%;min-height:40px;padding:8px;border:0;border-radius:7px;color:var(--text);background:transparent;font:inherit;font-size:13px;text-align:left;white-space:normal;overflow-wrap:anywhere;cursor:pointer}
 .rp-select-option[aria-selected=true]{background:color-mix(in srgb,var(--accent) 15%,var(--control-bg))}
 .rp-select-option:focus-visible,.rp-select-option:hover{background:color-mix(in srgb,var(--accent) 23%,var(--control-bg));outline:1px solid var(--accent);outline-offset:-1px}
 .rp-select-option:disabled{opacity:.45;cursor:default}
 @media(max-width:560px){.rp-settings .rp-setting-row:has(.rp-select-wrap){align-items:stretch;flex-direction:column;gap:8px}.rp-settings .rp-select-wrap{flex:auto;max-width:100%}.rp-settings .rp-select-trigger{font-size:16px}}
 `;
 document.head.append(overlayStyle);
 const enhanced=new Map();let active=null;
 function enhanceSelect(select,{icon}={}){
  if(!select||enhanced.has(select)||!HTMLElement.prototype.showPopover||select.multiple||select.size>1)return enhanced.get(select);
  const wrap=document.createElement("div");wrap.className="rp-select-wrap";wrap.setAttribute("data-no-translate","");
  const trigger=document.createElement("button");trigger.type="button";trigger.className="rp-select-trigger";trigger.id=select.id+"-display";trigger.setAttribute("aria-haspopup","listbox");trigger.setAttribute("aria-expanded","false");
  const list=document.createElement("div");list.className="rp-select-popup";list.id=select.id+"-options";list.setAttribute("popover","manual");list.setAttribute("role","listbox");trigger.setAttribute("aria-controls",list.id);
  const label=select.labels?.[0];if(label){label.id=select.id+"-label";label.htmlFor=trigger.id;trigger.setAttribute("aria-labelledby",label.id+" "+select.id+"-current");list.setAttribute("aria-labelledby",label.id);}
  select.before(wrap);wrap.append(select,trigger,list);select.hidden=true;
  function fill(node,option,isTrigger=false){node.replaceChildren();if(icon&&option)node.insertAdjacentHTML("beforeend",icon(option.value));const name=document.createElement("span");name.textContent=option?.label||"";if(isTrigger){name.id=select.id+"-current";name.className="rp-select-value"}node.append(name);if(isTrigger){const arrow=document.createElement("span");arrow.className="rp-select-chevron";arrow.setAttribute("aria-hidden","true");arrow.textContent="⌄";node.append(arrow)}}
  function sync(){fill(trigger,select.selectedOptions[0],true);trigger.disabled=select.disabled;for(const b of list.children){const yes=b.dataset.value===select.value;b.setAttribute("aria-selected",String(yes));b.setAttribute("aria-pressed",String(yes))}}
  function position(){if(active!==api)return;const r=trigger.getBoundingClientRect(),bounds=dialog.contains(trigger)?dialog.getBoundingClientRect():{top:0,bottom:innerHeight,left:0,right:innerWidth};const top=Math.max(8,bounds.top+8),bottom=Math.min(innerHeight-8,bounds.bottom-8);if(r.bottom<top||r.top>bottom){close(false);return}const down=bottom-r.bottom-6,up=r.top-top-6,above=down<Math.min(260,list.scrollHeight+12)&&up>down;const height=Math.max(44,Math.min(320,above?up:down));list.style.width=Math.min(r.width,innerWidth-16)+"px";list.style.left=Math.max(8,Math.min(r.left,innerWidth-r.width-8))+"px";list.style.maxHeight=height+"px";list.style.top=(above?Math.max(top,r.top-6-list.offsetHeight):r.bottom+6)+"px"}
  function close(focus=true){if(active!==api)return;active=null;list.hidePopover();trigger.setAttribute("aria-expanded","false");if(focus)trigger.focus({preventScroll:true})}
  function choose(value){close();if(value!==select.value){select.value=value;select.dispatchEvent(new Event("input",{bubbles:true}));select.dispatchEvent(new Event("change",{bubbles:true}));sync()}}
  function options(){return [...list.children].filter(b=>!b.disabled)}
  function open(last=false){if(active===api)return;if(active)active.close(false);list.replaceChildren();for(const opt of select.options){const b=document.createElement("button");b.type="button";b.className="rp-select-option";b.dataset.value=opt.value;if(icon)b.dataset.languageOption=opt.value;b.setAttribute("role","option");b.disabled=opt.disabled||!!opt.closest("optgroup")?.disabled;fill(b,opt);b.addEventListener("click",()=>choose(opt.value));list.append(b)}sync();active=api;list.showPopover();trigger.setAttribute("aria-expanded","true");position();const opts=options();(opts.find(b=>b.dataset.value===select.value)||(last?opts.at(-1):opts[0]))?.focus({preventScroll:true});document.activeElement?.scrollIntoView({block:"nearest",inline:"nearest"})}
  const api={sync,close,position,wrap};enhanced.set(select,api);
  trigger.addEventListener("click",()=>active===api?close():open());trigger.addEventListener("keydown",e=>{if(["ArrowDown","ArrowUp"].includes(e.key)){e.preventDefault();open(e.key==="ArrowUp")}});
  list.addEventListener("keydown",e=>{const opts=options(),i=opts.indexOf(document.activeElement);let target;if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close();return}if(e.key==="Tab"){close();return}if(e.key==="ArrowDown")target=opts[(i+1)%opts.length];else if(e.key==="ArrowUp")target=opts[(i-1+opts.length)%opts.length];else if(e.key==="Home")target=opts[0];else if(e.key==="End")target=opts.at(-1);else if(e.key.length===1&&e.key!==" "&&!e.ctrlKey&&!e.metaKey)target=opts.slice(i+1).concat(opts.slice(0,i+1)).find(b=>b.textContent.trim().toLocaleLowerCase().startsWith(e.key.toLocaleLowerCase()));if(target){e.preventDefault();target.focus();target.scrollIntoView({block:"nearest"})}});
  select.addEventListener("change",sync);sync();return api;
 }
 window.rpEnhanceSelect=enhanceSelect;
 // Delegated dropdowns cover static and dynamically rendered selects without
 // moving or replacing controls, so form validation and existing handlers survive.
 if(typeof HTMLElement.prototype.showPopover==="function"){
  root.classList.add("rp-custom-selects");
  let menu=null,sequence=0;
  const eligible=n=>n instanceof HTMLSelectElement&&!n.multiple&&n.size<=1&&!n.hidden&&!n.closest(".rp-select-wrap")&&!n.hasAttribute("data-native-select")&&!n.matches(":disabled")&&n.options.length>0;
  const findSelect=e=>e.target instanceof Element?e.target.closest("select"):null;
  function closeGlobal(restore=false){
   if(!menu)return;const m=menu;menu=null;m.observer.disconnect();m.resize.disconnect();
   if(m.popup.matches(":popover-open"))m.popup.hidePopover();m.popup.remove();
   for(const [attr,value] of Object.entries(m.previous)){if(value===null)m.select.removeAttribute(attr);else m.select.setAttribute(attr,value)}
   if(restore&&m.select.isConnected)m.select.focus({preventScroll:true});
  }
  function positionGlobal(){
   if(!menu)return;const {select,popup}=menu;
   if(!select.isConnected||!eligible(select)||!select.getClientRects().length){closeGlobal();return}
   const r=select.getBoundingClientRect(),dialog=select.closest("dialog[open]");
   const inspector=select.closest("#ui-editor-inspector,.ui-editor-property-controls,.ui-editor-component-inspector")?.closest(".ui-editor-panel");
   const panel=(dialog??inspector)?.getBoundingClientRect();
   const left=Math.max(8,panel?panel.left+4:8),right=Math.min(innerWidth-8,panel?panel.right-4:innerWidth-8);
   const top=Math.max(8,panel?panel.top+4:8),bottom=Math.min(innerHeight-8,panel?panel.bottom-4:innerHeight-8);
   if(right<=left||bottom<=top||r.bottom<top||r.top>bottom||r.right<left||r.left>right){closeGlobal();return}
   const down=Math.max(0,bottom-r.bottom-6),up=Math.max(0,r.top-top-6);
   const w=Math.min(Math.max(r.width,160),right-left);
   popup.style.width=w+"px";popup.style.left=Math.max(left,Math.min(r.left,right-w))+"px";
   popup.style.maxHeight="320px";
   const above=down<popup.offsetHeight&&up>down;
   const height=Math.min(320,bottom-top,Math.max(20,above?up:down));
   popup.style.maxHeight=height+"px";
   popup.style.top=Math.max(top,Math.min(above?r.top-6-popup.offsetHeight:r.bottom+6,bottom-popup.offsetHeight))+"px";
  }
  function openGlobal(select,preferLast=false){
   if(menu?.select===select){closeGlobal(true);return}
   closeGlobal();if(active)active.close(false);select.focus({preventScroll:true});
   const popup=document.createElement("div");popup.className="rp-select-popup rp-global-select-popup";popup.id="rp-global-select-"+(++sequence);popup.setAttribute("popover","manual");popup.setAttribute("role","listbox");
   const label=select.getAttribute("aria-label")||select.labels?.[0]?.textContent?.trim()||select.name||"Options";
   popup.setAttribute("aria-label",label);
   const previous=Object.fromEntries(["aria-expanded","aria-controls"].map(a=>[a,select.getAttribute(a)]));
   select.setAttribute("aria-expanded","true");select.setAttribute("aria-controls",popup.id);
   let group=null;
   for(const [i,opt] of [...select.options].entries()){
    const g=opt.closest("optgroup");if(opt.hidden||g?.hidden)continue;
    if(g&&g!==group){const title=document.createElement("div");title.className="rp-select-group";title.textContent=g.label;title.setAttribute("role","presentation");popup.append(title)}group=g;
    const b=document.createElement("button");b.type="button";b.className="rp-select-option";b.setAttribute("role","option");b.dataset.index=String(i);b.dataset.value=opt.value;b.textContent=opt.label;b.disabled=opt.disabled||!!g?.disabled;b.setAttribute("aria-selected",String(i===select.selectedIndex));b.addEventListener("click",()=>{
     closeGlobal(true);if(select.isConnected&&select.options[i]===opt&&!opt.disabled&&!opt.closest("optgroup")?.disabled&&select.selectedIndex!==i){select.selectedIndex=i;select.dispatchEvent(new Event("input",{bubbles:true,composed:true}));select.dispatchEvent(new Event("change",{bubbles:true}))}
    });popup.append(b);
   }
   const options=()=>[...popup.querySelectorAll("button:not(:disabled)")];
   const observer=new MutationObserver(records=>{if(!select.isConnected||!popup.isConnected||!eligible(select)||records.some(r=>r.target===select||select.contains(r.target)))closeGlobal()});
   const resize=new ResizeObserver(positionGlobal);
   menu={select,popup,previous,observer,resize};
   const fullscreen=document.fullscreenElement;
   const host=select.closest("dialog[open]")||(fullscreen?.contains(select)?fullscreen:document.body);
   host.append(popup);popup.showPopover();positionGlobal();if(!menu)return;
   resize.observe(select);
   const boundary=select.closest("dialog[open],.ui-editor-panel");
   if(boundary)resize.observe(boundary);
   observer.observe(document.body,{childList:true,subtree:true});observer.observe(select,{attributes:true,childList:true,subtree:true});
   const selected=options().find(b=>Number(b.dataset.index)===select.selectedIndex);
   (selected||(preferLast?options().at(-1):options()[0])||popup).focus({preventScroll:true});if(selected)selected.scrollIntoView({block:"nearest",inline:"nearest"});
   popup.addEventListener("keydown",e=>{
    const opts=options(),i=opts.indexOf(document.activeElement);let target;
    if(e.key==="Escape"){e.preventDefault();e.stopPropagation();closeGlobal(true);return}
    if(e.key==="Tab"){closeGlobal(true);return}
    if(e.key==="ArrowDown")target=opts[(i+1)%opts.length];else if(e.key==="ArrowUp")target=opts[(i-1+opts.length)%opts.length];else if(e.key==="Home")target=opts[0];else if(e.key==="End")target=opts.at(-1);
    else if(e.key.length===1&&e.key!==" "&&!e.ctrlKey&&!e.metaKey)target=opts.slice(i+1).concat(opts.slice(0,i+1)).find(b=>b.textContent.trim().toLocaleLowerCase().startsWith(e.key.toLocaleLowerCase()));
    if(target){e.preventDefault();target.focus({preventScroll:true});target.scrollIntoView({block:"nearest"})}
   });
  }
  document.addEventListener("fullscreenchange",()=>closeGlobal());
  // Open on click, suppress the platform picker on pointerdown; this retains
  // native selects in the DOM and works for newly inserted controls too.
  document.addEventListener("pointerdown",e=>{const s=findSelect(e);if(menu&&!menu.popup.contains(e.target)&&menu.select!==s)closeGlobal();if(eligible(s)&&e.button===0){e.preventDefault();openGlobal(s)}},true);
  document.addEventListener("click",e=>{const s=findSelect(e);if(eligible(s)){e.preventDefault();if(e.detail===0)openGlobal(s)}},true);
  document.addEventListener("keydown",e=>{const s=findSelect(e);if(eligible(s)&&[" ","Enter","ArrowDown","ArrowUp","F4"].includes(e.key)){e.preventDefault();openGlobal(s,e.key==="ArrowUp")}},true);
  document.addEventListener("change",e=>{if(menu?.select===e.target)closeGlobal()},true);
  document.addEventListener("reset",()=>closeGlobal(),true);
  document.addEventListener("close",e=>{if(menu&&e.target.contains(menu.select))closeGlobal()},true);
  document.addEventListener("scroll",e=>{if(menu&&!menu.popup.contains(e.target))positionGlobal()},true);window.addEventListener("resize",positionGlobal);
 }

 document.addEventListener("pointerdown",e=>{if(active&&!active.wrap.contains(e.target))active.close(false)},true);
 document.addEventListener("scroll",()=>active?.position(),true);window.addEventListener("resize",()=>active?.position());
 dialog.addEventListener("close",()=>active?.close(false));
 document.addEventListener("rp-language-ready",()=>{for(const [select,api] of enhanced){if(select!==languageSelect)for(const o of select.options)o.textContent=tr(o.textContent);api.sync()}});
 enhanceSelect(languageSelect,{icon:flag});enhanceSelect(dialog.querySelector("#rp-motion"));enhanceSelect(dialog.querySelector("#rp-density"));
 // Currency uses its own preference key; older appearance scripts cannot overwrite it.
 import("/assets/currency.mjs?v=1").then(({CURRENCIES,getCurrency,setCurrency,currencyName})=>{
 const row=document.createElement("div");row.className="rp-setting-row";const info=document.createElement("div"),label=document.createElement("label"),help=document.createElement("small"),select=document.createElement("select");label.htmlFor="rp-currency";label.textContent=tr("Display currency");help.textContent=tr("Choose the reference currency for calculator estimates.");info.append(label,help);select.id="rp-currency";for(const code of CURRENCIES)select.append(new Option(currencyName(code,prefs.language),code));select.value=getCurrency();row.append(info,select);dialog.querySelector("#rp-density")?.closest(".rp-setting-row")?.after(row);select.onchange=()=>setCurrency(select.value);const picker=enhanceSelect(select);document.addEventListener("rp-currency-change",e=>{select.value=e.detail;picker?.sync()});document.addEventListener("rp-language-ready",()=>{label.textContent=tr("Display currency");help.textContent=tr("Choose the reference currency for calculator estimates.");for(const o of select.options)o.textContent=currencyName(o.value,prefs.language);picker?.sync()});
 }).catch(()=>{});

 const analyticsStatus=dialog.querySelector("[data-analytics-status]"),storageStatus=dialog.querySelector("[data-analytics-storage]");
 function syncAnalytics(){const state=window.rpAnalytics?.getState()||{choice:null,persisted:true};analyticsStatus.dataset.state=state.choice||"unset";analyticsStatus.textContent=tr(({allow:"Accepted",deny:"Declined"})[state.choice]||"Not selected");storageStatus.textContent=state.persisted?"":tr("Your browser could not save this choice permanently.");for(const b of dialog.querySelectorAll("[data-set-analytics]")){b.disabled=!window.rpAnalytics;b.setAttribute("aria-pressed",String(b.dataset.setAnalytics===state.choice));}}
 dialog.querySelectorAll("[data-set-analytics]").forEach(b=>b.addEventListener("click",()=>{window.rpAnalytics?.setChoice(b.dataset.setAnalytics);syncAnalytics()}));
 document.addEventListener("rp-analytics-change",syncAnalytics);document.addEventListener("rp-language-ready",syncAnalytics);syncAnalytics();
 const sync=()=>{syncAnalytics();dialog.querySelectorAll("[data-pref]").forEach(el=>{el.value=prefs[el.dataset.pref];});for(const api of enhanced.values())api.sync();dialog.querySelectorAll("[data-choice]").forEach(el=>el.setAttribute("aria-pressed",String(prefs[el.dataset.choice]===el.dataset.value)));};dialog.querySelectorAll("[data-choice]").forEach(el=>el.addEventListener("click",()=>{const k=el.dataset.choice,v=el.dataset.value;if(allowed[k]?.includes(v)){prefs[k]=v;save();sync();}}));sync();
 if(dialog&&trigger){trigger.addEventListener("click",()=>{sync();dialog.showModal();});dialog.querySelectorAll(".settings-close,[data-close-preferences]").forEach(b=>b.addEventListener("click",()=>dialog.close()));dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});dialog.addEventListener("close",()=>trigger.focus());dialog.querySelectorAll("[data-pref]").forEach(el=>el.addEventListener("change",()=>{const k=el.dataset.pref;if(allowed[k].includes(el.value)){prefs[k]=el.value;save();sync();if(k==="language"&&!window.rpLocaleNavigation?.navigate(el.value))location.reload();}}));dialog.querySelector("[data-reset-preferences]").addEventListener("click",()=>{const changed=prefs.language!=="en";prefs={...defaults};try{localStorage.setItem("roprofile.currency.v1","USD")}catch{}document.dispatchEvent(new CustomEvent("rp-currency-change",{detail:"USD"}));save();sync();if(changed&&!window.rpLocaleNavigation?.navigate("en"))location.reload();});}
 const top=document.querySelector(".back-top");if(top){const update=()=>{top.hidden=window.scrollY<600;};window.addEventListener("scroll",update,{passive:true});update();top.addEventListener("click",()=>window.scrollTo({top:0,behavior:root.dataset.motion==="off"?"instant":"smooth"}));}
 if("IntersectionObserver" in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){if(root.dataset.motion==="on")entry.target.classList.add("reveal-in");observer.unobserve(entry.target);}}),{threshold:.12});document.querySelectorAll(".feature-card,.use-card,.command-card,.lookup-panel,.faq-section,.cta-block").forEach(el=>observer.observe(el));}
});
})();