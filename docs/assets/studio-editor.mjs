import {projectLimit,fileLimit,encodeProject,decodeProject,branchNodes,insertBranch,dropBranch,parentSize,scaleNode} from "./studio-editor-projects.mjs?v=1";
import {tr as translate} from "./locales.mjs?v=2.4.31";
import {bounds,clamp,exportLayout,limit,makeNode,removeNode,restoreNodes,moveInto,duplicateBranch,kinds,fonts,canContain,isText,isImage} from "./studio-editor-core.mjs?v=4";

const $=selector=>document.querySelector(selector);
const tr=label=>translate(document.documentElement.lang,label);
const legacyKey="roprofile.ui-editor.v1",key="roprofile.ui-editor.projects.v1";
const stage=$("#ui-editor-stage"),tree=$("#ui-editor-tree"),form=$("#ui-editor-inspector");
const output=$("#ui-editor-code"),status=$("#ui-editor-status"),empty=$("#ui-editor-empty");
const remove=$("#ui-editor-delete"),viewport=$("#ui-editor-viewport"),nest=$("#ui-editor-nest");
const textFields=$("#ui-editor-text-fields");
const layout=$(".ui-editor-layout"),workbench=document.createElement("div");
workbench.id="ui-editor-workbench";
const exportPanel=layout.nextElementSibling;
layout.before(workbench);workbench.append(layout,exportPanel);
function icon(name){
 const element=document.createElement("span");
 element.className="rp-tool-icon";
 element.setAttribute("aria-hidden","true");
 element.style.setProperty("--rp-icon",`url("/assets/icons/${name}.svg")`);
 return element;
}
function addIcon(element,image){
 element.classList.add("rp-tool-with-icon");
 element.prepend(icon(image));
}
for(const input of $(".ui-editor").querySelectorAll("input:not([type=checkbox]),select,textarea"))input.classList.add("rp-tool-field");
const objectIcons={Frame:"Layers",ScrollingFrame:"List",TextLabel:"Message",TextButton:"Commands",TextBox:"Code",ImageLabel:"Image",ImageButton:"Image"};
nest.classList.add("rp-check");
nest.closest("label").classList.add("rp-check-label");
for(const [element,image] of [[$(".ui-editor-layers h2"),"Layers"],[$(".ui-editor-canvas-head h2"),"Monitor"],[form.previousElementSibling,"Settings"],[$('label[for="ui-editor-code"]'),"Code"],[$("#ui-editor-copy"),"Copy"],[remove,"Trash"]]){
 if(element)addIcon(element,image);
}
function control(name,label,type,options=[]){
 const wrapper=document.createElement("label"),title=document.createElement("span");
 title.textContent=tr(label);
 const input=document.createElement(type==="select"?"select":"input");
 input.name=name;
 if(type==="select"){
  input.setAttribute("aria-label",tr(label));
  for(const option of options)input.add(new Option(tr(option),option));
 }else input.type=type;
 if(type!=="checkbox")input.classList.add("rp-tool-field");
 if(type==="checkbox"){
  wrapper.classList.add("rp-check-label");
  input.classList.add("rp-check");
  wrapper.append(input,title);
 }else wrapper.append(title,input);
 return [wrapper,input];
}
function section(label,specs,host=form){
 const group=document.createElement("details"),heading=document.createElement("summary"),grid=document.createElement("div");
 heading.textContent=tr(label);addIcon(heading,({Object:"Layers",Transform:"Grid","Layer appearance":"Eye",Typography:"Message",Image:"Image",Scrolling:"List"})[label]);grid.className="ui-editor-fields";
 const inputs=specs.map(spec=>{const [label,input]=control(...spec);grid.append(label);return input;});
 group.append(heading,grid);host.append(group);
 return [group,inputs];
}
const [, [name,parentChoice]]=section("Object", [["name","Name","text"],["parent","Parent","select"]]);
name.maxLength=80;
section("Transform", [["xScale","X scale","number"],["yScale","Y scale","number"],["widthScale","Width scale","number"],["heightScale","Height scale","number"],["anchorX","Anchor X","number"],["anchorY","Anchor Y","number"],["rotation","Rotation","number"],["zIndex","Z-index","number"]]);
section("Layer appearance", [["visible","Visible","checkbox"],["clip","Clip descendants","checkbox"],["transparency","Background transparency","number"],["stroke","Stroke width","number"],["strokeColor","Stroke color","color"]]);
const [typography]=section("Typography", [["font","Font","select",fonts],["horizontal","Horizontal alignment","select",["Left","Center","Right"]],["vertical","Vertical alignment","select",["Top","Center","Bottom"]],["textTransparency","Text transparency","number"],["wrapped","Wrap text","checkbox"]]);
const [imageSettings,[image]]=section("Image", [["image","Image asset ID","text"],["imageTransparency","Image transparency","number"]]);
image.inputMode="numeric";image.maxLength=18;
const [scrollSettings]=section("Scrolling", [["canvasHeight","Canvas height","number"]]);
const fields=[...form.querySelectorAll("[name]")].filter(field=>field!==parentChoice);
const toolbar=document.createElement("div");toolbar.className="ui-editor-toolbar";workbench.prepend(toolbar);
const [gridLabel,grid]=control("grid","Show grid","checkbox");
const [snapLabel,snapping]=control("snap","Snap to grid","checkbox");
const [sizeLabel,gridSize]=control("size","Grid size (px)","number");
Object.assign(gridSize,{min:4,max:128,step:1});
const fullscreen=document.createElement("button");fullscreen.type="button";fullscreen.className="button button-outline";
toolbar.append(gridLabel,snapLabel,sizeLabel,fullscreen);
const preferenceKey="roprofile.ui-editor.settings.v1";
let prefs;
try{prefs=JSON.parse(localStorage.getItem(preferenceKey));}catch{}
grid.checked=prefs?.grid!==false;snapping.checked=prefs?.snap===true;
gridSize.value=Number.isInteger(prefs?.size)&&prefs.size>=4&&prefs.size<=128?prefs.size:20;
const step=()=>Math.min(128,Math.max(4,Math.round(gridSize.valueAsNumber||20)));
for(const input of [grid,snapping,gridSize])input.addEventListener("change",()=>{
 gridSize.value=step();
 try{localStorage.setItem(preferenceKey,JSON.stringify({grid:grid.checked,snap:snapping.checked,size:step()}));}catch{}
 renderStage();
});
function updateFullscreen(){
 const on=document.fullscreenElement===workbench||workbench.classList.contains("is-expanded");
 fullscreen.textContent=tr(on?"Exit fullscreen":"Fullscreen");
 addIcon(fullscreen,on?"Close":"Maximize");
 fullscreen.setAttribute("aria-pressed",String(on));
}
fullscreen.onclick=async()=>{
 if(document.fullscreenElement===workbench){await document.exitFullscreen();return;}
 if(workbench.classList.contains("is-expanded")){workbench.classList.remove("is-expanded");updateFullscreen();return;}
 try{await workbench.requestFullscreen();}
 catch{workbench.classList.add("is-expanded");updateFullscreen();}
};
document.addEventListener("fullscreenchange",updateFullscreen);
document.addEventListener("keydown",event=>{
 if(event.key==="Escape"&&workbench.classList.contains("is-expanded")){workbench.classList.remove("is-expanded");updateFullscreen();fullscreen.focus();}
});
updateFullscreen();
const collapsed=new Set();
const sample=[
 makeNode(1,"Frame",null),
 {...makeNode(2,"TextLabel",1),x:20,y:20,width:280,text:"Hello Roblox",color:"#233557"},
 {...makeNode(3,"TextButton",1),x:20,y:84,text:"Play"},
];
let projects=[],current=0;
try{
 const data=JSON.parse(localStorage.getItem(key));
 if(Array.isArray(data?.projects)&&data.projects.length<=projectLimit){
  projects=data.projects.flatMap(project=>{
   const nodes=restoreNodes(project.nodes);
   return nodes&&typeof project.name==="string"&&project.name.trim()&&project.name.length<=80?[{name:project.name,nodes}]:[];
  });
  if(Number.isInteger(data.current)&&data.current>=0&&data.current<projects.length)current=data.current;
 }
}catch{}
if(!projects.length){
 let previous;
 try{previous=restoreNodes(JSON.parse(localStorage.getItem(legacyKey)));}catch{}
 projects=[{name:tr("Untitled project"),nodes:previous??sample}];
}
let nodes=projects[current].nodes,active=nodes[0]?.id??null,drag=null;
const selected=()=>nodes.find(node=>node.id===active);
const dimensions=()=>viewport.value.split("x").map(Number);
let previous=JSON.stringify(nodes);
const history=[],future=[];
let saved=false;
function persist(){
 projects[current].nodes=nodes;
 try{localStorage.setItem(key,JSON.stringify({projects,current}));saved=true;}
 catch{saved=false;projectStatus.textContent=tr("Browser storage is unavailable. Save a project file to keep your changes.");}
 renderStatus();
}
function save(){
 const snapshot=JSON.stringify(nodes);
 if(snapshot!==previous){
  history.push(previous);
  if(history.length>30)history.shift();
  future.length=0;previous=snapshot;
 }
 persist();
 updateHistoryButtons();
}
function restoreHistory(from,to){
 if(!from.length)return;
 to.push(JSON.stringify(nodes));
 previous=from.pop();nodes=JSON.parse(previous);
 if(!selected())active=nodes[0]?.id??null;
 sync();persist();updateHistoryButtons();
}
const projectTools=document.createElement("section"),projectStatus=document.createElement("p");
projectTools.className="ui-editor-panel ui-projects";
projectStatus.setAttribute("role","status");projectStatus.className="st-help";
const [projectLabel,projectChoice]=control("project","Project","select");
const [projectNameLabel,projectName]=control("project-name","Project name","text");projectName.maxLength=80;
function action(label,image,handler){
 const button=document.createElement("button");button.type="button";button.className="button button-outline";
 button.textContent=tr(label);addIcon(button,image);button.onclick=handler;return button;
}
const projectActions=document.createElement("div");projectActions.className="ui-project-actions";
const newButton=action("New project","Plus",()=>{addProject(tr("Untitled project"),[]);projectTools.hidden=false;projectName.focus();});
const deleteButton=action("Delete project","Trash",()=>{
 if(projects.length===1||!window.confirm(tr("Delete this local project?")))return;
 projects.splice(current,1);openProject(Math.min(current,projects.length-1));persist();
});
const undo=action("Undo","ArrowLeft",()=>restoreHistory(history,future)),redo=action("Redo","ArrowRight",()=>restoreHistory(future,history));
function updateHistoryButtons(){undo.disabled=!history.length;redo.disabled=!future.length;}
const scale=action("Convert to Scale","Grid",()=>{
 const node=selected();
 if(!node)return;
 const branch=branchNodes(nodes,node.id);
 const converted=branch.map(item=>scaleNode(item,parentSize(nodes,item.id,dimensions())));
 if(converted.some(item=>!item)){projectStatus.textContent=tr("This geometry is outside the supported Scale range.");return;}
 const byId=new Map(converted.map(item=>[item.id,item]));
 nodes=nodes.map(item=>byId.has(item.id)?{...byId.get(item.id),parent:item.parent}:item);
 sync();save();
 projectStatus.textContent=tr("Converted relative to the current parent size.");
});
toolbar.append(undo,redo,scale);
function download(content,suffix,type){
 const link=document.createElement("a"),url=URL.createObjectURL(new Blob([content],{type}));
 link.href=url;link.download="roprofile-"+suffix;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const saveProject=action("Save project file","Download",()=>download(encodeProject("project",projects[current].name,nodes),"project.rpui","application/json"));
const saveBranch=action("Save selected branch","Download",()=>{
 const node=selected();if(node)download(encodeProject("branch",node.name,branchNodes(nodes,node.id)),"branch.rpui","application/json");
});
const openFile=document.createElement("input");
openFile.type="file";openFile.accept=".rpui,application/json";openFile.hidden=true;
const importButton=action("Open project or branch","Package",()=>openFile.click());
projectActions.append(newButton,deleteButton,saveProject,saveBranch,importButton);
projectTools.append(projectLabel,projectNameLabel,projectActions,projectStatus,openFile);toolbar.before(projectTools);
function renderProjects(){
 projectChoice.replaceChildren(...projects.map((project,i)=>new Option(project.name,String(i))));
 projectChoice.value=String(current);projectName.value=projects[current].name;
 deleteButton.disabled=projects.length===1;newButton.disabled=projects.length>=projectLimit;
}
function openProject(index){
 current=index;nodes=projects[index].nodes;active=nodes[0]?.id??null;
 previous=JSON.stringify(nodes);history.length=future.length=0;collapsed.clear();search.value="";
 renderProjects();sync();updateHistoryButtons();
}
function addProject(title,content){
 if(projects.length>=projectLimit){projectStatus.textContent=tr("The local project limit is 8.");return;}
 projects.push({name:title,nodes:content});openProject(projects.length-1);persist();
}
projectChoice.onchange=()=>{openProject(Number(projectChoice.value));persist();};
projectName.onchange=()=>{
 projectTools.hidden=true;
 const label=projectName.value.trim();
 if(label)projects[current].name=label;
 renderProjects();persist();
};
openFile.onchange=async()=>{
 const file=openFile.files[0];openFile.value="";
 if(!file)return;
 let data;
 try{if(file.size<=fileLimit&&file.name.toLowerCase().endsWith(".rpui"))data=decodeProject(await file.text());}catch{}
 if(!data){projectStatus.textContent=tr("Invalid or unsupported RoProfile file.");return;}
 if(data.kind==="project"){addProject(data.name,data.nodes);return;}
 const parent=nest.checked&&canContain(selected()?.kind)?active:null;
 const result=insertBranch(nodes,data.nodes,parent);
 if(!result){projectStatus.textContent=tr("The layout can contain up to 40 elements.");return;}
 nodes=result.nodes;search.value="";select(result.id);save();
};
const lua=action("Download Luau","Download",()=>download(output.value,"ui.luau","text/plain"));
$("#ui-editor-copy").after(lua);
const explorerTools=document.createElement("div"),treeFeedback=document.createElement("p");
explorerTools.className="ui-editor-explorer-tools";
const [searchLabel,search]=control("tree-search","Search objects","search");
const rename=document.createElement("button"),duplicate=document.createElement("button");
for(const [button,label] of [[rename,"Rename object"],[duplicate,"Duplicate branch"]]){
 button.type="button";button.className="button button-outline";button.textContent=tr(label);
}
treeFeedback.className="st-help";treeFeedback.setAttribute("role","status");
addIcon(searchLabel,"Search");addIcon(rename,"Edit");addIcon(duplicate,"Copy");
explorerTools.append(rename,duplicate);
searchLabel.classList.add("ui-editor-tree-search");
tree.before(searchLabel,treeFeedback);tree.after(explorerTools);
search.addEventListener("input",renderTree);
function renameObject(){
 if(!selected())return;
 name.closest("details").open=true;
 name.focus();name.select();
}
function duplicateObject(){
 const result=duplicateBranch(nodes,active);
 if(!result){treeFeedback.textContent=tr("The layout can contain up to 40 elements.");return;}
 nodes=result.nodes;
 search.value="";
 select(result.id);
 tree.querySelector(`[data-node="${active}"]`)?.focus();
 save();
}
rename.onclick=renameObject;duplicate.onclick=duplicateObject;
function renderTree(){
 const query=search.value.trim().toLocaleLowerCase(),matches=new Set(),visible=new Set();
 if(query)for(const node of [...nodes].reverse()){
  if([node.name,node.kind].some(text=>text.toLocaleLowerCase().includes(query))){matches.add(node.id);visible.add(node.id);}
  if(visible.has(node.id))visible.add(node.parent);
 }
 rename.disabled=duplicate.disabled=!selected();
 treeFeedback.textContent=query?(matches.size?Intl.NumberFormat(document.documentElement.lang).format(matches.size)+" · "+tr("Matching objects"):tr("No matching objects.")):"";
 const children=new Map();
 for(const node of nodes){
  if(query&&!visible.has(node.id))continue;
  if(!children.has(node.parent))children.set(node.parent,[]);
  children.get(node.parent).push(node);
 }
 tree.replaceChildren();
 tree.tabIndex=0;
 tree.setAttribute("aria-label",tr("UI Explorer"));
 function append(parent,depth){
  for(const node of children.get(parent)??[]){
   const row=document.createElement("div"),button=document.createElement("button");
   row.className="ui-editor-tree-row";
   row.style.paddingInlineStart=Math.min(depth,6)*8+"px";
   button.type="button";button.className="button button-outline";button.dataset.node=String(node.id);
   button.setAttribute("aria-pressed",String(node.id===active));
   const title=document.createElement("span"),kind=document.createElement("small");
   title.textContent=node.name;kind.textContent=node.kind;kind.setAttribute("aria-hidden","true");
   const caption=document.createElement("span");
   caption.className="ui-editor-layer-caption";caption.append(title,kind);
   button.append(icon(objectIcons[node.kind]),caption);button.draggable=!query;
   if(!node.visible)button.append(icon("Eye"));
   if(!node.visible)row.classList.add("is-hidden-layer");
   if(!query&&children.has(node.id)){
    const toggle=document.createElement("button");
    toggle.type="button";toggle.className="button button-outline";toggle.dataset.toggle=String(node.id);
    toggle.setAttribute("aria-expanded",String(!collapsed.has(node.id)));
    toggle.setAttribute("aria-label",tr("Toggle children")+" · "+node.name);
    toggle.append(icon(collapsed.has(node.id)?"ChevronRight":"ChevronDown"));row.append(toggle);
   }
   row.append(button);tree.append(row);
   if(query||!collapsed.has(node.id))append(node.id,depth+1);
  }
 }
 append(null,0);
 empty.hidden=nodes.length>0;
 scale.disabled=saveBranch.disabled=!selected();
}
function renderStage(){
 const [w,h]=dimensions();
 stage.style.aspectRatio=w+" / "+h;
 updateZoom();
 stage.classList.toggle("has-grid",grid.checked);
 stage.style.backgroundSize=step()/w*100+"% "+step()/h*100+"%";
 const scrollPositions=new Map([...stage.querySelectorAll("[data-scroll]")].map(el=>[el.dataset.scroll,el.scrollTop]));
 const layers=new Map(),sizes=new Map();
 stage.replaceChildren();
 nodes.forEach(node=>{
  const element=document.createElement("div");
  const [pw,ph]=sizes.get(node.parent)??[w,h];
  const nw=Math.max(1,node.width+node.widthScale*pw),nh=Math.max(1,node.height+node.heightScale*ph);
  const x=node.x+node.xScale*pw-node.anchorX*nw,y=node.y+node.yScale*ph-node.anchorY*nh;
  const scrolling=node.kind==="ScrollingFrame",canvasHeight=scrolling?Math.max(nh,node.canvasHeight):nh;
  sizes.set(node.id,[nw,canvasHeight]);
  element.className="ui-editor-layer";element.dataset.node=String(node.id);
  element.classList.toggle("is-selected",node.id===active);
  element.hidden=!node.visible;
  Object.assign(element.style,{left:x/pw*100+"%",top:y/ph*100+"%",width:nw/pw*100+"%",height:nh/ph*100+"%",
   background:`color-mix(in srgb, ${node.color} ${(1-node.transparency)*100}%, transparent)`,
   borderRadius:Math.min(node.radius,nw/2,nh/2)/w*100+"cqw",zIndex:node.zIndex,
   transform:`rotate(${node.rotation}deg)`,overflow:node.clip&&node.rotation===0?"hidden":"visible",
   boxShadow:node.stroke?`0 0 0 ${node.stroke/w*100}cqw ${node.strokeColor}`:"none"});
  if(isText(node.kind)||isImage(node.kind)){
   const content=document.createElement("span"),align={Left:"start",Center:"center",Right:"end",Top:"start",Bottom:"end"};
   content.className="ui-editor-layer-content";
   Object.assign(content.style,{fontSize:node.textSize/w*100+"cqw",color:node.textColor,
    opacity:1-(isImage(node.kind)?node.imageTransparency:node.textTransparency),
    justifyItems:align[node.horizontal],alignItems:align[node.vertical],textAlign:node.horizontal.toLowerCase(),
    whiteSpace:node.wrapped?"pre-wrap":"pre",fontWeight:node.font.endsWith("Bold")?"700":"400",
    fontFamily:node.font==="Code"?"monospace":node.font==="Arial"?"Arial,sans-serif":"system-ui"});
   content.textContent=isImage(node.kind)?(node.image?"#"+node.image:tr("Image placeholder")):node.text;
   element.append(content);
  }
  if(node.id===active){
   const handle=document.createElement("span");
   handle.className="ui-editor-resize";
   handle.setAttribute("aria-hidden","true");
   element.append(handle);
  }
  (layers.get(node.parent)??stage).append(element);
  if(scrolling){
   const scroll=document.createElement("div"),canvas=document.createElement("div");
   scroll.className="ui-editor-scroll";scroll.dataset.scroll=String(node.id);
   canvas.style.height=canvasHeight/nh*100+"%";canvas.style.position="relative";
   scroll.append(canvas);element.prepend(scroll);layers.set(node.id,canvas);
  }else layers.set(node.id,element);
 });
 for(const scroll of stage.querySelectorAll("[data-scroll]"))scroll.scrollTop=scrollPositions.get(scroll.dataset.scroll)??0;
}
const palettes=new Map();
for(const input of fields.filter(field=>field.type==="color")){
 const menu=document.createElement("details"),trigger=document.createElement("summary"),panel=document.createElement("div"),hex=document.createElement("input");
 menu.className="ui-palette";panel.className="ui-palette-panel";hex.className="rp-tool-field";
 hex.type="text";hex.maxLength=7;hex.setAttribute("aria-label","HEX");
 for(const color of ["#ffffff","#111827","#1e293b","#233557","#4569d8","#0284c7","#14b8a6","#22c55e","#eab308","#f97316","#ef4444","#ec4899","#a855f7","#64748b"]){
  const chip=document.createElement("button");chip.type="button";chip.style.background=color;
  chip.setAttribute("aria-label",color);chip.onclick=()=>apply(color);panel.append(chip);
 }
 function apply(color){
  input.value=color;input.dispatchEvent(new Event("input",{bubbles:true}));menu.open=false;trigger.focus();
 }
 hex.onchange=()=>{if(/^#[0-9a-f]{6}$/i.test(hex.value))apply(hex.value);else hex.value=input.value;};
 panel.append(hex);menu.append(trigger,panel);
 const label=input.closest("label"),wrapper=document.createElement("div");
 wrapper.className="ui-editor-color-field";
 trigger.setAttribute("aria-label",label.textContent.trim());
 label.before(wrapper);wrapper.append(label,menu);input.hidden=true;
 palettes.set(input,()=>{hex.value=input.value;trigger.textContent=input.value;trigger.style.setProperty("--swatch",input.value);});
}
function syncFields(){
 const node=selected();
 form.hidden=!node;
 remove.disabled=!node;
 nest.disabled=!canContain(node?.kind);
 if(nest.disabled)nest.checked=false;
 if(!node)return;
 textFields.hidden=typography.hidden=!isText(node.kind);
 imageSettings.hidden=!isImage(node.kind);
 scrollSettings.hidden=node.kind!=="ScrollingFrame";
 form.elements.radius.closest("label").hidden=!scrollSettings.hidden;
 for(const field of fields){
  if(field.type==="checkbox")field.checked=node[field.name];
  else field.value=node[field.name];
  palettes.get(field)?.();
 }
 parentChoice.replaceChildren(new Option("ScreenGui",""),...removeNode(nodes,node.id).filter(item=>canContain(item.kind)).map(item=>new Option(item.name,item.id)));
 parentChoice.value=node.parent??"";
}
function renderOutput(){output.value=exportLayout(nodes);renderStatus();}
function sync(){renderTree();syncFields();renderStage();renderOutput();}
function change(){renderStage();renderOutput();save();}
function select(id){
 active=id;
 for(let node=selected();node?.parent!=null;node=nodes.find(item=>item.id===node.parent))collapsed.delete(node.parent);
 sync();
}
for(const field of fields){
 if(bounds[field.name]){const [min,max,step=1]=bounds[field.name];Object.assign(field,{min,max,step});}
 field.addEventListener("input",()=>{
  const node=selected();
  if(field.type==="number"&&!Number.isFinite(field.valueAsNumber))return;
  if((field===name&&!field.value.trim())||(field===image&&!/^\d{0,18}$/.test(field.value)))return;
  node[field.name]=field.type==="number"?clamp(field.name,field.valueAsNumber):field.type==="checkbox"?field.checked:field.value;
  palettes.get(field)?.();
  if(field===name)renderTree();
  change();
 });
 field.addEventListener("change",syncFields);
}
parentChoice.addEventListener("change",()=>{
 const parent=parentChoice.value?Number(parentChoice.value):null;
 nodes=moveInto(nodes,active,parent);
 for(let id=parent;id!==null;id=nodes.find(node=>node.id===id)?.parent??null)collapsed.delete(id);
 sync();save();
});
form.addEventListener("submit",event=>event.preventDefault());
tree.addEventListener("click",event=>{
 const toggle=event.target.closest("[data-toggle]");
 if(toggle){
  const id=Number(toggle.dataset.toggle);
  if(!collapsed.delete(id))collapsed.add(id);
  renderTree();tree.querySelector(`[data-toggle="${id}"]`).focus();return;
 }
 const button=event.target.closest("[data-node]");
 if(!button)return;
 select(Number(button.dataset.node));
 tree.querySelector(`[data-node="${active}"]`)?.focus();
});
tree.addEventListener("keydown",event=>{
 if(event.target.dataset.node===String(active)){
  if(event.key==="F2"){event.preventDefault();renameObject();return;}
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="d"){event.preventDefault();duplicateObject();return;}
 }
 const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
 if(!direction||!selected()||event.target.dataset.node!==String(active))return;
 event.preventDefault();
 const distance=snapping.checked?step()*(event.shiftKey?5:1):event.shiftKey?10:1,node=selected();
 for(const [key,delta] of [["x",direction[0]],["y",direction[1]]]){
  if(!delta)continue;
  const origin=snapping.checked?Math.round(node[key]/step())*step():node[key];
  node[key]=clamp(key,origin+delta*distance);
 }
 syncFields();change();
});
const add=$(".ui-editor-add");
explorerTools.after(add);
const [insertLabel,insertKind]=control("kind","Insert object","select",kinds);
const insert=document.createElement("button");insert.type="button";insert.className="button button-primary";insert.textContent=tr("Insert");
add.append(insertLabel,insert);
for(const button of add.querySelectorAll("button"))addIcon(button,button.dataset.addKind?objectIcons[button.dataset.addKind]:"Plus");
for(const button of add.querySelectorAll("button")){
 button.addEventListener("click",()=>{
  if(nodes.length>=limit){status.textContent=tr("The layout can contain up to 40 elements.");return;}
  const used=new Set(nodes.map(item=>item.id));
  let id=1;
  while(used.has(id))id++;
  const parent=nest.checked?selected().id:null;
  collapsed.delete(parent);
  const next=makeNode(id,button.dataset.addKind??insertKind.value,parent);
  nodes=[...nodes,next];
  status.textContent="";
  select(id);save();
 });
}
remove.addEventListener("click",deleteObject);
function deleteObject(){
 if(!selected())return;
 const parent=selected().parent;
 nodes=removeNode(nodes,active);
 select(parent??nodes[0]?.id??null);save();
}
let dragNode=null,dropMarker=null;
function clearDrop(){dropMarker?.removeAttribute("data-drop");dropMarker=null;}
function targetDrop(event){
 const button=event.target.closest("[data-node]");
 if(!button)return {id:null,where:"inside",marker:tree};
 const rect=button.getBoundingClientRect(),fraction=(event.clientY-rect.top)/rect.height;
 const id=Number(button.dataset.node),item=nodes.find(node=>node.id===id);
 const where=canContain(item?.kind)&&fraction>=.25&&fraction<=.75?"inside":fraction<.5?"before":"after";
 return {id,where,marker:button};
}
tree.addEventListener("dragstart",event=>{
 const item=event.target.closest("[data-node]");
 if(!item||search.value.trim()){event.preventDefault();return;}
 dragNode=Number(item.dataset.node);
 event.dataTransfer.effectAllowed="move";event.dataTransfer.setData("text/plain",String(dragNode));
});
tree.addEventListener("dragover",event=>{
 if(dragNode===null)return;
 const {id,where,marker}=targetDrop(event);
 if(dropBranch(nodes,dragNode,id,where)===nodes){clearDrop();return;}
 event.preventDefault();event.dataTransfer.dropEffect="move";
 clearDrop();dropMarker=marker;marker.dataset.drop=where;
});
tree.addEventListener("dragleave",event=>{if(!tree.contains(event.relatedTarget))clearDrop();});
tree.addEventListener("drop",event=>{
 if(dragNode===null)return;
 event.preventDefault();
 const {id,where}=targetDrop(event),moved=dragNode;
 nodes=dropBranch(nodes,moved,id,where);dragNode=null;clearDrop();
 select(moved);save();
});
tree.addEventListener("dragend",()=>{dragNode=null;clearDrop();});
function editText(){
 if(!isText(selected()?.kind))return;
 const field=form.elements.text;field.focus();field.select();
}
workbench.addEventListener("keydown",event=>{
 if(event.defaultPrevented||event.target.closest("input,textarea,select,[contenteditable]"))return;
 const key=event.key.toLowerCase(),mod=event.ctrlKey||event.metaKey;
 const run=mod&&key==="z"?(event.shiftKey?()=>restoreHistory(future,history):()=>restoreHistory(history,future)):
  mod&&key==="y"?()=>restoreHistory(future,history):
  mod&&key==="s"?persist:mod&&key==="d"?duplicateObject:key==="delete"?deleteObject:key==="f2"?renameObject:key==="f4"?editText:key==="f"?focusLayer:null;
 if(run){event.preventDefault();run();}
});
const keys=document.createElement("details"),keysTitle=document.createElement("summary"),keysHelp=document.createElement("p");
keys.className="ui-editor-shortcuts";keysTitle.textContent=tr("Desktop shortcuts");
keysHelp.textContent=tr("Desktop offers tree drag-and-drop and keyboard shortcuts. Delete removes a branch, F2 renames, F4 edits text, Ctrl+D duplicates, Ctrl+Z undoes, and Ctrl+Shift+Z redoes. Arrow keys move a focused layer; Shift increases the step and Alt temporarily disables snapping while dragging.");
const textHelp=document.createElement("p");
textHelp.textContent=tr("Double-click text on the canvas to edit it. Convert to Scale applies to the selected branch.");
const viewHelp=document.createElement("p");
viewHelp.textContent=tr("F brings the selected layer into view. Ctrl+S saves to this browser.");
keys.append(keysTitle,keysHelp,textHelp,viewHelp);
viewport.addEventListener("change",renderStage);
let lastClick=null;
stage.tabIndex=0;
stage.addEventListener("pointerdown",event=>{
 const layer=event.target.closest("[data-node]");
 if(!layer||!event.isPrimary||event.button!==0)return;
 event.preventDefault();
 select(Number(layer.dataset.node));
 stage.focus({preventScroll:true});
 const node=selected();
 const resizing=event.target.closest(".ui-editor-resize");
 const [xKey,yKey]=resizing?["width","height"]:["x","y"];
 drag={nodeId:node.id,mouse:event.pointerType==="mouse",moved:false,id:event.pointerId,x:event.clientX,y:event.clientY,xKey,yKey,startX:node[xKey],startY:node[yKey],
  scale:dimensions()[0]/stage.getBoundingClientRect().width};
 stage.setPointerCapture(event.pointerId);
});
stage.addEventListener("pointermove",event=>{
 if(drag?.id!==event.pointerId)return;
 if(!drag.moved&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<3)return;
 drag.moved=true;
 const node=selected();
 for(const [key,value] of [[drag.xKey,drag.startX+(event.clientX-drag.x)*drag.scale],[drag.yKey,drag.startY+(event.clientY-drag.y)*drag.scale]]){
  const snapped=snapping.checked&&!event.altKey?Math.round(value/step())*step():value;
  node[key]=clamp(key,snapped);
 }
 syncFields();renderStage();
});
for(const eventName of ["pointerup","pointercancel","lostpointercapture"]){
 stage.addEventListener(eventName,event=>{
  if(drag?.id!==event.pointerId)return;
  const click=event.type==="pointerup"&&drag.mouse&&!drag.moved,id=drag.nodeId;
  drag=null;renderOutput();save();
  if(click){
   const time=performance.now();
   if(lastClick?.id===id&&time-lastClick.time<400){lastClick=null;editText();}
   else lastClick={id,time};
  }else lastClick=null;
 });
}
$("#ui-editor-copy").addEventListener("click",async()=>{
 try{await navigator.clipboard.writeText(output.value);status.textContent=tr("Copied!");}
 catch{output.focus();output.select();status.textContent=tr("Select and copy the Luau code.");}
});
const explorer=$(".ui-editor-layers"),inspector=form.closest(".ui-editor-panel");
const canvasViewport=stage.parentElement;
const preference="roprofile.ui-editor.layout.v2";
const defaults={left:248,right:296,hideExplorer:false,hideProperties:false};
let arrangement={...defaults};
try{
 const data=JSON.parse(localStorage.getItem(preference));
 for(const side of ["left","right"])if(Number.isFinite(data?.[side]))arrangement[side]=Math.max(170,Math.min(420,data[side]));
 for(const flag of ["hideExplorer","hideProperties"])if(typeof data?.[flag]==="boolean")arrangement[flag]=data[flag];
}catch{}
function placePanels(save=true){
 explorer.hidden=arrangement.hideExplorer;inspector.hidden=arrangement.hideProperties;
 leftDivider.hidden=explorer.hidden;rightDivider.hidden=inspector.hidden;
 layout.style.setProperty("--editor-left",explorer.hidden?"0px":arrangement.left+"px");
 layout.style.setProperty("--editor-right",inspector.hidden?"0px":arrangement.right+"px");
 layout.dataset.explorer=String(!explorer.hidden);layout.dataset.properties=String(!inspector.hidden);
 for(const [divider,side] of [[leftDivider,"left"],[rightDivider,"right"]])divider.setAttribute("aria-valuenow",arrangement[side]);
 if(save)try{localStorage.setItem(preference,JSON.stringify(arrangement));}catch{}
}
function separator(side,label){
 const item=document.createElement("div");item.className="ui-editor-divider";item.tabIndex=0;
 item.setAttribute("role","separator");item.setAttribute("aria-orientation","vertical");item.setAttribute("aria-label",tr(label));
 item.setAttribute("aria-valuemin","170");item.setAttribute("aria-valuemax","420");
 const sign=side==="left"?1:-1;
 let start;
 function resize(value){arrangement[side]=Math.round(Math.max(170,Math.min(420,value)));placePanels();}
 item.addEventListener("pointerdown",event=>{if(event.button!==0)return;start={x:event.clientX,width:arrangement[side]};item.setPointerCapture(event.pointerId);});
 item.addEventListener("pointermove",event=>{if(start&&item.hasPointerCapture(event.pointerId))resize(start.width+(event.clientX-start.x)*sign);});
 item.addEventListener("lostpointercapture",()=>{start=null;});
 item.addEventListener("keydown",event=>{
  if(!["ArrowLeft","ArrowRight"].includes(event.key))return;
  event.preventDefault();resize(arrangement[side]+(event.key==="ArrowRight"?1:-1)*sign*16);
 });
 return item;
}
const leftDivider=separator("left","Resize Explorer"),rightDivider=separator("right","Resize Properties");
explorer.after(leftDivider);inspector.before(rightDivider);
let zoom=null;
const zoomBadge=document.createElement("output");zoomBadge.className="ui-editor-zoom";
function updateZoom(){
 const [width,height]=dimensions();
 const availableWidth=canvasViewport.clientWidth-12,availableHeight=canvasViewport.clientHeight-12;
 const fit=Math.min(1,Math.max(.01,Math.min(availableWidth/width,availableHeight/height)));
 const effective=zoom??fit;
 stage.style.width=Math.round(width*effective)+"px";
 zoomBadge.textContent=Math.round(effective*100)+"%";
 canvasViewport.classList.toggle("is-fit",zoom===null);
}
function zoomBy(delta){
 const current=Number(zoomBadge.textContent.replace("%",""))/100||1;
 zoom=Math.min(2,Math.max(.1,Math.round((current+delta)*100)/100));updateZoom();
}
function fitView(){zoom=null;canvasViewport.scrollTop=canvasViewport.scrollLeft=0;updateZoom();}
function focusLayer(){
 const item=stage.querySelector(`[data-node="${active}"]`);
 if(!item)return;
 item.scrollIntoView({block:"nearest",inline:"nearest"});stage.focus({preventScroll:true});
}
const zoomOut=action("Zoom out","Minus",()=>zoomBy(-.1)),zoomIn=action("Zoom in","Plus",()=>zoomBy(.1)),fit=action("Fit view","Monitor",fitView);
toolbar.insertBefore(zoomOut,fullscreen);toolbar.insertBefore(zoomBadge,fullscreen);toolbar.insertBefore(zoomIn,fullscreen);toolbar.insertBefore(fit,fullscreen);
const titleBar=document.createElement("div");titleBar.className="ui-editor-titlebar";
const heading=document.createElement("strong");heading.textContent="RoProfile UI Editor";addIcon(heading,"Layers");
titleBar.append(heading,projectLabel);workbench.prepend(titleBar);
const menus=document.createElement("nav");menus.className="ui-editor-menus";
toolbar.before(menus);
function menu(label,entries){
 const details=document.createElement("details"),summary=document.createElement("summary"),body=document.createElement("div");
 summary.textContent=tr("Editor "+label)===("Editor "+label)?label:tr("Editor "+label);body.className="ui-editor-menu";
 for(const entry of entries){
  if(entry instanceof HTMLButtonElement){body.append(entry);continue;}
  const [title,iconName,run]=entry;
  body.append(action(title,iconName,()=>{details.open=false;run();}));
 }
 details.append(summary,body);menus.append(details);
 details.addEventListener("toggle",()=>{if(details.open)for(const peer of menus.children)if(peer!==details)peer.open=false;});
 body.addEventListener("click",event=>{if(event.target.closest("button"))details.open=false;});
 details.addEventListener("keydown",event=>{if(event.key==="Escape"){event.stopPropagation();details.open=false;summary.focus();}});
}
const togglePanel=key=>{arrangement[key]=!arrangement[key];placePanels();};
menu("File",[newButton,["Rename project","Edit",()=>{projectTools.hidden=false;projectName.focus();}],importButton,saveProject,saveBranch,["Export Luau","Code",()=>lua.click()],deleteButton]);
menu("Edit",[["Undo","ArrowLeft",()=>undo.click()],["Redo","ArrowRight",()=>redo.click()],["Rename object","Edit",renameObject],["Duplicate branch","Copy",duplicateObject],["Delete selected element","Trash",deleteObject]]);
menu("Insert",[["Insert object","Plus",()=>{arrangement.hideExplorer=false;placePanels();insertKind.focus();}]]);
menu("View",[["Fullscreen","Monitor",()=>fullscreen.click()],["Show grid","Grid",()=>grid.click()],["Snap to grid","Grid",()=>snapping.click()],
 ["UI Explorer","Layers",()=>togglePanel("hideExplorer")],["Properties","Settings",()=>togglePanel("hideProperties")],
 ["Zoom in","Plus",()=>zoomBy(.1)],["Zoom out","Minus",()=>zoomBy(-.1)],["Fit view","Monitor",fitView],
 ["Reset layout","Refresh",()=>{arrangement={...defaults};placePanels();fitView();}],["Desktop shortcuts","Help",()=>{keys.open=!keys.open;}]]);
const footer=document.createElement("div"),state=document.createElement("p");footer.className="ui-editor-footer";state.setAttribute("role","status");
footer.append(state,action("Open project or branch","Package",()=>importButton.click()),action("Save project file","Download",()=>saveProject.click()),lua);
lua.classList.replace("button-outline","button-primary");
workbench.append(footer,projectStatus,keys);
projectTools.hidden=true;
function renderStatus(){
 const count=1+nodes.reduce((n,node)=>n+1+Number(node.radius>0&&node.kind!=="ScrollingFrame")+Number(node.stroke>0),0);
 state.textContent=count+" "+tr("instances")+" · "+tr(saved?"Project saved":"Project in memory");
}
placePanels(false);
const viewportObserver=new ResizeObserver(updateZoom);viewportObserver.observe(canvasViewport);
renderProjects();sync();updateHistoryButtons();persist();
