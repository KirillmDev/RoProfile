export function createEditorNotices({workbench,tr,action,control,addIcon,home}){
 const releaseKey="roprofile.editor.release.seen",mobileKey="roprofile.editor.mobile.dismissed";
 const get=key=>{try{return localStorage.getItem(key);}catch{return null;}};
 const set=(key,value)=>{try{localStorage.setItem(key,value);}catch{}};
 const catalog=fetch("/assets/editor-releases.json",{signal:AbortSignal.timeout(4000)})
  .then(response=>response.ok?response.json():null).catch(()=>null);
 function modal(label){
  const dialog=document.createElement("dialog"),heading=document.createElement("h2");
  dialog.className="rp-color-dialog ui-editor-notice";
  heading.textContent=tr(label);dialog.setAttribute("aria-label",heading.textContent);
  dialog.append(heading);workbench.append(dialog);
  return dialog;
 }
 const news=modal("What's New"),mobile=modal("Best experienced on desktop");
 const art=document.createElement("div");art.className="ui-editor-notice-devices";art.setAttribute("aria-hidden","true");
 addIcon(art,"Monitor");art.append(document.createElement("span"));
 const copy=document.createElement("p");
 copy.textContent=tr("A mouse, keyboard and larger display give you more room and precision. A tablet may offer a more comfortable touch workspace.");
 const [preference,never]=control("mobile-notice-skip","Don't show this again on this device","checkbox");
 const actions=document.createElement("div");actions.className="ui-editor-notice-actions";
 const back=document.createElement("a");back.className="button button-outline";back.href=home;back.textContent=tr("Return to RoProfile");
 actions.append(action("Continue anyway","Check",()=>mobile.close()),back);
 mobile.append(art,copy,preference,actions);
 let seenMobile=false,seenRelease,entry=0;
 async function openNews(automatic=false){
  const ticket=entry;
  let interrupted=false;
  const mark=()=>{interrupted=true;};
  if(automatic)for(const type of ["pointerdown","keydown","wheel"])document.addEventListener(type,mark,true);
  const data=await catalog;
  if(automatic)for(const type of ["pointerdown","keydown","wheel"])document.removeEventListener(type,mark,true);
  const release=data?.releases?.find(item=>item.status==="published"&&item.date<=new Date().toISOString().slice(0,10));
  if(automatic&&(!release?.announce||interrupted||ticket!==entry||!workbench.classList.contains("is-launched")||
   workbench.querySelector("dialog[open]")||release.id===(seenRelease??get(releaseKey))))return;
  if(news.open||mobile.open)return;
  news.replaceChildren(news.firstElementChild);
  const body=document.createElement("div");
  const locale=document.documentElement.lang;
  const localized=release&&(release.locales[locale]??release.locales.en);
  function add(tag,value){const element=document.createElement(tag);element.textContent=value;body.append(element);}
  if(localized){
   add("p",release.version+" · "+release.date);add("h3",localized.title);add("p",localized.description);
   for(const highlight of localized.highlights??[]){add("p",highlight);addIcon(body.lastChild,"Check");}
   for(const [key,label] of [["features","New Features"],["improvements","Improvements"],["fixes","Bug Fixes"]]){
    if(!localized[key]?.length)continue;
    add("h3",tr(label));
    const list=document.createElement("ul");
    for(const line of localized[key]){const item=document.createElement("li");item.textContent=line;list.append(item);}
    body.append(list);
   }
   for(const screenshot of localized.screenshots??[]){
    if(!screenshot.src.startsWith("/assets/")||screenshot.src.startsWith("//"))continue;
    const img=document.createElement("img");img.src=screenshot.src;img.alt=screenshot.alt;img.loading="lazy";body.append(img);
   }
  }else add("p",tr("Release notes will appear here after publication."));
  const buttons=document.createElement("div");buttons.className="ui-editor-notice-actions";
  const link=document.createElement("a");link.className="button button-outline";
  link.href=/^\/(?:ru\/|uk\/)?changelog\/$/.test(release?.changelog??"")?release.changelog:home+"changelog/";
  link.textContent=tr("Changelog");
  buttons.append(link,action("Continue","Check",()=>news.close()),action("Close","Close",()=>news.close()));
  news.append(body,buttons);news.showModal();
  if(release){seenRelease=release.id;set(releaseKey,release.id);}
 }
 mobile.addEventListener("close",()=>{
  if(never.checked)set(mobileKey,"1");
  void openNews(true);
 });
 return {
  openNews,
  leave(){entry++;if(mobile.open)mobile.close();},
  enter(){
   entry++;
   const width=window.visualViewport?.width??innerWidth,height=window.visualViewport?.height??innerHeight;
   const portrait=matchMedia("(orientation: portrait)").matches;
   const phone=navigator.maxTouchPoints>0&&matchMedia("(pointer: coarse)").matches&&
    !matchMedia("(any-pointer: fine)").matches&&(portrait?width<=600:height<=500&&width<=1000);
   if(phone&&!seenMobile&&get(mobileKey)!=="1"&&!workbench.querySelector("dialog[open]")){
    seenMobile=true;never.checked=false;mobile.showModal();return;
   }
   void openNews(true);
  },
  resetMobile(){set(mobileKey,"0");seenMobile=false;}
 };
}
