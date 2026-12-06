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
 const filters=document.createElement("div"),results=document.createElement("div"),detail=document.createElement("div");
 filters.className="ui-library-filters";results.className="ui-library-results";detail.className="ui-library-detail";
 dialog.append(title,queryLabel,filters,results,detail,action("Close","Close",()=>dialog.close()));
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
  ["size","Thumbnail size",["Small","Medium","Large"]],["list","Show",["All assets","Favorites","Recently used"]]]){
  const [row,field]=control("library-"+key,label,"select",options);
  filters.append(row);fields.set(key,field);
  field.onchange=()=>{count=48;render();};
 }
 const back=action("All packs","ArrowLeft",()=>{pack=null;selected=null;query.value="";render();});
 filters.prepend(back);
 function picture(url){const img=document.createElement("img");img.alt="";img.loading="lazy";img.src=url;return img;}
 function filterValue(key){return fields.get(key).value;}
 function renderDetail(){
  detail.replaceChildren();
  if(!selected)return;
  const asset=selected,meta=document.createElement("p"),link=document.createElement("a");
  link.href=pack.licenseFile;link.textContent=pack.license;
  meta.append(asset.originalName+" · "+pack.author+" · ",link);
  detail.append(picture(asset.preview),meta,action("Favorites","Star",()=>{remember("favorites",asset.robloxAssetId);render();}));
  detail.querySelector("button").setAttribute("aria-pressed",String(saved.favorites.includes(asset.robloxAssetId)));
  for(const [label,kind] of [["Insert ImageLabel","ImageLabel"],["Insert ImageButton","ImageButton"],["Apply to selected object",null]]){
   detail.append(action(label,"Image",()=>{if(apply(kind,asset)){remember("recent",asset.robloxAssetId);dialog.close();}}));
  }
 }
 function openPack(next,asset=null){
  pack=next;selected=asset;count=48;
  for(const key of ["category","color"]){
   const field=fields.get(key);
   field.replaceChildren(new Option(tr("All assets"),""),...[...new Set(pack.assets.map(item=>item[key]))].sort().map(value=>new Option(tr(value),value)));
  }
  query.value="";render();
 }
 function render(){
  results.replaceChildren();
  filters.hidden=!pack;
  const term=query.value.trim().toLocaleLowerCase();
  const match=asset=>[asset.name,asset.originalName,...asset.tags].join(" ").toLocaleLowerCase().includes(term);
  const assets=pack?pack.assets.filter(asset=>(!filterValue("category")||asset.category===filterValue("category"))&&
   (!filterValue("color")||asset.color===filterValue("color"))&&match(asset)&&
   (filterValue("list")==="Favorites"?saved.favorites.includes(asset.robloxAssetId):
    filterValue("list")==="Recently used"?saved.recent.includes(asset.robloxAssetId):true)):
   packs.flatMap(item=>term?item.assets.filter(match).map(asset=>({...asset,pack:item})):[]);
  if(pack&&filterValue("sort")==="Name")assets.sort((a,b)=>a.name.localeCompare(b.name));
  results.dataset.size=filterValue("size");
  if(!pack&&!term){
   for(const item of packs){
    const card=action(item.name,"Layers",()=>openPack(item)),meta=document.createElement("span");
    meta.textContent=item.author+" · "+item.totalAssets+" · "+item.license+" · "+tr(item.description);
    card.prepend(picture(item.cover));card.append(meta);results.append(card);
   }
  }else{
   for(const asset of assets.slice(0,count)){
    const card=action(asset.name,"Image",()=>{if(pack){selected=asset;renderDetail();}else openPack(asset.pack,asset);});
    card.draggable=true;
    card.addEventListener("dragstart",event=>{
     event.dataTransfer.effectAllowed="copy";
     event.dataTransfer.setData(dragType,asset.robloxAssetId);
    });
    card.prepend(picture(asset.preview));results.append(card);
   }
   if(!assets.length)results.textContent=tr("No matching assets.");
   if(assets.length>count)results.append(action("Show more","Plus",()=>{count+=48;render();}));
  }
  renderDetail();
 }
 query.oninput=()=>{count=48;render();};
 return {dialog,dropped(id){remember("recent",id);dialog.close();},async open(){
  if(!dialog.open)show(dialog,"asset-library",query);
  if(packs.length){render();return;}
  results.textContent=tr("Loading assets…");
  try{packs=await loadEditorLibrary();render();}catch{results.textContent=tr("Asset library unavailable.");}
 }};
}
