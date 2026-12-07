export function bindAssetDrag(element,type,value,preview,isExcluded=()=>false){
 element.draggable=true;
 element.addEventListener("dragstart",event=>{
  if(isExcluded(event)){event.preventDefault();return;}
  event.dataTransfer.effectAllowed="copy";
  event.dataTransfer.setData(type,value);
  const image=preview(),box=image?.getBoundingClientRect();
  if(box?.width&&box.height)event.dataTransfer.setDragImage(image,box.width/2,box.height/2);
 });
}

const root="/assets/editor-library/";
const images=new Map();
let catalog;
export const packagedImage=id=>images.get(id);
async function read(url){
 const response=await fetch(url);
 if(!response.ok)throw Error("Library unavailable");
 return response.json();
}
function localPath(path){
 if(typeof path!=="string"||!path.split("/").every(part=>/^[\w .-]+$/.test(part)&&part!=="."&&part!==".."))throw Error("Library path");
 return path.split("/").map(encodeURIComponent).join("/");
}
export function loadEditorLibrary(){
 return catalog??=(async()=>{
  const index=await read(root+"index.json");
  if(index.schemaVersion!==1)throw Error("Library version");
  const packs=await Promise.all(index.packages.map(async path=>{
   const url=root+localPath(path),base=url.slice(0,url.lastIndexOf("/")+1);
   const pack=await read(url);
   if(pack.schemaVersion!==1)throw Error("Pack version");
   return {...pack,cover:base+localPath(pack.cover),licenseFile:base+localPath(pack.licenseFile),
    assets:pack.assets.map(asset=>({...asset,preview:base+localPath(asset.file)}))};
  }));
  for(const pack of packs)for(const asset of pack.assets)images.set(asset.robloxAssetId,asset.preview);
  return packs;
 })().catch(error=>{catalog=null;throw error;});
}
export function createAssetLibrary({tr,action,control,show,apply,dragType}){
 const dialog=document.createElement("dialog"),title=document.createElement("h2"),body=document.createElement("div");
 dialog.className="rp-color-dialog ui-editor-asset-library";
 title.textContent=tr("RoProfile Assets Library");dialog.setAttribute("aria-label",title.textContent);
 const [queryLabel,query]=control("library-search","Search assets","search");
 const status=document.createElement("output"),grid=document.createElement("div"),content=document.createElement("div");
 const filters=document.createElement("div"),results=document.createElement("div"),detail=document.createElement("div");
 filters.className="ui-library-filters";results.className="ui-library-results";detail.className="ui-library-detail";
 content.className="ui-library-content";grid.className="ui-library-grid";grid.append(results);
 status.className="ui-library-status";status.setAttribute("aria-live","polite");
 content.append(grid,detail);
 dialog.append(title,queryLabel,filters,content,status,action("Close","Close",()=>dialog.close()));
 let packs=[],pack=null,selected=null,count=48;
 const storageKey="roprofile.ui-editor.asset-library.v1";
 let saved={favorites:[],recent:[]};
 try{const value=JSON.parse(localStorage.getItem(storageKey));if(Array.isArray(value?.favorites)&&Array.isArray(value?.recent))saved=value;}catch{}
 function remember(key,id){
  const list=saved[key].filter(item=>item!==id);
  saved[key]=key==="favorites"&&saved[key].includes(id)?list:[id,...list].slice(0,500);
  try{localStorage.setItem(storageKey,JSON.stringify(saved));}catch{}
 }
 const fields=new Map();
 for(const [key,label,options] of [["category","Category",[]],["color","Color",[]],["sort","Sort",["Name","Original order"]],
  ["size","Thumbnail size",["Small","Medium","Large"]],["list","Show",["All assets","Favorites","Recently used"]],["variants","Variants",["Grouped variants","Individual assets"]]]){
  const [row,field]=control("library-"+key,label,"select",options);
  filters.append(row);fields.set(key,field);
  field.onchange=()=>{count=48;render();};
 }
 const back=action("All packs","ArrowLeft",()=>{pack=null;selected=null;query.value="";render();});
 const packInfo=document.createElement("strong");
 filters.prepend(back,packInfo);
 filters.append(action("Reset filters","Refresh",()=>{
  query.value="";for(const field of fields.values())field.selectedIndex=0;
  count=48;render();
 }));
 function picture(url){const img=document.createElement("img");img.alt="";img.draggable=false;img.loading="lazy";img.src=url;return img;}
 function filterValue(key){return fields.get(key).value;}
 function renderDetail(){
  detail.replaceChildren();detail.hidden=!selected;
  if(!selected)return;
  const asset=selected,meta=document.createElement("p"),link=document.createElement("a");
  link.href=pack.licenseFile;link.textContent=pack.license;
  meta.append(asset.originalName+" · "+pack.author+" · ",link);
  const heading=document.createElement("strong"),id=document.createElement("code"),source=document.createElement("a");
  heading.textContent=asset.name;id.textContent=asset.robloxAssetId;
  source.href=pack.source;source.textContent=tr("Original source");
  meta.prepend(tr(asset.category)+" · "+tr(asset.color)+" · ");
  detail.append(heading,picture(asset.preview),meta,id,source,action("Copy Asset ID","Copy",async()=>{
   try{await navigator.clipboard.writeText(asset.robloxAssetId);status.textContent=tr("Copied!");}catch{}
  }),action("Favorites","Star",()=>{remember("favorites",asset.robloxAssetId);render();}));
  detail.querySelectorAll("button")[1].setAttribute("aria-pressed",String(saved.favorites.includes(asset.robloxAssetId)));
  const variants=pack.assets.filter(item=>item.family&&item.family===asset.family);
  if(variants.length>1){
   const [row,input]=control("library-variant","Color","select");
   input.replaceChildren(...variants.map(item=>new Option(tr(item.color),item.robloxAssetId)));
   input.value=asset.robloxAssetId;
   input.onchange=()=>{selected=variants.find(item=>item.robloxAssetId===input.value);renderDetail();};
   detail.append(row);
  }
  for(const [label,kind] of [["Insert ImageLabel","ImageLabel"],["Insert ImageButton","ImageButton"],["Apply to selected object",null]]){
   detail.append(action(label,"Image",()=>{if(apply(kind,asset)){remember("recent",asset.robloxAssetId);dialog.close();}}));
  }
 }
 function openPack(next,asset=null){
  pack=next;selected=asset;count=48;
  for(const key of ["category","color"]){
   const field=fields.get(key);
   field.replaceChildren(new Option(tr(key==="category"?"All categories":"All colors"),""),...[...new Set(pack.assets.map(item=>item[key]))].sort().map(value=>new Option(tr(value),value)));
  }
  query.value="";render();
 }
 function render(appendFrom=0){
  if(!appendFrom)results.replaceChildren();
  filters.hidden=!pack;
  packInfo.textContent=pack?pack.name+" · "+pack.author+" · "+pack.license:"";
  const term=query.value.trim().toLocaleLowerCase();
  const match=asset=>[asset.name,asset.originalName,asset.category,asset.robloxAssetId,...asset.tags].join(" ").toLocaleLowerCase().includes(term);
  const assets=pack?pack.assets.filter(asset=>(!filterValue("category")||asset.category===filterValue("category"))&&
   (!filterValue("color")||asset.color===filterValue("color"))&&match(asset)&&
   (filterValue("list")==="Favorites"?saved.favorites.includes(asset.robloxAssetId):
    filterValue("list")==="Recently used"?saved.recent.includes(asset.robloxAssetId):true)):
   packs.flatMap(item=>term?item.assets.filter(match).map(asset=>({...asset,pack:item})):[]);
  if(pack&&filterValue("sort")==="Name")assets.sort((a,b)=>a.name.localeCompare(b.name));
  const entries=pack&&filterValue("variants")==="Grouped variants"?[...new Map(
   [...assets].reverse().map(asset=>[asset.family??asset.id,asset])).values()].reverse():assets;
  status.textContent=(pack||term)?entries.length+" "+tr("Results")+" · "+assets.length+" "+tr("Assets"):"";
  results.classList.toggle("is-pack-list",!pack&&!term);
  results.dataset.size=filterValue("size");
  if(!pack&&!term){
   for(const item of packs){
    const card=action(item.name,"Layers",()=>openPack(item)),meta=document.createElement("span");
    meta.textContent=item.author+" · "+item.license+" · "+item.totalAssets+" "+tr("Assets");
    const description=document.createElement("span"),open=document.createElement("strong");
    description.textContent=tr(item.description);open.textContent=tr("Open pack");
    card.classList.add("ui-library-pack-card");
    card.prepend(picture(item.cover));card.append(meta,description,open);results.append(card);
   }
  }else{
   for(const asset of entries.slice(appendFrom,count)){
    const card=action(asset.name,"Image",()=>{if(pack){selected=asset;for(const item of results.children)item.setAttribute("aria-pressed",String(item===card));renderDetail();}else openPack(asset.pack,asset);});
    const caption=document.createElement("span");caption.textContent=asset.name;
    for(const node of [...card.childNodes])if(node.nodeType===Node.TEXT_NODE)node.remove();
    card.append(caption);card.title=asset.name;card.setAttribute("aria-label",asset.name);
    card.classList.add("ui-library-card");
    card.setAttribute("aria-pressed",String(selected===asset));
    if(pack&&asset.family){
     const variants=pack.assets.filter(item=>item.family===asset.family);
     if(variants.length>1){
      const badge=document.createElement("small");
      badge.className="ui-library-variants";badge.textContent=String(variants.length);
      badge.title=variants.map(item=>tr(item.color)).join(", ");card.append(badge);
     }
    }
    const thumbnail=picture(asset.preview);
    bindAssetDrag(card,dragType,asset.robloxAssetId,()=>thumbnail);
    card.prepend(thumbnail);results.append(card);
   }
   if(!assets.length)results.textContent=tr("No matching assets.");
   grid.dataset.more=String(entries.length>count);

  }
  if(!appendFrom)renderDetail();
 }
 grid.addEventListener("scroll",()=>{
  if(grid.dataset.more!=="true"||grid.scrollHeight-grid.clientHeight-grid.scrollTop>180)return;
  const previousCount=count;count+=48;render(previousCount);
 });
 query.oninput=()=>{count=48;grid.scrollTop=0;render();};
 return {dialog,dropped(id){remember("recent",id);dialog.close();},async open(){
  if(!dialog.open)show(dialog,"asset-library",query);
  if(packs.length){render();return;}
  results.textContent=tr("Loading assets…");
  try{packs=await loadEditorLibrary();render();}catch{results.textContent=tr("Asset library unavailable.");}
 }};
}
