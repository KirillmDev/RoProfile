export function createEditorNotices({workbench,locale,tr,action,control,addIcon,home}){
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
 news.classList.add("ui-editor-news");
 const art=document.createElement("div");art.className="ui-editor-notice-devices";art.setAttribute("aria-hidden","true");
 const illustration=document.createElement("img");illustration.src="/assets/editor-mobile-notice.svg";illustration.alt="";art.append(illustration);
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
  const localPreview=["localhost","127.0.0.1","[::1]"].includes(location.hostname);
  const today=new Date().toISOString().slice(0,10);
  const releases=(data?.releases??[]).filter(item=>item.locales[locale]&&(
   item.status==="published"&&item.date<=today||localPreview&&item.status==="candidate"))
   .sort((a,b)=>Number(b.status==="candidate")-Number(a.status==="candidate")||(b.date??"").localeCompare(a.date??""));
  const release=releases[0];
  if(automatic&&(!release?.announce||interrupted||ticket!==entry||!workbench.classList.contains("is-launched")||
   workbench.querySelector("dialog[open]")||release.id===(seenRelease??get(releaseKey))))return;
  if(news.open||mobile.open)return;
  const heading=news.firstElementChild;
  const header=document.createElement("header");header.className="ui-editor-news-header";
  const close=action("Close","Close",()=>news.close());
  close.classList.add("ui-editor-news-close");close.setAttribute("aria-label",tr("Close"));
  close.replaceChildren(close.querySelector(".rp-tool-icon"));
  header.append(heading,close);
  const body=document.createElement("div");body.className="ui-editor-news-body";body.tabIndex=0;
  const buttons=document.createElement("footer");buttons.className="ui-editor-notice-actions";
  const link=document.createElement("a");link.href=home+"changelog/";link.textContent=tr("Full release notes");
  const start=action("Start creating","Check",()=>news.close());start.classList.replace("button-outline","button-primary");
  buttons.append(link,start);
  news.replaceChildren(header,body,buttons);
  const date=new Intl.DateTimeFormat(locale,{dateStyle:"long",timeZone:"UTC"});
  function render(item){
   body.replaceChildren();body.scrollTop=0;
   function add(tag,value){const element=document.createElement(tag);element.textContent=value;body.append(element);return element;}
   if(!item){add("p",tr("Release notes will appear here after publication."));return;}
   const copy=item.locales[locale];
   if(!automatic&&releases.length>1){
    const [row,choose]=control("editor-release","Release history","select");
    choose.replaceChildren(...releases.map(candidate=>new Option(candidate.locales[locale].title,candidate.id)));
    choose.value=item.id;choose.onchange=()=>{render(releases.find(candidate=>candidate.id===choose.value));body.querySelector("select").focus();};
    body.append(row);
   }
   add("p",item.date?item.version+" · "+date.format(new Date(item.date+"T00:00:00Z")):item.version).className="ui-editor-news-meta";
   add("h3",copy.title);add("p",copy.description);
   for(const [key,title] of [["features","New Features"],["improvements","Improvements"],["fixes","Bug Fixes"]]){
    if(!copy[key]?.length)continue;
    const section=add("section","");
    section.className="ui-editor-news-section";
    const label=document.createElement("h4"),list=document.createElement("ul");
    label.textContent=tr(title);
    for(const line of copy[key]){
     const item=document.createElement("li");item.textContent=line;list.append(item);
    }
    section.append(label,list);
   }
   for(const image of copy.screenshots??[]){
    if(!image.src.startsWith("/assets/"))continue;
    const img=document.createElement("img");img.src=image.src;img.alt=image.alt;img.loading="lazy";body.append(img);
   }
   link.href=home+"changelog/"+(item.changelog?.split("#")[1]?"#"+item.changelog.split("#")[1]:"");
  }
  render(release);news.showModal();
  news.addEventListener("close",()=>{news.replaceChildren(heading);},{once:true});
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
