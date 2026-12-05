import {parseImageAsset,thumbnailLoader,readAssetCatalog,imageApiOrigin} from "./studio-editor-images.mjs?v=3";
import {layoutSchemas,nodeLayout,normalizeLayout,layoutBoxes} from "./studio-editor-layouts.mjs?v=5";
import {exportRbxmx,importRbxmx} from "./studio-editor-rbxmx.mjs?v=8";
import {resizeGeometry,rotateVector,wrappedRotation,nearestAlignment,screenPreviewRegions} from "./studio-editor-geometry.mjs?v=9";
import {createSequenceEditor} from "./studio-editor-sequence.mjs?v=7";
import {builtinTemplates} from "./studio-editor-templates.mjs?v=9";
import {createColorPicker} from "./studio-editor-color.mjs?v=5";
import {fontFamilies} from "./studio-editor-fonts.mjs?v=1";
import {projectLimit,fileLimit,paletteLimit,normalizePalette,encodeProject,decodeProject,encodeLuauProject,decodeLuauProject,branchNodes,insertBranch,dropBranch,parentSize,scaleNode} from "./studio-editor-projects.mjs?v=10";
import {tr as translate} from "./locales.mjs?v=2.4.49";
import {automaticSizes,paddingInsets,paddedSize,paddingSides,flexModes,lineAlignments,screenGuiDefaults,screenGuiEnums,restoreScreenGui,bounds,clamp,exportLayout,limit,makeNode,removeNode,restoreNodes,moveInto,duplicateBranch,kinds,fonts,fontWeights,logicalNodeSize,gradientStops,gradientSequences,hasObjectGradient,canContain,isText,isImage} from "./studio-editor-core.mjs?v=13";

const $=selector=>document.querySelector(selector);
const tr=label=>{
 const localized=translate(document.documentElement.lang,label);
 return localized===label?label.replace(/^UI editor /,""):localized;
};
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
const objectIcons={Frame:"Layers",CanvasGroup:"Layers",ScrollingFrame:"List",TextLabel:"Message",TextButton:"Commands",TextBox:"Code",ImageLabel:"Image",ImageButton:"Image",ViewportFrame:"Monitor",VideoFrame:"Monitor"};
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
  for(const option of options)input.add(new Option(tr((name==="fontWeight"||name==="fontStyle"||name==="gradientTarget"?"UI editor ":"")+option),option));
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
 heading.textContent=tr(label==="Gradient"?"UI editor Gradient":label);addIcon(heading,({Object:"Layers",Transform:"Grid","Layer appearance":"Eye",Typography:"Message",Image:"Image",Scrolling:"List",FontFace:"Message",Gradient:"Grid","Canvas group":"Layers",Behavior:"Settings","Size constraints":"Grid","Text size constraints":"Message","Text input":"Message"})[label]);grid.className="ui-editor-fields";
 const inputs=specs.map(spec=>{const [label,input]=control(...spec);grid.append(label);return input;});
 group.append(heading,grid);host.append(group);
 return [group,inputs];
}
const [, [name,parentChoice]]=section("Object", [["name","Name","text"],["parent","Parent","select"]]);
name.maxLength=80;
const [transformSection]=section("Transform", [["anchorX","Anchor X","number"],["anchorY","Anchor Y","number"],["rotation","Rotation","number"],["zIndex","Z-index","number"]]);
for(const [title,entries] of [["Position",[["xScale","X scale"],["x","X offset"],["yScale","Y scale"],["y","Y offset"]]],["Size",[["widthScale","Width scale"],["width","Width"],["heightScale","Height scale"],["height","Height"]]]]){
 const group=document.createElement("details"),heading=document.createElement("summary"),rows=document.createElement("div");
 heading.textContent=tr(title);rows.className="ui-editor-fields";group.className="ui-editor-udim2";group.open=true;
 for(const [key,label] of entries){
  const existing=form.elements[key];
  rows.append(existing?existing.closest("label"):control(key,label,"number")[0]);
 }
 group.append(heading,rows);transformSection.before(group);
}
for(const rows of form.querySelectorAll(".ui-editor-fields"))if(!rows.children.length)rows.remove();

section("Layer appearance", [["visible","Visible","checkbox"],["active","Active object","checkbox"],["clip","Clip descendants","checkbox"],["transparency","Background transparency","number"],["stroke","Stroke width","number"],["strokeColor","Stroke color","color"],["strokeTransparency","Stroke transparency","number"],["strokeEnabled","Stroke enabled","checkbox"],
 ["borderSize","Border size","number"],["borderColor","Border color","color"]]);
const [, [fontFamilyInput]]=section("FontFace", [["fontFamily","Font family","select"],["fontWeight","Font weight","select",fontWeights],["fontStyle","Font style","select",["Normal","Italic"]]]);
fontFamilyInput.add(new Option(tr("Legacy font"),""));
for(const [family,record] of Object.entries(fontFamilies))fontFamilyInput.add(new Option(record.name+(record.files.length?"":" · "+tr("Roblox export only")),family));
const fontFaceSection=fontFamilyInput.closest("details");
const [gradientSection]=section("Gradient", [["gradient","Enable gradient","checkbox"],["gradientTarget","Gradient target","select",["object","stroke"]],
 ["gradientRotation","Gradient rotation","number"],["gradientOffsetX","Gradient X offset","number"],["gradientOffsetY","Gradient Y offset","number"],
 ["gradientStart","Gradient start","color"],["gradientStartTransparency","Start transparency","number"],
 ["gradientMiddle","Middle stop","checkbox"],["gradientTime","Middle position","number"],
 ["gradientMid","Gradient middle","color"],["gradientMidTransparency","Middle transparency","number"],
 ["gradientEnd","Gradient end","color"],["gradientEndTransparency","End transparency","number"]]);
const [typography]=section("Typography", [["font","Font","select",fonts],["horizontal","Horizontal alignment","select",["Left","Center","Right"]],["vertical","Vertical alignment","select",["Top","Center","Bottom"]],["textTransparency","Text transparency","number"],["wrapped","Wrap text","checkbox"],["textScaled","Scale text","checkbox"]]);
const [textBoxSettings,[placeholder]]=section("Text input",[["placeholder","Placeholder text","text"],["placeholderColor","Placeholder color","color"],["clearText","Clear on focus","checkbox"],["multiLine","Multiline","checkbox"],["textEditable","Text editable","checkbox"]]);
placeholder.maxLength=120;
const [constraintsSection]=section("Size constraints", [
 ["aspectConstraint","Keep aspect ratio","checkbox"],["ratio","Aspect ratio","number"],
 ["sizeConstraint","Limit object size","checkbox"],["minWidth","Minimum width","number"],["minHeight","Minimum height","number"],
 ["maxWidth","Maximum width","number"],["maxHeight","Maximum height","number"]
]);
const [textConstraintSection]=section("Text size constraints",[
 ["textConstraint","Limit text size","checkbox"],["minText","Minimum text size","number"],["maxText","Maximum text size","number"]
]);
const [imageSettings,[image]]=section("Image", [["image","Image asset ID","text"],["imageTransparency","Image transparency","number"],["imageColor","Image tint","color"],["scaleType","Scale type","select",["Stretch","Slice","Tile","Fit","Crop"]],["resampleMode","ResampleMode","select",["Default","Pixelated"]],["rectOffsetX","ImageRectOffset X","number"],["rectOffsetY","ImageRectOffset Y","number"],["rectSizeX","ImageRectSize X","number"],["rectSizeY","ImageRectSize Y","number"],["sliceLeft","SliceCenter Min X","number"],["sliceTop","SliceCenter Min Y","number"],["sliceRight","SliceCenter Max X","number"],["sliceBottom","SliceCenter Max Y","number"],["tileOffsetX","TileSize X Offset","number"],["tileOffsetY","TileSize Y Offset","number"],["tileScaleX","TileSize X Scale","number"],["tileScaleY","TileSize Y Scale","number"],["sliceScale","SliceScale","number"]]);
image.inputMode="numeric";image.maxLength=18;
const [scrollSettings]=section("Scrolling", [["canvasHeight","Canvas height","number"]]);
const [groupSettings]=section("Canvas group",[["groupColor","Group tint","color"],["groupTransparency","Group transparency","number"]]);
section("Behavior",[["interactable","Interactable","checkbox"],["selectable","Selectable","checkbox"],["selectionOrder","Selection order","number"],["layoutOrder","Layout order","number"],["borderMode","Border mode","select",["Outline","Middle","Inset"]]]);
const [layoutProperties]=section("List layout",[["listLayout","Fill direction","select",["None","Vertical","Horizontal"]],["listGap","List gap","number"]]);
const listNotice=document.createElement("p");listNotice.className="st-help";listNotice.textContent=tr("Position is controlled by the parent layout.");
transformSection.before(listNotice);
const [componentSection,[componentKind]]=section("Layout component",[["layoutKind","Roblox class","select",["None",...Object.keys(layoutSchemas)]]]);
const componentFields=document.createElement("div");componentFields.className="ui-editor-fields";componentSection.append(componentFields);
const layoutSupport=document.createElement("p");layoutSupport.className="st-help";componentSection.append(layoutSupport);
const pageIndex=new Map();
function syncLayout(node){
 componentSection.hidden=!canContain(node.kind);
 const component=nodeLayout(node);
 componentKind.value=component?.kind??"None";
 componentFields.replaceChildren();
 layoutProperties.hidden=!canContain(node.kind)||Boolean(node.layout);
 layoutSupport.textContent=component?.kind==="UITableLayout"?tr("Table preview estimates track sizes from visible cells."):
  component?.kind==="UIPageLayout"?tr("Page preview shows one child at a time. Studio handles transitions and input."):"";
 if(!component)return;
 function update(key,value){
  const next=normalizeLayout({...nodeLayout(node),[key]:value});
  if(next){node.layout=next;renderTree();change();}
 }
 for(const [key,spec] of Object.entries(layoutSchemas[component.kind])){
  const value=component[key];
  const parts=Array.isArray(value)?(value.length===2?["Scale","Offset"]:["X Scale","X Offset","Y Scale","Y Offset"]):[""];
  for(const [index,part] of parts.entries()){
   const [label,input]=control(key,part?key+" "+part:key,spec.values?"select":spec.type==="bool"?"checkbox":"number",spec.values?.filter(Boolean));
   if(spec.type==="bool")input.checked=value;else input.value=Array.isArray(value)?value[index]:value;
   if(input.type==="number")input.step=spec.type==="int"||part.endsWith("Offset")?1:"any";
   input.onchange=()=>{
    let next=input.type==="checkbox"?input.checked:input.type==="number"?input.valueAsNumber:input.value;
    if(Array.isArray(value)){const copy=[...nodeLayout(node)[key]];copy[index]=next;next=copy;}
    update(key,next);syncLayout(node);
   };
   componentFields.append(label);
  }
 }
 if(component.kind==="UIPageLayout"){
  const [label,input]=control("previewPage","Preview page","number");
  const count=nodes.filter(item=>item.parent===node.id&&item.visible).length;
  Object.assign(input,{min:1,max:Math.max(1,count),step:1,value:Math.min(count||1,(pageIndex.get(node.id)??0)+1),disabled:!count});
  input.onchange=()=>{pageIndex.set(node.id,Math.max(0,Math.min(count-1,Math.floor(input.valueAsNumber||1)-1)));renderStage();};
  componentFields.append(label);
 }
}
componentKind.onchange=()=>{
 const node=selected();if(!node)return;
 node.layout=normalizeLayout({kind:componentKind.value});
 node.listLayout="None";node.listGap=0;
 sync();change();
};
section("Spacing and scale",[...paddingSides.map(side=>["padding"+side+"Scale","Padding "+side.toLowerCase()+" scale","number"]),["uiScale","UI scale","number"],["paddingLeft","Padding left","number"],["paddingRight","Padding right","number"],["paddingTop","Padding top","number"],["paddingBottom","Padding bottom","number"]]);
section("Flex item",[["flexEnabled","Enable flex item","checkbox"],["flexMode","Flex mode","select",flexModes],
 ["flexGrow","Grow ratio","number"],["flexShrink","Shrink ratio","number"],["flexAlignment","Item line alignment","select",lineAlignments]]);
section("Automatic sizing",[["automaticSize","Automatic size","select",automaticSizes]]);
const fields=[...form.querySelectorAll("[name]")].filter(field=>field!==parentChoice&&field!==componentKind);
const toolbar=document.createElement("div");toolbar.className="ui-editor-toolbar";workbench.prepend(toolbar);
const [gridLabel,grid]=control("grid","Show grid","checkbox");
const [snapLabel,snapping]=control("snap","Snap to grid","checkbox");
const [objectSnapLabel,objectSnap]=control("object-snap","Snap to objects","checkbox");
const [sizeLabel,gridSize]=control("size","Grid size (px)","number");
Object.assign(gridSize,{min:4,max:128,step:1});
const fullscreen=document.createElement("button");fullscreen.type="button";fullscreen.className="button button-outline ui-editor-fullscreen";
toolbar.append(gridLabel,snapLabel,objectSnapLabel,sizeLabel,fullscreen);
const preferenceKey="roprofile.ui-editor.settings.v1";
let prefs;
try{prefs=JSON.parse(localStorage.getItem(preferenceKey));}catch{}
objectSnap.checked=prefs?.objectSnap===true;
grid.checked=prefs?.grid!==false;snapping.checked=prefs?.snap===true;
gridSize.value=Number.isInteger(prefs?.size)&&prefs.size>=4&&prefs.size<=128?prefs.size:20;
const step=()=>Math.min(128,Math.max(4,Math.round(gridSize.valueAsNumber||20)));
for(const input of [grid,snapping,objectSnap,gridSize])input.addEventListener("change",()=>{
 gridSize.value=step();
 try{localStorage.setItem(preferenceKey,JSON.stringify({grid:grid.checked,snap:snapping.checked,objectSnap:objectSnap.checked,size:step()}));}catch{}
 renderStage();
});
function updateFullscreen(){
 const on=document.fullscreenElement===workbench||workbench.classList.contains("is-expanded");
 fullscreen.textContent=tr(on?"Exit fullscreen":"Fullscreen");
 fullscreen.setAttribute("aria-label",fullscreen.textContent);
 fullscreen.dataset.caption=fullscreen.textContent;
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
let previewMode=false;
const grips=[[1,1,"se"],[0,1,"s"],[-1,1,"sw"],[-1,0,"w"],[-1,-1,"nw"],[0,-1,"n"],[1,-1,"ne"],[1,0,"e"]];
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
   return nodes&&typeof project.name==="string"&&project.name.trim()&&project.name.length<=80?[{name:project.name,nodes,palette:normalizePalette(project.palette)??[],screen:restoreScreenGui(project.screen)??undefined}]:[];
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
const selection=new Set(),hiddenInEditor=new Set(),lockedInEditor=new Set();
let branchClipboard=[];
let selectionAnchor=null;
const selected=()=>nodes.find(node=>node.id===active);
const dimensions=()=>viewport.value==="custom"?[customWidth.valueAsNumber,customHeight.valueAsNumber].map((value,index)=>
 Number.isFinite(value)?Math.min(3840,Math.max(240,Math.round(value))):[800,450][index]):viewport.value.split("x").map(Number);
const currentScreen=()=>projects[current].screen??screenGuiDefaults;
const rootSize=()=>screenPreviewRegions(...dimensions(),currentScreen().ScreenInsets).layout.slice(2);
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
 previous=from.pop();nodes=JSON.parse(previous);selection.clear();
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
function convertGeometry(scope="both",unit="scale",wholeBranch=true){
 const node=selected();
 if(!node&&wholeBranch!=="project")return;
 const targets=wholeBranch==="project"?nodes:wholeBranch?branchNodes(nodes,node.id):[node];
 const editable=targets.filter(item=>!layoutManaged(item));
 const renderedParents=new Map([...stage.querySelectorAll("[data-node]")].map(layer=>[
  Number(layer.dataset.node),renderedGeometry.get(layer)?.parent
 ]));
 const converted=editable.map(item=>scaleNode(item,
  renderedParents.get(item.id)??parentSize(nodes,item.id,rootSize()),scope,unit));
 if(converted.some(item=>!item)){projectStatus.textContent=tr("This geometry is outside the supported conversion range.");return;}
 const byId=new Map(converted.map(item=>[item.id,item]));
 const proposed=nodes.map(item=>byId.has(item.id)?{...byId.get(item.id),parent:item.parent}:item);
 const original=nodes,viewportSize=dimensions().join("x"),snapshot=JSON.stringify(nodes),screenSnapshot=JSON.stringify(projects[current].screen);
 showDeviceComparison(proposed,()=>{
  if(nodes!==original||dimensions().join("x")!==viewportSize||JSON.stringify(nodes)!==snapshot||JSON.stringify(projects[current].screen)!==screenSnapshot){
   projectStatus.textContent=tr("The project or viewport changed. Preview the conversion again.");return;
  }
  nodes=proposed;sync();save();
 },targets.length-editable.length);

}
const scale=action("Convert to Scale","Grid",()=>convertGeometry());
const toolkit=document.createElement("div"),toolkitTitle=document.createElement("h2");
const toolkitDialog=document.createElement("dialog");toolkitDialog.className="rp-color-dialog ui-editor-toolkit-dialog";
toolkitDialog.setAttribute("aria-label",tr("Responsive UI Toolkit"));
toolkit.className="ui-editor-scale-toolkit";toolkitTitle.textContent=tr("UI Scale Toolkit");addIcon(toolkitTitle,"Grid");
const [scopeLabel,scopeChoice]=control("scale-scope","Conversion scope","select");
for(const [value,label] of [["object","Selected object"],["branch","Selected branch"],["project","Entire project"]])scopeChoice.add(new Option(tr(label),value));
const conversionScope=()=>scopeChoice.value==="project"?"project":scopeChoice.value==="branch";
toolkitDialog.append(toolkitTitle,toolkit);toolkit.append(scopeLabel);
const anchors=document.createElement("fieldset"),anchorTitle=document.createElement("legend");
anchorTitle.textContent=tr("Anchor presets");
const [keepAnchorLabel,keepAnchor]=control("keep-anchor","Keep visual position","checkbox");
keepAnchor.checked=true;
const anchorGrid=document.createElement("div");anchorGrid.className="ui-editor-anchor-grid";
for(const [row,y] of [[0,0],[1,.5],[2,1]])for(const [column,x] of [[0,0],[1,.5],[2,1]]){
 const label=["Top","Middle","Bottom"][row]+" · "+["Left","Center","Right"][column];
 const button=action(label,"Grid",()=>{
  const node=selected();if(!node||layoutManaged(node))return;
  const layer=stage.querySelector(`[data-node="${node.id}"]`);
  const [width,height]=renderedGeometry.get(layer)?.size??logicalNodeSize(node,...parentSize(nodes,node.id,rootSize()));
  if(keepAnchor.checked){
   const dx=(x-node.anchorX)*width,dy=(y-node.anchorY)*height;
   const [rx,ry]=node.uiScale===1?[dx,dy]:rotateVector([dx*node.uiScale,dy*node.uiScale],node.rotation);
   node.x=clamp("x",node.x+rx);node.y=clamp("y",node.y+ry);
  }
  node.anchorX=x;node.anchorY=y;sync();save();
 });
 button.dataset.anchor=x+","+y;button.setAttribute("aria-label",tr(label));button.title=tr(label);
 button.textContent="•";anchorGrid.append(button);
}
anchors.append(anchorTitle,anchorGrid,keepAnchorLabel);
toolkit.append(anchors,action("Center in parent","Grid",()=>{
 const node=selected();if(!node||layoutManaged(node))return;
 Object.assign(node,{x:0,y:0,xScale:.5,yScale:.5,anchorX:.5,anchorY:.5});sync();save();
}));

for(const [scope,title] of [["position","Position"],["size","Size"]]){
 const row=document.createElement("fieldset"),caption=document.createElement("legend");
 caption.textContent=tr(title);
 row.append(caption,...[["scale","To Scale"],["offset","To Offset"]].map(([unit,label])=>action(label,"Grid",()=>convertGeometry(scope,unit,conversionScope()))));
 toolkit.append(row);
}
function responsiveEdit(values){
 const node=selected();if(!node||layoutManaged(node))return;
 Object.assign(node,values);sync();save();
}
const responsiveActions=[
 ["Center horizontally",{x:0,xScale:.5,anchorX:.5}],
 ["Center vertically",{y:0,yScale:.5,anchorY:.5}],
 ["Fit width",{width:0,widthScale:1,x:0,xScale:0,anchorX:0}],
 ["Fit height",{height:0,heightScale:1,y:0,yScale:0,anchorY:0}],
 ["Fit parent",{width:0,widthScale:1,height:0,heightScale:1,x:0,y:0,xScale:0,yScale:0,anchorX:0,anchorY:0}]
];
for(const [label,values] of responsiveActions)toolkit.append(action(label,"Grid",()=>responsiveEdit(values)));
toolkit.append(action("Scale text in selection","Message",()=>{
 const node=selected();if(!node)return;
 const scope=conversionScope(),ids=new Set((scope==="project"?nodes:scope?branchNodes(nodes,node.id):[node]).map(item=>item.id));
 nodes=nodes.map(item=>ids.has(item.id)&&isText(item.kind)?{...item,textScaled:true}:item);
 sync();save();
}));
const newTextConstraint=action("Add text size constraint","Message",()=>{
 const node=selected();if(!isText(node?.kind))return;
 node.textConstraint=true;node.textScaled=true;textConstraintSection.open=true;syncFields();change();
});
toolkit.append(action("Add aspect ratio constraint","Grid",()=>{
 const node=selected();if(!node)return;
 const layer=stage.querySelector(`[data-node="${node.id}"]`);
 const [width,height]=renderedGeometry.get(layer)?.size??logicalNodeSize(node,...parentSize(nodes,node.id,rootSize()));
 node.ratio=clamp("ratio",width/height);node.aspectConstraint=true;
 constraintsSection.open=true;syncFields();change();
}),action("Add size constraint","Grid",()=>{
 const node=selected();if(!node)return;
 node.sizeConstraint=true;constraintsSection.open=true;syncFields();change();
}),newTextConstraint);
const diagnostics=document.createElement("div");diagnostics.className="ui-editor-diagnostics";diagnostics.setAttribute("aria-live","polite");
toolkit.append(action("Responsive UI check","Monitor",runDiagnostics),diagnostics);
function runDiagnostics(){
 diagnostics.replaceChildren();
 for(const [label,screenWidth,screenHeight] of [["Desktop",1920,1080],["Tablet",820,1180],["Phone",390,844],["Phone landscape",874,401]]){
  const surface=document.createElement("div");
  surface.className="ui-editor-device-surface";
  Object.assign(surface.style,{position:"fixed",left:"-20000px",top:"0",width:screenWidth+"px",
   height:screenHeight+"px",maxWidth:"none",visibility:"hidden",pointerEvents:"none"});
  workbench.append(surface);
  let issues;
  try{
   renderLayers(surface,screenWidth,screenHeight,nodes,true);
   issues=responsiveIssues(surface,screenWidth,screenHeight,nodes);
  }finally{surface.remove();}
  const result=document.createElement("details"),heading=document.createElement("summary");
  heading.textContent=tr(label)+" · "+issues.length;result.append(heading);
  if(!issues.length){
   const message=document.createElement("p");message.textContent=tr("No issues in the basic checks.");result.append(message);
  }
  for(const [node,label] of issues)result.append(action(node.name+" · "+tr(label),"Monitor",()=>{select(node.id);focusLayer();}));
  diagnostics.append(result);
 }
 const explanation=document.createElement("p");explanation.className="st-help";
 explanation.textContent=tr("Safe-area boundaries are estimates. Verify them in Roblox Studio.");
 diagnostics.prepend(explanation);
}

toolbar.append(undo,redo);toolkit.append(scale);
toolkit.prepend(action("Compare device previews","Monitor",()=>showDeviceComparison(nodes)),action("Close","Close",()=>toolkitDialog.close()));
workbench.append(toolkitDialog);
function download(content,suffix,type){
 const link=document.createElement("a"),url=URL.createObjectURL(new Blob([content],{type}));
 link.href=url;link.download="roprofile-"+suffix;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const saveProject=action("Save project file","Download",()=>download(encodeProject("project",projects[current].name,nodes,projects[current].palette,projects[current].screen),"project.rpui","application/json"));
const saveBranch=action("Save selected branch","Download",()=>{
 const node=selected();if(node)download(encodeProject("branch",node.name,branchNodes(nodes,node.id)),"branch.rpui","application/json");
});
const openFile=document.createElement("input");
openFile.type="file";openFile.accept=".rpui,.luau,.rbxmx,application/json";openFile.hidden=true;
const importButton=action("Open project or branch","Package",()=>openFile.click());
projectActions.append(newButton,deleteButton,saveProject,saveBranch,importButton);
projectTools.append(projectLabel,projectNameLabel,projectActions,projectStatus,openFile);toolbar.before(projectTools);
function renderProjects(){
 projectChoice.replaceChildren(...projects.map((project,i)=>new Option(project.name,String(i))));
 projectChoice.value=String(current);projectName.value=projects[current].name;
 deleteButton.disabled=projects.length===1;newButton.disabled=projects.length>=projectLimit;
}
function openProject(index){
 current=index;nodes=projects[index].nodes;selection.clear();selectionAnchor=null;hiddenInEditor.clear();lockedInEditor.clear();active=nodes[0]?.id??null;
 previous=JSON.stringify(nodes);history.length=future.length=0;collapsed.clear();search.value="";
 renderProjects();sync();updateHistoryButtons();
}
function addProject(title,content,palette=[],screen){
 if(projects.length>=projectLimit){projectStatus.textContent=tr("The local project limit is 8.");return;}
 projects.push({name:title,nodes:content,palette,screen});openProject(projects.length-1);persist();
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
 try{
  const name=file.name.toLowerCase();
  if(file.size<=fileLimit){
   if(name.endsWith(".rpui"))data=decodeProject(await file.text());
   else if(name.endsWith(".luau"))data=decodeLuauProject(await file.text());
   else if(name.endsWith(".rbxmx")){
    const model=importRbxmx(await file.text());
    if(model){
     addProject(file.name.slice(0,-6).slice(0,80)||tr("Untitled project"),model.nodes,[],model.screen);
     projectStatus.textContent=model.omitted.length?tr("Skipped unsupported Roblox classes:")+" "+model.omitted.join(", "):tr("Roblox model imported.");
     return;
    }
   }
  }
 }catch{}
 if(!data){projectStatus.textContent=tr("Invalid or unsupported RoProfile file.");return;}
 if(data.kind==="project"){addProject(data.name,data.nodes,data.palette,data.screen);return;}
 const parent=nest.checked&&canContain(selected()?.kind)?active:null;
 const result=insertBranch(nodes,data.nodes,parent);
 if(!result){projectStatus.textContent=tr("The layout can contain up to 40 elements.");return;}
 nodes=result.nodes;search.value="";select(result.id);save();
};
const xmlModel=action("Download Roblox model","Download",()=>download(exportRbxmx(nodes,projects[current].screen),"ui.rbxmx","application/xml"));
const branchLua=action("Download branch Luau","Code",()=>{
 const node=selected();if(node)download(exportLayout(branchNodes(nodes,node.id)),"branch.luau","text/plain");
});
const lua=action("Download Luau","Download",()=>download(encodeLuauProject(projects[current].name,nodes,projects[current].palette,projects[current].screen),"ui.luau","text/plain"));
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
const modifiers=[
 ...Object.keys(layoutSchemas).map(kind=>[kind,"layoutKind",node=>nodeLayout(node)?.kind===kind]),
 ["UIScale","uiScale",node=>node.uiScale!==1],
 ["UIFlexItem","flexEnabled",node=>node.flexEnabled],
 ["UIPadding","paddingLeft",node=>paddingSides.some(side=>node["padding"+side]||node["padding"+side+"Scale"])],
 ["UICorner","radius",node=>node.radius>0&&node.kind!=="ScrollingFrame"],
 ["UIStroke","stroke",node=>node.stroke>0],
 ["UIGradient","gradient",node=>objectGradient(node)||strokeGradient(node)],
 ["UIAspectRatioConstraint","aspectConstraint",node=>node.aspectConstraint],
 ["UISizeConstraint","sizeConstraint",node=>node.sizeConstraint],
 ["UITextSizeConstraint","textConstraint",node=>node.textConstraint]
];
function modifierRow(node,[label,key],depth){
 const item=document.createElement("button");item.type="button";item.className="button button-outline ui-editor-modifier";
 item.textContent=label;addIcon(item,"Grid");item.style.marginInlineStart=Math.min(depth,6)*8+"px";
 item.onclick=()=>{
  select(node.id);
  const field=form.elements[key];
  field.closest("details")?.setAttribute("open","");
  field.scrollIntoView({block:"nearest"});field.focus({preventScroll:true});
 };
 return item;
}
function renderTree(){
 const query=search.value.trim().toLocaleLowerCase(),matches=new Set(),visible=new Set();
 if(query)for(const node of [...nodes].reverse()){
  if([node.name,node.kind,...modifiers.filter(([, ,shown])=>shown(node)).map(([title])=>title)].some(text=>text.toLocaleLowerCase().includes(query))){matches.add(node.id);visible.add(node.id);}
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
 const root=document.createElement("button");root.type="button";root.className="ui-editor-tree-root button button-outline";root.onclick=openScreenSettings;
 root.textContent="ScreenGui";addIcon(root,"Monitor");tree.append(root);
 tree.tabIndex=0;
 tree.setAttribute("aria-label",tr("UI Explorer"));
 function append(parent,depth){
  for(const node of children.get(parent)??[]){
   const row=document.createElement("div"),button=document.createElement("button");
   row.className="ui-editor-tree-row";
   row.style.paddingInlineStart=Math.min(depth,6)*8+"px";
   button.type="button";button.className="button button-outline";button.dataset.node=String(node.id);
   button.setAttribute("aria-pressed",String(node.id===active||selection.has(node.id)));
   const title=document.createElement("span"),kind=document.createElement("small");
   title.textContent=node.name;kind.textContent=node.kind;kind.setAttribute("aria-hidden","true");
   const caption=document.createElement("span");
   caption.className="ui-editor-layer-caption";caption.append(title,kind);
   button.append(icon(objectIcons[node.kind]),caption);button.draggable=!query;
   if(!node.visible||hiddenInEditor.has(node.id)){
    button.append(icon("Eye"));row.classList.add("is-hidden-layer");
   }
   if(lockedInEditor.has(node.id))button.append(icon("Lock"));
   const components=modifiers.filter(([, ,shown])=>shown(node));
   if(!query&&(children.has(node.id)||components.length)){
    const toggle=document.createElement("button");
    toggle.type="button";toggle.className="button button-outline";toggle.dataset.toggle=String(node.id);
    toggle.setAttribute("aria-expanded",String(!collapsed.has(node.id)));
    toggle.setAttribute("aria-label",tr("Toggle children")+" · "+node.name);
    toggle.append(icon(collapsed.has(node.id)?"ChevronRight":"ChevronDown"));row.append(toggle);
   }
   row.append(button);tree.append(row);
   if(query||!collapsed.has(node.id)){
    append(node.id,depth+1);
    for(const component of components)if(!query||component[0].toLowerCase().includes(query))tree.append(modifierRow(node,component,depth+1));
   }
  }
 }
 append(null,1);
 empty.hidden=nodes.length>0;
 scale.disabled=saveBranch.disabled=toolkit.hidden=!selected();
 for(const button of anchorGrid.children)button.setAttribute("aria-pressed",String(button.dataset.anchor===selected()?.anchorX+","+selected()?.anchorY));
}
const loadedFonts=new Map();
function fontPreview(node){
 const record=fontFamilies[node.fontFamily];
 if(!record?.files.length)return node.font==="Code"?"monospace":node.font==="Arial"?"Arial,sans-serif":"system-ui";
 const italic=node.fontStyle==="Italic",weight=(fontWeights.indexOf(node.fontWeight)+1)*100;
 const variant=node.fontWeight;
 const candidates=record.files.filter(path=>/italic/i.test(path)===italic);
 const file=candidates.find(path=>path.includes("[wght]"))??candidates.find(path=>path.includes("-"+variant))??candidates[0]??record.files[0];
 if(!loadedFonts.has(file)){
  const key="RoProfilePreview"+loadedFonts.size;
  const face=new FontFace(key,`url("/assets/fonts/${encodeURI(file)}")`,{weight:file.includes("[wght]")?"100 900":String(weight)});
  loadedFonts.set(file,key);
  face.load().then(loaded=>{document.fonts.add(loaded);if(!drag)renderStage();}).catch(()=>{});
 }
 return loadedFonts.get(file)+", system-ui";
}
function gradientPaint(node,base,transparency,rotation,{offset=0,span=1}={}){
 const colorAt=hex=>base==="#ffffff"?hex:"#"+[1,3,5].map(i=>Math.round(parseInt(base.slice(i,i+2),16)*parseInt(hex.slice(i,i+2),16)/255).toString(16).padStart(2,"0")).join("");
 const stops=gradientStops(node).map(([time,color,alpha])=>
  `color-mix(in srgb, ${colorAt(color)} ${(1-transparency)*(1-alpha)*100}%, transparent) ${50+(time-.5)*span*100+offset}%`);
 return `linear-gradient(${rotation+90}deg in srgb, ${stops.join(", ")})`;
}
function strokeGradient(node){return node.strokeEnabled&&node.gradient&&node.gradientTarget==="stroke"&&node.stroke>0;}
function objectGradient(node){return node.gradient&&node.gradientTarget==="object"&&hasObjectGradient(node.kind);}
const renderedGeometry=new WeakMap();
function placeGizmo(){
 const node=selected(),layer=stage.querySelector(`[data-node="${active}"]`);
 let gizmo=stage.querySelector(".ui-editor-gizmo");
 if(previewMode||!node||layoutManaged(node)||!layer?.getClientRects().length||isLocked(node.id)){gizmo?.remove();return;}
 const box=layer.getBoundingClientRect(),canvas=stage.getBoundingClientRect();
 if(!gizmo){
  gizmo=document.createElement("div");gizmo.className="ui-editor-gizmo";gizmo.setAttribute("aria-hidden","true");
  for(const [x,y,direction] of grips){
   const handle=document.createElement("span");handle.className="ui-editor-resize";
   handle.dataset.direction=direction;handle.dataset.axes=x+","+y;gizmo.append(handle);
  }
  const rotate=document.createElement("span");rotate.className="ui-editor-rotate";gizmo.append(rotate);
  stage.append(gizmo);
 }
 gizmo.dataset.controlFor=node.id;
 const scale=canvas.width/dimensions()[0];
 const geometry=renderedGeometry.get(layer);
 const [width,height]=geometry.size.map(value=>value*geometry.ancestorScale*node.uiScale);
 Object.assign(gizmo.style,{left:box.left+box.width/2-canvas.left+"px",top:box.top+box.height/2-canvas.top+"px",
  width:width*scale+"px",height:height*scale+"px",transform:`translate(-50%,-50%) rotate(${parentRotation(node)+node.rotation}deg)`});
}
function renderStage(){
 const [w,h]=dimensions();
 stage.style.aspectRatio=w+" / "+h;
 updateZoom();
 stage.classList.toggle("has-grid",grid.checked&&!previewMode);
 stage.style.backgroundSize=step()/w*100+"% "+step()/h*100+"%";
 renderLayers(stage,w,h,nodes,previewMode,true);
 placeGizmo();
 if(showRulers&&!previewMode)stage.append(rulerOverlay);
}
const textMetrics=document.createElement("canvas").getContext("2d");
function textLineHeight(size){
 const metrics=textMetrics.measureText("Mg");
 return metrics.fontBoundingBoxAscent+metrics.fontBoundingBoxDescent||size;
}
function fittedTextSize(node,text,width,height,family,weight,style){
 if(!node.textScaled||!textMetrics||!text)return node.textSize;
 const min=node.textConstraint?node.minText:1,max=node.textConstraint?node.maxText:100;
 function fits(size){
  textMetrics.font=`${style} ${weight} ${size}px ${family}`;
  let lines=0;
  const measure=text=>textMetrics.measureText(text).width;
  for(const paragraph of text.split("\n")){
   lines++;
   if(!node.wrapped){if(measure(paragraph)>width)return false;continue;}
   let line="";
   for(const word of paragraph.split(/\s+/)){
    if(measure(word)>width)return false;
    const next=line?line+" "+word:word;
    if(line&&measure(next)>width){lines++;line=word;}else line=next;
   }
  }
  return lines*textLineHeight(size)<=height;
 }
 let low=min,high=max;
 while(low<high){
  const mid=Math.ceil((low+high)/2);
  if(fits(mid))low=mid;else high=mid-1;
 }
 return low;
}
function measureAutomaticSize(node,pw,ph,children,measure){
 if(node.automaticSize==="None")return logicalNodeSize(node,pw,ph);
 const [width,height]=logicalNodeSize(node,pw,ph);
 const content=[0,0],text=node.text||(node.kind==="TextBox"?node.placeholder:"");
 if(isText(node.kind)&&!node.textScaled&&text&&textMetrics){
  const family=fontPreview(node),weight=node.fontFamily?(fontWeights.indexOf(node.fontWeight)+1)*100:node.font.endsWith("Bold")?700:400;
  textMetrics.font=`${node.fontStyle==="Italic"?"italic":"normal"} ${weight} ${node.textSize}px ${family}`;
  let lines=0;
  for(const line of text.split("\n")){
   if(!node.wrapped){content[0]=Math.max(content[0],textMetrics.measureText(line).width);lines++;continue;}
   let row="";
   for(const word of line.split(/\s+/)){
    const next=row?row+" "+word:word;
    if(row&&textMetrics.measureText(next).width>width){lines++;row=word;}else row=next;
   }
   lines++;
  }
  if(node.wrapped)content[1]=lines*textLineHeight(node.textSize);
 }
 const inner=paddedSize(node,width,height);
 const nested=children.get(node.id)??[],component=nodeLayout(node);

 const arranged=layoutBoxes(component,nested,...inner,measure,0,id=>children.get(id)??[]);
 for(const child of nested){
  if(!child.visible)continue;
  const box=arranged.get(child.id),[w,h]=box?.dimensions??measure(child,...inner);
  const [x,y]=box?.position??[child.x+child.xScale*inner[0]-child.anchorX*w,child.y+child.yScale*inner[1]-child.anchorY*h];
  if(!box?.hidden){
   const scale=child.uiScale;
   content[0]=Math.max(content[0],x+w*(child.anchorX+(1-child.anchorX)*scale));
   content[1]=Math.max(content[1],y+h*(child.anchorY+(1-child.anchorY)*scale));
  }
 }
 const padding=paddingInsets(node,width,height);
 return logicalNodeSize(node,pw,ph,[content[0]+padding[0]+padding[1],content[1]+padding[2]+padding[3]]);
}
const loadImageThumbnail=thumbnailLoader();
let nextImageFilter=0;
function tintImage(picture,color){
 if(!/^#[0-9a-f]{6}$/i.test(color)||color.toLowerCase()==="#ffffff")return null;
 const svgNS="http://www.w3.org/2000/svg";
 const svg=document.createElementNS(svgNS,"svg");
 svg.setAttribute("width","0");svg.setAttribute("height","0");svg.setAttribute("aria-hidden","true");
 svg.style.position="absolute";
 const filter=document.createElementNS(svgNS,"filter");
 filter.id="ui-editor-tint-"+(++nextImageFilter);
 filter.setAttribute("color-interpolation-filters","sRGB");
 const transfer=document.createElementNS(svgNS,"feComponentTransfer");
 for(const [index,channel] of ["R","G","B"].entries()){
  const multiply=document.createElementNS(svgNS,"feFunc"+channel);
  multiply.setAttribute("type","linear");
  multiply.setAttribute("slope",String(parseInt(color.slice(1+index*2,3+index*2),16)/255));
  transfer.append(multiply);
 }
 filter.append(transfer);svg.append(filter);
 picture.style.filter="url(#"+filter.id+")";
 return svg;
}
function showImageThumbnail(container,node,compact=false){
 if(!node.image)return;
 const card=container.classList.contains("ui-editor-toolbox-thumb");
 const fallback=label=>{
  if(card){
   container.title=tr(label);
   container.replaceChildren(icon("Image"));
  }else container.textContent=tr(label);
 };
 fallback("Loading thumbnail…");
 loadImageThumbnail(node.image).then(url=>{
  if(!container.isConnected)return;
  if(!url){fallback("Thumbnail unavailable");return;}
  const picture=document.createElement("img");
  picture.alt="";picture.loading=card?"eager":"lazy";picture.referrerPolicy="no-referrer";
  Object.assign(picture.style,{width:"100%",height:"100%",minHeight:0,
   imageRendering:node.resampleMode==="Pixelated"?"pixelated":"auto",objectFit:({Fit:"contain",Crop:"cover"})[node.scaleType]??"fill"});
  picture.addEventListener("error",()=>fallback("Thumbnail unavailable"),{once:true});
  if(card)Object.assign(picture.style,{position:"absolute",inset:0});
  const tint=tintImage(picture,node.imageColor);
  picture.src=url;container.replaceChildren(picture);
  if(tint)container.append(tint);
  if(card)container.removeAttribute("title");
  picture.title=tr("Approximate thumbnail");
  if(!compact){
   const badge=document.createElement("small");
   badge.textContent=picture.title;
   badge.className="ui-editor-image-badge";
   container.append(badge);
  }
 });
}
function renderLayers(surface,w,h,items,preview,editing=false){
 const scrollPositions=new Map([...surface.querySelectorAll("[data-scroll]")].map(el=>[el.dataset.scroll,el.scrollTop]));
 const insets=new Map(),scales=new Map();
 const layers=new Map(),sizes=new Map(),positions=new Map(),children=new Map();
 for(const item of items){
  if(!children.has(item.parent))children.set(item.parent,[]);
  children.get(item.parent).push(item);
 }
 const measurements=new Map();
 function measure(node,width,height){
  const key=node.id+":"+width+":"+height;
  if(!measurements.has(key))measurements.set(key,measureAutomaticSize(node,width,height,children,measure));
  return measurements.get(key);
 }
 const screen=currentScreen();
 const {layout:[safeX,safeY,safeWidth,safeHeight],device}=screenPreviewRegions(w,h,screen.ScreenInsets);
 surface.replaceChildren();
 const root=document.createElement("div");
 Object.assign(root.style,{position:"absolute",inset:"0"});
 if(preview&&screen.ScreenInsets!=="None"&&screen.ClipToDeviceSafeArea){
  const [left,top,width,height]=device;
  root.style.clipPath=`inset(${top/h*100}% ${(w-left-width)/w*100}% ${(h-top-height)/h*100}% ${left/w*100}%)`;
 }
 surface.append(root);
 items.forEach(item=>{
  const node=editing&&item.id===colorDraft?.id?{...item,...colorDraft.values}:item;
  const element=document.createElement("div");
  const [pw,ph]=sizes.get(node.parent)??[w,h];
  const assigned=positions.get(node.id),padding=insets.get(node.parent)??[safeX,w-safeX-safeWidth,safeY,h-safeY-safeHeight];
  const innerWidth=Math.max(1,pw-padding[0]-padding[1]),innerHeight=Math.max(1,ph-padding[2]-padding[3]);
  const [nw,nh]=assigned?.dimensions??measure(node,innerWidth,innerHeight);
  const [rawX,rawY]=assigned?.position??[node.x+node.xScale*innerWidth-node.anchorX*nw,node.y+node.yScale*innerHeight-node.anchorY*nh];
  const x=rawX+padding[0],y=rawY+padding[2];
  const ancestorScale=scales.get(node.parent)??1;
  scales.set(node.id,ancestorScale*node.uiScale);
  renderedGeometry.set(element,{size:[nw,nh],parent:[innerWidth,innerHeight],outer:[pw,ph],padding,ancestorScale});
  const scrolling=node.kind==="ScrollingFrame",canvasHeight=scrolling?Math.max(nh,node.canvasHeight):nh;
  sizes.set(node.id,[nw,canvasHeight]);
  insets.set(node.id,paddingInsets(node,nw,canvasHeight));
  for(const [id,point] of layoutBoxes(nodeLayout(node),children.get(node.id)??[],...paddedSize(node,nw,canvasHeight),measure,pageIndex.get(node.id),id=>children.get(id)??[]))positions.set(id,point);
  element.className="ui-editor-layer";element.dataset.node=String(node.id);
  element.classList.toggle("is-selected",editing&&!preview&&(node.id===active||selection.has(node.id)));
  element.hidden=Boolean(assigned?.hidden)||!node.visible||hiddenInEditor.has(node.id)||preview&&projects[current].screen?.Enabled===false;
  if(node.kind==="CanvasGroup")element.style.opacity=1-node.groupTransparency;
  const radians=node.gradientRotation*Math.PI/180;
  const direction=[Math.cos(radians),Math.sin(radians)];
  const gradientLength=Math.abs(nw*direction[0])+Math.abs(nh*direction[1]);
   const visibleLine=Math.min(nw/Math.abs(direction[0]),nh/Math.abs(direction[1]));
  const gradientGeometry={
   span:visibleLine/gradientLength,
   offset:(node.gradientOffsetX*nw*direction[0]+node.gradientOffsetY*nh*direction[1])/gradientLength*100
  };
  const radius=Math.min(node.radius,nw/2,nh/2);
  Object.assign(element.style,{left:x/pw*100+"%",top:y/ph*100+"%",width:nw/pw*100+"%",height:nh/ph*100+"%",
   background:objectGradient(node)?gradientPaint(node,node.color,node.transparency,node.gradientRotation,gradientGeometry):
    `color-mix(in srgb, ${node.color} ${(1-node.transparency)*100}%, transparent)`,
   borderRadius:radius/w*100+"cqw",zIndex:node.zIndex,
   transform:`rotate(${node.rotation}deg) scale(${node.uiScale})`,transformOrigin:node.uiScale===1?"":`${node.anchorX*100}% ${node.anchorY*100}%`,overflow:"visible",
   boxShadow:[
    node.borderSize?`inset 0 0 0 ${node.borderSize/w*100}cqw ${node.borderColor}`:null,
    node.strokeEnabled&&node.stroke&&!strokeGradient(node)?`0 0 0 ${node.stroke/w*100}cqw color-mix(in srgb, ${node.strokeColor} ${(1-node.strokeTransparency)*100}%, transparent)`:null
   ].filter(Boolean).join(", ")||"none"});
  if(isText(node.kind)||isImage(node.kind)||["ViewportFrame","VideoFrame"].includes(node.kind)){
   const content=document.createElement("span"),align={Left:"start",Center:"center",Right:"end",Top:"start",Bottom:"end"};
   content.className="ui-editor-layer-content";
   const family=fontPreview(node),weight=node.fontFamily?(fontWeights.indexOf(node.fontWeight)+1)*100:node.font.endsWith("Bold")?"700":"400";
   const style=node.fontFamily&&node.fontStyle==="Italic"?"italic":"normal";
   const displayText=node.text||(node.kind==="TextBox"?node.placeholder:"");
   const textSize=isText(node.kind)?fittedTextSize(node,displayText,nw,nh,family,weight,style):node.textSize;
   if(isText(node.kind)&&textMetrics){
    textMetrics.font=`${style} ${weight} ${textSize}px ${family}`;
    content.style.lineHeight=String(textLineHeight(textSize)/textSize);
   }
   Object.assign(content.style,{fontSize:textSize/w*100+"cqw",color:node.textColor,
    opacity:1-(isImage(node.kind)?node.imageTransparency:node.textTransparency),
    justifyItems:align[node.horizontal],alignItems:align[node.vertical],textAlign:node.horizontal.toLowerCase(),
    whiteSpace:node.wrapped?"pre-wrap":"pre",fontWeight:weight,
    fontStyle:style,
    fontFamily:family});
   if(objectGradient(node)&&isText(node.kind))Object.assign(content.style,{
    backgroundImage:gradientPaint(node,node.textColor,0,node.gradientRotation,gradientGeometry),
    backgroundClip:"text",color:"transparent"
   });
   content.textContent=isImage(node.kind)?(node.image?"#"+node.image:(preview?"":tr("Image placeholder"))):node.text||(node.kind==="TextBox"?node.placeholder:"");
   if(["ViewportFrame","VideoFrame"].includes(node.kind))content.textContent=tr("Preview unavailable")+" · "+node.kind;
   if(node.kind==="TextBox"&&!node.text)content.style.color=node.placeholderColor;
   if(isImage(node.kind))showImageThumbnail(content,node,preview);
   element.append(content);
  }
  if(strokeGradient(node)){
   const ring=document.createElement("span");ring.className="ui-editor-gradient-ring";
   const width=node.stroke/w*100+"cqw";
   const originalFraction=gradientLength/(gradientLength+2*node.stroke*(Math.abs(direction[0])+Math.abs(direction[1])));
   const ringGeometry={span:gradientGeometry.span*originalFraction,offset:gradientGeometry.offset*originalFraction};
   Object.assign(ring.style,{inset:`calc(-1 * ${width})`,padding:width,
    borderRadius:radius?(radius+node.stroke)/w*100+"cqw":"0",
    backgroundImage:gradientPaint(node,node.strokeColor,node.strokeTransparency,node.gradientRotation,ringGeometry)});

   element.append(ring);
  }
  (layers.get(node.parent)??root).append(element);
  if(scrolling){
   const scroll=document.createElement("div"),canvas=document.createElement("div");
   scroll.className="ui-editor-scroll";scroll.dataset.scroll=String(node.id);
   canvas.style.height=canvasHeight/nh*100+"%";canvas.style.position="relative";
   scroll.append(canvas);element.prepend(scroll);layers.set(node.id,canvas);
  }else if(node.clip&&!node.rotation){
   // Clip descendants independently so this GuiObject's own stroke stays visible.
   const clip=document.createElement("div");clip.className="ui-editor-child-clip";
   element.append(clip);layers.set(node.id,clip);
  }else layers.set(node.id,element);
 });
 for(const scroll of surface.querySelectorAll("[data-scroll]"))scroll.scrollTop=scrollPositions.get(scroll.dataset.scroll)??0;
}
function responsiveIssues(surface,width,height,items){
 const byId=new Map(items.map(node=>[node.id,node]));
 const viewport=surface.getBoundingClientRect();
 const [x,y,w,h]=screenPreviewRegions(width,height,currentScreen().ScreenInsets).layout;
 const safe={left:viewport.left+x/width*viewport.width,top:viewport.top+y/height*viewport.height,
  right:viewport.left+(x+w)/width*viewport.width,bottom:viewport.top+(y+h)/height*viewport.height};
 const issues=[];
 for(const layer of surface.querySelectorAll("[data-node]")){
  if(layer.closest("[hidden]"))continue;
  const node=byId.get(Number(layer.dataset.node));
  const geometry=renderedGeometry.get(layer);
  const scale=geometry.ancestorScale*node.uiScale;
  const [w,h]=geometry.size.map(value=>value*scale);
  const bounds=layer.getBoundingClientRect();
  if(!layer.closest("[data-scroll]")&&(bounds.left<viewport.left-.5||bounds.top<viewport.top-.5||
   bounds.right>viewport.right+.5||bounds.bottom>viewport.bottom+.5))issues.push([node,"Outside the viewport"]);
  else if(!layer.closest("[data-scroll]")&&(bounds.left<safe.left-.5||bounds.top<safe.top-.5||
   bounds.right>safe.right+.5||bounds.bottom>safe.bottom+.5))issues.push([node,"Outside the estimated safe area"]);
  if(["TextButton","ImageButton","TextBox"].includes(node.kind)&&Math.min(w,h)<44)
   issues.push([node,"Touch target below 44 px"]);
  const text=layer.querySelector(":scope > .ui-editor-layer-content");
  if(isText(node.kind)&&text?.textContent){
   const size=parseFloat(text.style.fontSize)*width/100*scale;
   if(size<12)issues.push([node,"Text below 12 px"]);
   if(text.scrollHeight>text.clientHeight+1||text.scrollWidth>text.clientWidth+1)
    issues.push([node,"Text may be clipped"]);
  }
 }
 return issues;
}
const deviceDialog=document.createElement("dialog");
deviceDialog.className="rp-color-dialog ui-editor-device-dialog";
const deviceTitle=document.createElement("h2"),deviceInfo=document.createElement("p"),devicePreviews=document.createElement("div");
devicePreviews.className="ui-editor-device-previews";
const deviceActions=document.createElement("div");deviceActions.className="rp-color-actions";
const comparisonControls=document.createElement("div");comparisonControls.className="ui-editor-comparison-controls";
const comparisonPresets=[["Phone",390,844],["Tablet",820,1180],["Laptop",1366,768],["Desktop",1920,1080],["Phone landscape",844,390],["iPhone 17 Pro · landscape",874,401],["Console",1920,1080]];
const comparisonSelects=["First comparison device","Second comparison device"].map((label,i)=>{
 const [wrapper,field]=control("device-"+i,label,"select");
 for(const [name,width,height] of comparisonPresets)field.add(new Option(tr(name)+" · "+width+" × "+height,name));
 field.selectedIndex=i;comparisonControls.append(wrapper);return field;
});
deviceDialog.append(deviceTitle,deviceInfo,comparisonControls,devicePreviews,deviceActions);workbench.append(deviceDialog);
deviceDialog.addEventListener("close",()=>{if(!deviceDialog.open){devicePreviews.replaceChildren();deviceActions.replaceChildren();}});
function showDeviceComparison(proposed,apply,skipped=0){
 if(deviceDialog.open)deviceDialog.close();
 deviceTitle.textContent=tr(apply?"Review geometry conversion":"Compare device previews");
 deviceDialog.setAttribute("aria-label",deviceTitle.textContent);
 deviceInfo.textContent=apply?tr("Compare the current project with the proposed conversion.")+" "+tr("Layout-managed objects skipped:")+" "+skipped:
  tr("The same project is rendered at each logical resolution.");
 const [w,h]=dimensions();
 comparisonControls.hidden=Boolean(apply);
 function renderComparison(){
 const devices=apply?[[tr("Before"),w,h,nodes],[tr("After"),w,h,proposed]]:
  [[tr("Current"),w,h,nodes],...comparisonSelects.map(field=>{
   const [name,width,height]=comparisonPresets.find(([name])=>name===field.value);
   return [tr(name),width,height,nodes];
  })];
 devicePreviews.replaceChildren(...devices.map(([name,width,height,items])=>{
  const frame=document.createElement("figure"),caption=document.createElement("figcaption"),surface=document.createElement("div");
  caption.textContent=name+" · "+width+" × "+height;
  surface.className="ui-editor-device-surface";surface.style.aspectRatio=width+" / "+height;
  surface.style.maxWidth=`min(100%, ${42*width/height}dvh)`;
  renderLayers(surface,width,height,items,true);
  frame.append(caption,surface);
  const overflow=Array.from(surface.firstElementChild.children).filter(layer=>!layer.hidden&&layer.dataset.node&&(
   parseFloat(layer.style.left)<-.001||parseFloat(layer.style.top)<-.001||
   parseFloat(layer.style.left)+parseFloat(layer.style.width)>100.001||
   parseFloat(layer.style.top)+parseFloat(layer.style.height)>100.001)).length;
  if(overflow){
   const notice=document.createElement("p");notice.className="st-help";
   notice.textContent=tr("Root objects outside the viewport:")+" "+overflow;
   frame.append(notice);
  }
  return frame;
 }));
 }
 for(const field of comparisonSelects)field.onchange=renderComparison;
 renderComparison();
 deviceActions.replaceChildren();
 if(apply)deviceActions.append(action("Apply conversion","Check",()=>{apply();deviceDialog.close();showPanel(toolkitDialog,"responsive");}));
 deviceActions.append(action("Close","Close",()=>{deviceDialog.close();showPanel(toolkitDialog,"responsive");}));
 toolkitDialog.close();showPanel(deviceDialog,"devices");
}
const gradientPreview=document.createElement("div");
gradientPreview.className="ui-gradient-preview";
const gradientActions=document.createElement("div");gradientActions.className="rp-color-actions";
const gradientHint=document.createElement("p");gradientHint.className="st-help";
function reverseGradient(){
 const node=selected();if(!node?.gradient)return;
 [node.gradientStart,node.gradientEnd]=[node.gradientEnd,node.gradientStart];
 [node.gradientStartTransparency,node.gradientEndTransparency]=[node.gradientEndTransparency,node.gradientStartTransparency];
 node.gradientTime=clamp("gradientTime",1-node.gradientTime);
 for(const field of ["gradientColors","gradientTransparency"]){
  if(node[field])node[field]=[...node[field]].reverse().map(([time,value])=>[Number((1-time).toFixed(2)),value]);
 }
 syncFields();change();
}
function resetGradient(){
 const node=selected();if(!node?.gradient)return;
 const defaults=makeNode(node.id,node.kind,node.parent);
 for(const field of Object.keys(defaults))if(field.startsWith("gradient")&&field!=="gradient"&&field!=="gradientTarget")node[field]=defaults[field];
 syncFields();change();
}
const gradientPresets=[
 ["Ocean",["#22d3ee","#2563eb"],0],
 ["Sunset",["#fcd34d","#f97316","#be185d"],25],
 ["Aurora",["#22c55e","#14b8a6","#7c3aed"],35],
 ["Fade",["#ffffff","#ffffff"],0]
];
const [presetLabel,presetSelect]=control("gradient-preset","Gradient presets","select");
presetSelect.add(new Option(tr("Gradient presets"),""));
gradientPresets.forEach(([name],i)=>presetSelect.add(new Option(tr("Gradient preset "+name),String(i))));
presetSelect.onchange=()=>{
 const node=selected(),preset=gradientPresets[presetSelect.value];if(!node||!preset||!presetSelect.value)return;
 const [name,colors,rotation]=preset;
 node.gradientColors=colors.map((color,i)=>[i/(colors.length-1),color]);
 node.gradientTransparency=[[0,0],[1,name==="Fade"?1:0]];
 node.gradientRotation=rotation;presetSelect.value="";syncFields();change();
};
gradientActions.append(presetLabel);
gradientActions.append(action("Reverse gradient","Refresh",reverseGradient),action("Reset gradient","Refresh",resetGradient));
const advancedStops=document.createElement("details"),stopsTitle=document.createElement("summary");
stopsTitle.textContent=tr("Gradient keypoints");
advancedStops.append(stopsTitle);
const series=["gradientColors","gradientTransparency"].map((field,index)=>createSequenceEditor({
 label:index?"Transparency sequence":"Color sequence",type:index?"number":"color",tr,
 preview(points){const node=selected();setDraft(node,points===null?null:{[field]:points});},
 commit(points){const node=selected();if(!node)return;node[field]=points;syncFields();change();},
 pick(value,preview,commit){openPicker(value,{preview,commit});}
}));
advancedStops.append(...series.map(editor=>editor.element));
gradientSection.append(gradientHint,gradientPreview,gradientActions,advancedStops);
const gradientDialog=document.createElement("dialog"),gradientDialogTitle=document.createElement("h2");
gradientDialog.className="rp-color-dialog ui-editor-gradient-dialog";
gradientDialogTitle.textContent=tr("Gradient editor");
gradientDialog.setAttribute("aria-label",gradientDialogTitle.textContent);
gradientDialog.append(gradientDialogTitle,action("Close","Close",()=>gradientDialog.close()));workbench.append(gradientDialog);
const openGradient=action("Gradient editor","Grid",()=>{
 if(!selected()?.gradient)return;
 gradientDialog.append(gradientPreview,gradientActions,advancedStops);
 advancedStops.open=true;showPanel(gradientDialog,"gradient");
});
gradientSection.append(openGradient);
gradientDialog.addEventListener("close",()=>{
 if(!gradientDialog.open)openGradient.before(gradientPreview,gradientActions,advancedStops);
});
const legacyGradientFields=["gradientStart","gradientStartTransparency","gradientMiddle","gradientTime","gradientMid","gradientMidTransparency","gradientEnd","gradientEndTransparency"];
function syncGradient(node,refresh=false){
 const applicable=objectGradient(node)||strokeGradient(node);
 gradientPreview.style.setProperty("--editor-gradient",applicable?gradientPaint(node,"#ffffff",0,0):"none");
 gradientPreview.hidden=gradientActions.hidden=advancedStops.hidden=openGradient.hidden=!applicable;
 gradientHint.textContent=node.gradient&&!applicable?tr(node.gradientTarget==="stroke"?"Set a stroke width to use a stroke gradient.":"This Roblox class does not support object gradients."):"";
 if(refresh)for(const name of legacyGradientFields){
  const label=form.elements[name].closest("label");
  const middle=["gradientTime","gradientMid","gradientMidTransparency"].includes(name);
  (label.closest(".ui-editor-color-field")??label).hidden=Boolean(node.gradientColors||node.gradientTransparency)||(middle&&!node.gradientMiddle);
 }
 if(refresh){
  const {colors,alpha}=gradientSequences(node);series[0].set(colors);series[1].set(alpha);
 }
}
const palettes=new Map();
let colorSession=null,colorDraft=null;
function setDraft(node,values){
 colorDraft=values&&node?{id:node.id,values}:null;
 if(node)syncGradient(values?{...node,...values}:node);
 renderStage();
}
const picker=createColorPicker({
 tr,
 show:(dialog,focus)=>showPanel(dialog,"color",focus),
 preview(value){colorSession?.preview(value);},
 commit(value){colorSession?.commit(value);rememberColor(value);},
 paletteGroups(){return [["Preset colors",swatches],["Favorite colors",favoriteColors],["Saved project palette",projects[current].palette??[]],["Recent colors",recentColors]];},
 togglePalette
});
function openPicker(value,session){if(picker.dialog.open)picker.dismiss();colorSession=session;picker.open(value);}
workbench.append(picker.dialog);
const swatches=["#ffffff","#111827","#1e293b","#233557","#4569d8","#0284c7","#14b8a6","#22c55e","#eab308","#f97316","#ef4444","#ec4899","#a855f7","#64748b"];
let recentColors=[],favoriteColors=[];
try{favoriteColors=normalizePalette(JSON.parse(localStorage.getItem("roprofile.ui-editor.favorites.v1")))??[];}catch{}
function togglePalette(group,color){
 const isFavorite=group==="Favorite colors";
 const currentPalette=isFavorite?favoriteColors:projects[current].palette??[];
 const has=currentPalette.includes(color);
 const next=has?currentPalette.filter(item=>item!==color):[color,...currentPalette];
 if(next.length>paletteLimit){projectStatus.textContent=tr("The palette can contain up to 24 colors.");return;}
 if(isFavorite){
  try{localStorage.setItem("roprofile.ui-editor.favorites.v1",JSON.stringify(next));favoriteColors=next;}
  catch{projectStatus.textContent=tr("Browser storage is unavailable. Save a project file to keep your changes.");}
 }else{projects[current].palette=next;persist();}
}
try{
 const data=JSON.parse(localStorage.getItem("roprofile.ui-editor.colors.v1"));
 if(Array.isArray(data))recentColors=data.filter(value=>typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value)).slice(0,8);
}catch{}
function rememberColor(value){
 recentColors=[value,...recentColors.filter(color=>color!==value)].slice(0,8);
 try{localStorage.setItem("roprofile.ui-editor.colors.v1",JSON.stringify(recentColors));}catch{}
}
function projectColors(){
 return [...new Set(nodes.flatMap(node=>[node.color,
  ...(isText(node.kind)?[node.textColor]:[]),...(node.stroke?[node.strokeColor]:[]),
  ...(node.gradient?gradientStops(node).map(([,color])=>color):[]),...(node.borderSize?[node.borderColor]:[])]))].slice(0,16);
}

for(const input of fields.filter(field=>field.type==="color")){
 const menu=document.createElement("details"),trigger=document.createElement("summary"),panel=document.createElement("div"),hex=document.createElement("input");
 menu.className="ui-palette";panel.className="ui-palette-panel";hex.className="rp-tool-field";
 hex.type="text";hex.maxLength=7;hex.setAttribute("aria-label","HEX");
 function colorGroup(title,colors){
  const group=document.createElement("div");group.className="ui-palette-panel";
  const heading=document.createElement("span");heading.textContent=tr(title);heading.className="ui-color-group-title";group.append(heading);
  for(const color of colors){
   const chip=document.createElement("button");chip.type="button";chip.style.background=color;
   chip.setAttribute("aria-label",color);chip.onclick=()=>apply(color);group.append(chip);
  }
  return group;
 }
 const builtIn=colorGroup("Preset colors",swatches);
 const extras=document.createElement("div");extras.className="ui-palette-extra";
 menu.addEventListener("toggle",()=>{
  if(!menu.open)return;
  const uniqueProject=projectColors().filter(value=>!swatches.includes(value)&&!recentColors.includes(value));
  const recent=recentColors.filter(value=>!swatches.includes(value));
  const savedPalette=projects[current].palette??[];
  const groups=[["Favorite colors",favoriteColors],["Saved project palette",savedPalette],["Recent colors",recent],["Project colors",uniqueProject]];
  const seen=new Set(swatches);
  extras.replaceChildren(...groups.flatMap(([label,values])=>{
   const unique=values.filter(value=>!seen.has(value));
   unique.forEach(value=>seen.add(value));
   return unique.length?[colorGroup(label,unique)]:[];
  }));
 });
 const more=action("Color picker","Grid",()=>{
  const node=selected();menu.open=false;
  openPicker(input.value,{
   preview:value=>setDraft(node,value===null?null:{[input.name]:value}),
   commit(value){
    if(active!==node?.id)return;
    input.value=value;input.dispatchEvent(new Event("input",{bubbles:true}));
   }
  });
 });
 function apply(color){
  input.value=color;input.dispatchEvent(new Event("input",{bubbles:true}));rememberColor(color);menu.open=false;trigger.focus();
 }
 hex.onchange=()=>{if(/^#[0-9a-f]{6}$/i.test(hex.value))apply(hex.value);else hex.value=input.value;};
 panel.append(hex,more);menu.append(trigger,builtIn,extras,panel);
 const label=input.closest("label"),wrapper=document.createElement("div");
 wrapper.className="ui-editor-color-field";
 trigger.setAttribute("aria-label",label.textContent.trim());
 label.before(wrapper);wrapper.append(label,menu);input.hidden=true;
 palettes.set(input,()=>{hex.value=input.value;trigger.textContent=input.value;trigger.style.setProperty("--swatch",input.value);});
}
const [propertySearchLabel,propertySearch]=control("property-search","Search properties","search");
const [propertyModeLabel,propertyMode]=control("property-mode","Properties view","select",["All properties","Basic properties","Modified properties","Favorite properties"]);
const propertyControls=document.createElement("div");propertyControls.className="ui-editor-property-controls";
const propertyFeedback=document.createElement("p");propertyFeedback.className="st-help";
const propertyClass=document.createElement("output");propertyClass.className="ui-editor-property-class";
const columnDivider=document.createElement("div");
columnDivider.className="ui-editor-property-divider";
columnDivider.tabIndex=0;
columnDivider.setAttribute("role","separator");
columnDivider.setAttribute("aria-orientation","vertical");
columnDivider.setAttribute("aria-label",tr("Property name column width"));
columnDivider.setAttribute("aria-valuemin","35");
columnDivider.setAttribute("aria-valuemax","65");
const widthKey="roprofile.ui-editor.property-column.v1";
let columnWidth=50;
function setColumnWidth(value,persist=false){
 columnWidth=Math.round(Math.max(35,Math.min(65,value)));
 propertyControls.style.setProperty("--property-name-width",columnWidth+"%");
 form.style.setProperty("--property-name-width",columnWidth+"%");
 columnDivider.setAttribute("aria-valuenow",columnWidth);
 if(persist)try{localStorage.setItem(widthKey,String(columnWidth));}catch{}
}
let storedWidth;
try{storedWidth=localStorage.getItem(widthKey);}catch{}
setColumnWidth(Number(storedWidth)||50);
columnDivider.addEventListener("pointerdown",event=>{
 if(event.button!==0)return;
 columnDivider.setPointerCapture(event.pointerId);
});
columnDivider.addEventListener("pointermove",event=>{
 if(!columnDivider.hasPointerCapture(event.pointerId))return;
 const box=columnDivider.parentElement.getBoundingClientRect();
 setColumnWidth((event.clientX-box.left)/box.width*100);
});
columnDivider.addEventListener("lostpointercapture",()=>setColumnWidth(columnWidth,true));
columnDivider.addEventListener("keydown",event=>{
 const values={ArrowLeft:columnWidth-2,ArrowRight:columnWidth+2,Home:35,End:65};
 if(!Object.hasOwn(values,event.key))return;
 event.preventDefault();event.stopPropagation();
 setColumnWidth(values[event.key],true);
});
const columnTrack=document.createElement("div");
columnTrack.className="ui-editor-property-column-track";
columnTrack.append(columnDivider);
propertyControls.append(propertyClass,propertySearchLabel,propertyModeLabel,columnTrack,propertyFeedback);form.before(propertyControls);
const apiNames={name:"Name",x:"Position.X.Offset",y:"Position.Y.Offset",xScale:"Position.X.Scale",yScale:"Position.Y.Scale",
 width:"Size.X.Offset",height:"Size.Y.Offset",widthScale:"Size.X.Scale",heightScale:"Size.Y.Scale",
 anchorX:"AnchorPoint.X",anchorY:"AnchorPoint.Y",rotation:"Rotation",zIndex:"ZIndex",radius:"CornerRadius.Offset",
 color:"BackgroundColor3",transparency:"BackgroundTransparency",visible:"Visible",clip:"ClipsDescendants",
 text:"Text",textColor:"TextColor3",fontFamily:"FontFace.Family",fontWeight:"FontFace.Weight",fontStyle:"FontFace.Style",
 automaticSize:"GuiObject.AutomaticSize",strokeEnabled:"UIStroke.Enabled",textSize:"TextSize",textScaled:"TextScaled",wrapped:"TextWrapped",image:"Image",placeholder:"PlaceholderText"};
const commonProperties=new Set(["visible","active","clip","color","transparency","rotation","zIndex","borderColor","borderSize"]);
const simpleProperties=new Set(["name","x","y","width","height","color","radius","text","textSize","textColor","visible","image"]);
const inspectorProperties=fields.map(field=>{
 const label=field.closest("label"),row=label.closest(".ui-editor-color-field")??label;
 const api=apiNames[field.name]??field.name;
 label.title=api;
 return {field,row,label,api,searchText:`${label.textContent.trim()} ${api}`.toLocaleLowerCase()};
});
const favoritesKey="roprofile.ui-editor.property-favorites.v1";
let favoriteProperties=new Set();
try{
 const stored=JSON.parse(localStorage.getItem(favoritesKey));
 if(Array.isArray(stored))favoriteProperties=new Set(stored);
}catch{}
propertySearch.placeholder=tr("Search properties");propertySearch.setAttribute("aria-label",tr("Search properties"));
propertySearchLabel.querySelector("span").hidden=true;
const temporarilyOpened=new Set();
function inspectSearch(){
 const query=propertySearch.value.trim().toLocaleLowerCase(),basic=propertyMode.value==="Basic properties";
 for(const details of temporarilyOpened)details.open=false;
 temporarilyOpened.clear();
 const node=selected(),defaults=node?makeNode(node.id,node.kind,node.parent):null;
 const modified=propertyMode.value==="Modified properties",favorites=propertyMode.value==="Favorite properties";
 let count=0;
 for(const {field,row,searchText} of inspectorProperties){
  const applicable=!row.closest("[hidden]");
  const shown=applicable&&(!basic||query||simpleProperties.has(field.name))&&(!query||searchText.includes(query))&&(!favorites||favoriteProperties.has(field.name))&&(!modified||node?.[field.name]!==defaults?.[field.name]);
  row.classList.toggle("is-filtered-property",!shown);
  if(!shown||row.closest("[hidden]"))continue;
  count++;
  if(query||modified||favorites){
   for(let details=row.closest("details");details&&form.contains(details);details=details.parentElement.closest("details")){
    if(!details.open){details.open=true;temporarilyOpened.add(details);}
   }
  }
 }
 for(const details of form.querySelectorAll(":scope>details")){
  const children=inspectorProperties.filter(({row})=>details.contains(row));
  details.classList.toggle("is-filtered-property",Boolean((basic||query||modified||favorites)&&children.length&&children.every(({row})=>row.classList.contains("is-filtered-property"))));
 }
 propertyFeedback.textContent=(query||modified||favorites)&&!count?tr("No matching properties."):"";
}
propertySearch.oninput=inspectSearch;propertyMode.onchange=inspectSearch;
function propertyTargets(node,field){
 return commonProperties.has(field.name)&&selection.size>1?nodes.filter(item=>selection.has(item.id)):[node];
}
const propertyMenu=document.createElement("div");propertyMenu.className="ui-editor-context";propertyMenu.setAttribute("popover","auto");workbench.append(propertyMenu);
let propertyClipboard=null;
form.addEventListener("contextmenu",event=>{
 const metadata=inspectorProperties.find(({row})=>row.contains(event.target));
 const node=selected();
 if(!metadata||!node||!propertyMenu.showPopover)return;
 event.preventDefault();
 const {field}=metadata;
 function update(value){
  const targets=propertyTargets(node,field);
  const normalized=targets.map(item=>restoreNodes([{...item,parent:null,[field.name]:value??makeNode(item.id,item.kind,null)[field.name]}]));
  if(normalized.some(item=>!item))return;
  for(const [i,item] of targets.entries())item[field.name]=normalized[i][0][field.name];
  sync();save();
 }
 const reset=action("Reset property","Refresh",()=>{propertyMenu.hidePopover();update(null);});
 const copy=action("Copy property value","Copy",()=>{propertyClipboard={name:field.name,value:node[field.name]};propertyMenu.hidePopover();});
 const paste=action("Paste property value","Package",()=>{propertyMenu.hidePopover();update(propertyClipboard.value);});
 paste.disabled=propertyClipboard?.name!==field.name;
 const favorite=action(favoriteProperties.has(field.name)?"Unpin property":"Pin property","Star",()=>{
  if(!favoriteProperties.delete(field.name))favoriteProperties.add(field.name);
  try{localStorage.setItem(favoritesKey,JSON.stringify([...favoriteProperties]));}catch{}
  propertyMenu.hidePopover();inspectSearch();
 });
 propertyMenu.replaceChildren(reset,copy,paste,favorite);
 if(!propertyMenu.matches(":popover-open"))propertyMenu.showPopover();
 const box=propertyMenu.getBoundingClientRect();
 propertyMenu.style.left=Math.max(4,Math.min(event.clientX,innerWidth-box.width-4))+"px";
 propertyMenu.style.top=Math.max(4,Math.min(event.clientY,innerHeight-box.height-4))+"px";
 reset.focus();
});
function syncFields(){
 const node=selected();
 form.hidden=propertyControls.hidden=!node;
 remove.disabled=branchLua.disabled=!node;
 nest.disabled=!canContain(node?.kind);
 if(nest.disabled)nest.checked=false;
 if(!node)return;
 propertyClass.textContent=selection.size>1?selection.size+" · "+tr("Selected objects"):node.name+" · "+node.kind;
 textFields.hidden=typography.hidden=fontFaceSection.hidden=!isText(node.kind);
 textBoxSettings.hidden=node.kind!=="TextBox";
 textConstraintSection.hidden=!isText(node.kind);
 newTextConstraint.disabled=!isText(node.kind);
 imageSettings.hidden=!isImage(node.kind);
 for(const [mode,prefixes] of [["Slice",["slice"]],["Tile",["tile"]]]){
  for(const field of fields.filter(field=>prefixes.some(prefix=>field.name.startsWith(prefix))))
   field.closest("label").hidden=node.scaleType!==mode;
 }
 groupSettings.hidden=node.kind!=="CanvasGroup";
 syncLayout(node);
 listNotice.hidden=!layoutManaged(node);
 for(const key of ["x","y","xScale","yScale"])form.elements[key].disabled=!listNotice.hidden;
 branchLua.disabled=false;
 scrollSettings.hidden=node.kind!=="ScrollingFrame";
 form.elements.radius.closest("label").hidden=!scrollSettings.hidden;
 for(const field of fields){
  const mixed=propertyTargets(node,field).some(item=>item[field.name]!==node[field.name]);
  if(field.type==="checkbox"){field.checked=node[field.name];field.indeterminate=mixed;}
  else field.value=mixed&&field.type==="number"?"":node[field.name];
  const row=field.closest("label").closest(".ui-editor-color-field")??field.closest("label");
  row.classList.toggle("is-mixed-property",mixed);
  if(mixed)row.dataset.mixed=tr("Mixed values");else delete row.dataset.mixed;
  palettes.get(field)?.();
 }
 parentChoice.replaceChildren(new Option("ScreenGui",""),...removeNode(nodes,node.id).filter(item=>canContain(item.kind)).map(item=>new Option(item.name,item.id)));
 parentChoice.value=node.parent??"";
 syncGradient(node,true);inspectSearch();
}
function renderOutput(){output.value=exportLayout(nodes,projects[current].screen);renderStatus();}
function sync(){renderTree();syncFields();renderStage();renderOutput();}
function change(){diagnostics.replaceChildren();if(selected())syncGradient(selected(),true);renderStage();renderOutput();save();}
function select(id,keep=false){
 if(!keep){selection.clear();selectionAnchor=id;}
 active=id;
 for(let node=selected();node?.parent!=null;node=nodes.find(item=>item.id===node.parent))collapsed.delete(node.parent);
 sync();
}
for(const field of fields){
 if(bounds[field.name]){const [min,max,step=1]=bounds[field.name];Object.assign(field,{min,max,step});}
 field.addEventListener("input",()=>{
  const node=selected();
  if(field.type==="number"&&!Number.isFinite(field.valueAsNumber))return;
  if((field===name&&!field.value.trim())||field===image)return;
  const value=field.type==="number"?clamp(field.name,field.valueAsNumber):field.type==="checkbox"?field.checked:field.value;
  const atMost={sliceLeft:"sliceRight",sliceTop:"sliceBottom",minWidth:"maxWidth",minHeight:"maxHeight",minText:"maxText"}[field.name];
  const atLeast={sliceRight:"sliceLeft",sliceBottom:"sliceTop",maxWidth:"minWidth",maxHeight:"minHeight",maxText:"minText"}[field.name];
  if((atMost&&value>node[atMost])||(atLeast&&value<node[atLeast]))return;
  for(const item of propertyTargets(node,field))item[field.name]=value;
  palettes.get(field)?.();
  if(field===name||modifiers.some(([,key])=>key===field.name)||field.name==="gradientTarget"||field.name==="listLayout"||field.name.startsWith("padding"))renderTree();
  if(selection.size>1&&field.type!=="number")syncFields();
  change();
 });
 if(field===image)field.addEventListener("change",()=>{
  const node=selected(),asset=parseImageAsset(image.value);
  if(!node||!isImage(node.kind))return;
  if(image.value.trim()&&(!asset||asset.store)){
   projectStatus.textContent=tr(asset?.store?"Use the verified Image ID for export.":"Enter a Roblox Image ID or asset URI.");
   return;
  }
  node.image=asset?.id??"";projectStatus.textContent="";change();
 });
 if(field!==image)field.addEventListener("change",syncFields);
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
 const button=event.target.closest(".ui-editor-tree-row")?.querySelector("[data-node]");
 if(!button)return;
 const id=Number(button.dataset.node),ordered=[...tree.querySelectorAll("[data-node]")].map(row=>Number(row.dataset.node));
 if(event.shiftKey&&ordered.includes(selectionAnchor)){
  const [start,end]=[ordered.indexOf(selectionAnchor),ordered.indexOf(id)].sort((a,b)=>a-b);
  selection.clear();for(const key of ordered.slice(start,end+1))selection.add(key);
  select(id,true);
 }else if(event.ctrlKey||event.metaKey){
  if(active!==null&&!selection.size)selection.add(active);
  if(!selection.delete(id))selection.add(id);
  selectionAnchor=id;
  select(selection.has(id)?id:[...selection].at(-1)??null,true);
 }else select(id);
 tree.querySelector(`[data-node="${active}"]`)?.focus();
});
tree.addEventListener("keydown",event=>{
 if(event.target.dataset.node===String(active)){
  if(event.key==="F2"){event.preventDefault();renameObject();return;}
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="d"){event.preventDefault();duplicateObject();return;}
 }
 const treeNavigation=(event.ctrlKey||event.metaKey)&&["ArrowUp","ArrowDown"].includes(event.key);
 if(!event.altKey&&(treeNavigation||["Home","End"].includes(event.key))){
  const rows=[...tree.querySelectorAll(".ui-editor-tree-root,[data-node]")];
  const index=rows.indexOf(event.target);
  if(index<0)return;
  event.preventDefault();
  const next=event.key==="Home"?0:event.key==="End"?rows.length-1:index+(event.key==="ArrowUp"?-1:1);
  rows[next]?.focus();
  return;
 }
 const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
 if(event.altKey&&["ArrowUp","ArrowDown"].includes(event.key)&&event.target.dataset.node===String(active)&&!search.value.trim()){
  event.preventDefault();
  const siblings=nodes.filter(node=>node.parent===selected().parent),index=siblings.findIndex(node=>node.id===active);
  const up=event.key==="ArrowUp",target=siblings[index+(up?-1:1)];
  if(target){nodes=dropBranch(nodes,active,target.id,up?"before":"after");sync();save();tree.querySelector(`[data-node="${active}"]`)?.focus();}
  return;
 }
 if(!direction||!selected()||event.target.dataset.node!==String(active)||isLocked(active)||layoutManaged(selected()))return;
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
const insertDialog=document.createElement("dialog");insertDialog.className="rp-color-dialog ui-editor-insert-dialog";
insertDialog.setAttribute("aria-label",tr("Insert object"));
const insertTitle=document.createElement("h2");insertTitle.textContent=tr("Insert object");
const insertClose=action("Close","Close",()=>insertDialog.close());
insertDialog.append(insertTitle,add,nest.closest("label"),insertClose);workbench.append(insertDialog);
const floatingPanels=new WeakSet();
let panelLayer=150;
function showPanel(dialog,title,focus){
 if(dialog.open){dialog.close();return;}
 if(!matchMedia("(min-width: 900px) and (pointer:fine)").matches){dialog.showModal();focus?.focus();return;}

 const heading=dialog.querySelector("h2,h3");
 const key="roprofile.ui-editor.panel."+title;
 if(!floatingPanels.has(dialog)){
  floatingPanels.add(dialog);
  const raise=()=>{dialog.style.zIndex=String(++panelLayer);};
  dialog.addEventListener("pointerdown",raise);
  dialog.addEventListener("focusin",raise);
  dialog.classList.add("ui-editor-floating");
  const reset=action("Reset panel position","Refresh",()=>{
   try{localStorage.removeItem(key);}catch{}
   place();
  });
  heading.after(reset);
  let drag;
  heading.addEventListener("pointerdown",event=>{
   if(event.button!==0)return;
   const box=dialog.getBoundingClientRect();
   drag=[event.clientX-box.left,event.clientY-box.top];heading.setPointerCapture(event.pointerId);
  });
  heading.addEventListener("pointermove",event=>{if(drag)place(event.clientX-drag[0],event.clientY-drag[1]);});
  heading.addEventListener("lostpointercapture",()=>{
   if(!drag)return;drag=null;
   const {left,top}=dialog.getBoundingClientRect();
   try{localStorage.setItem(key,JSON.stringify([left,top]));}catch{}
  });
  dialog.addEventListener("keydown",event=>{
   if(event.key==="Escape"&&!event.defaultPrevented){event.preventDefault();event.stopPropagation();dialog.close();}
  });
  const keepPanelVisible=()=>{
   if(!dialog.open||dialog.matches(":modal"))return;
   const {left,top}=dialog.getBoundingClientRect();
   place(left,top);
  };
  window.addEventListener("resize",keepPanelVisible);
  document.addEventListener("fullscreenchange",keepPanelVisible);
 }
 dialog.show();dialog.style.zIndex=String(++panelLayer);
 let saved;
 try{saved=JSON.parse(localStorage.getItem(key));}catch{}
 place(...(Array.isArray(saved)?saved:[]));focus?.focus();
 function place(x,y){
  const toolbarBottom=toolbar.getBoundingClientRect().bottom;
  const footerTop=footer.getBoundingClientRect().top;
  const top=Math.max(8,Math.min(toolbarBottom+8,innerHeight-180));
  const bottom=Math.max(top+100,Math.min(innerHeight-8,footerTop-8));
  dialog.style.setProperty("--floating-max-height",bottom-top+"px");
  const width=dialog.offsetWidth,height=dialog.offsetHeight;
  const clampTo=(value,min,max)=>Math.max(min,Math.min(value,max));
  const left=Math.max(8,workbench.getBoundingClientRect().left+8);
  const right=Math.min(innerWidth-8,workbench.getBoundingClientRect().right-8);
  const fitX=value=>clampTo(value,left,right-width);
  if(!Number.isFinite(x)||!Number.isFinite(y)){
   const others=[...workbench.querySelectorAll(".ui-editor-floating[open]")].filter(panel=>panel!==dialog)
    .map(panel=>panel.getBoundingClientRect());
   const candidates=[fitX(right-width),fitX(left),fitX((left+right-width)/2)];
   const overlap=position=>others.reduce((area,box)=>area+
    Math.max(0,Math.min(position+width,box.right)-Math.max(position,box.left))*
    Math.max(0,Math.min(top+height,box.bottom)-Math.max(top,box.top)),0);
   x=candidates.sort((a,b)=>overlap(a)-overlap(b))[0];
   y=top;
  }
  dialog.style.setProperty("--floating-x",fitX(x)+"px");
  dialog.style.setProperty("--floating-y",clampTo(y,top,bottom-height)+"px");
 }
}
const imageToolbox=document.createElement("dialog"),imageToolboxTitle=document.createElement("h2");
imageToolbox.className="rp-color-dialog ui-editor-image-toolbox";
imageToolboxTitle.textContent=tr("Roblox Toolbox");
imageToolbox.setAttribute("aria-label",imageToolboxTitle.textContent);
const [toolboxLabel,toolboxId]=control("toolbox-image","Image asset ID","text");
const toolboxPreview=document.createElement("div");toolboxPreview.className="ui-editor-toolbox-preview";
const toolboxStatus=document.createElement("p");toolboxStatus.className="st-help";toolboxStatus.setAttribute("role","status");
const storeLink=document.createElement("a");storeLink.textContent=tr("Open in Creator Store");storeLink.target="_blank";storeLink.rel="noopener noreferrer";storeLink.hidden=true;
let toolboxListing=null;
function toolboxImage(){
 const asset=parseImageAsset(toolboxId.value);
 if(!asset?.store)return asset;
 const id=toolboxListing?.storeId===asset.id?toolboxListing.imageId:"";
 return id?parseImageAsset(id):asset;
}
function previewToolbox(){
 const asset=parseImageAsset(toolboxId.value);
 toolboxPreview.replaceChildren();storeLink.hidden=!asset;
 const image=toolboxImage();
 if(asset){
  storeLink.href="https://create.roblox.com/store/asset/"+asset.id;
  rememberToolbox("Recent",image.store?storeLink.href:image.id);
  const result=document.createElement("div");result.style.height="100%";
  toolboxPreview.append(result);showImageThumbnail(result,{image:image.id,scaleType:"Fit"},true);
 }
 toolboxStatus.textContent=!asset?tr("Enter a Roblox Image ID or asset URI."):
  image.store?tr("Use the verified Image ID for export."):tr("Image asset ID")+" · "+image.id;
}
function applyToolbox(kind,position,asset=toolboxImage()){
 if(!asset||asset.store){previewToolbox();return;}
 if(!kind){
  const node=selected();
  if(!node||!isImage(node.kind)){toolboxStatus.textContent=tr("Select an ImageLabel or ImageButton.");return;}
  node.image=asset.id;sync();save();
 }else{
  if(nodes.length>=limit){toolboxStatus.textContent=tr("The layout can contain up to 40 elements.");return;}
  const used=new Set(nodes.map(node=>node.id));let id=1;
  while(used.has(id))id++;
  nodes=[...nodes,{...makeNode(id,kind,null),...position,image:asset.id}];
  select(id);save();
 }
 rememberToolbox("Recent",asset.id);
 imageToolbox.close();
}
const toolboxHeader=document.createElement("header");
toolboxHeader.append(imageToolboxTitle,action("Close","Close",()=>imageToolbox.close()));
const toolboxControls=document.createElement("div");
toolboxControls.className="ui-editor-toolbox-controls";
const toolboxDetail=document.createElement("div");
toolboxDetail.className="ui-editor-toolbox-detail";
toolboxDetail.append(toolboxPreview,toolboxStatus,storeLink);
const toolboxActions=document.createElement("div");
toolboxActions.className="ui-editor-toolbox-actions";
toolboxActions.append(action("Apply to selected object","Check",()=>applyToolbox()),
 action("Insert ImageLabel","Plus",()=>applyToolbox("ImageLabel")),
 action("Insert ImageButton","Plus",()=>applyToolbox("ImageButton")));
const toolboxManual=document.createElement("div");
toolboxManual.className="ui-editor-toolbox-manual";
toolboxManual.append(toolboxLabel,action("Preview thumbnail","Image",previewToolbox));
imageToolbox.append(toolboxHeader,toolboxControls,toolboxManual,toolboxDetail,toolboxActions);
workbench.append(imageToolbox);
const [toolboxSourceLabel,toolboxSource]=control("toolbox-source","Resources","select",["Insert by ID","Creator Store","RoProfile Assets","Favorites","Recent"]);
const [toolboxFilterLabel,toolboxFilter]=control("toolbox-filter","Search assets","search");
toolboxFilter.maxLength=80;
const toolboxResults=document.createElement("div");toolboxResults.className="ui-editor-toolbox-results";
const toolboxKey="roprofile.ui-editor.assets.v1";
let toolboxHistory={Favorites:[],Recent:[]},assetCatalog=[];
try{
 const stored=JSON.parse(localStorage.getItem(toolboxKey));
 for(const key of Object.keys(toolboxHistory))if(Array.isArray(stored?.[key]))
  toolboxHistory[key]=stored[key].filter(value=>typeof value==="string"&&parseImageAsset(value)).slice(0,40);
}catch{}
function rememberToolbox(key,value,toggle=false){
 const exists=toolboxHistory[key].includes(value);
 toolboxHistory[key]=[...((exists&&toggle)?[]:[value]),...toolboxHistory[key].filter(item=>item!==value)].slice(0,40);
 try{localStorage.setItem(toolboxKey,JSON.stringify(toolboxHistory));}catch{}
}
const [storeSortLabel,storeSort]=control("store-sort","Sort by","select",["Relevance","Trending","UpdatedTime"]);
const [storeVerifiedLabel,storeVerified]=control("store-verified","Verified creators only","checkbox");
const storeSearchStatus=document.createElement("p");storeSearchStatus.className="st-help";storeSearchStatus.setAttribute("role","status");
let storeItems=[],nextStorePage="",storeGeneration=0,storeTimer,storeRequest;
const stopStoreSearch=()=>{
 clearTimeout(storeTimer);
 storeRequest?.abort();
 storeGeneration++;
};
const storeNext=action("Next page","ChevronRight",()=>loadStore(nextStorePage));
async function loadStore(token=""){
 const generation=++storeGeneration;
 const query=toolboxFilter.value.trim();
 if(query.length<2)return;
 storeSearchStatus.textContent=tr("Searching Creator Store…");
 storeRequest=new AbortController();
 storeNext.disabled=true;
 try{
  const params=new URLSearchParams({query,sort:storeSort.value,verified:String(storeVerified.checked)});
  if(token)params.set("pageToken",token);
  const response=await fetch(imageApiOrigin()+"/api/creator-store-images?"+params,{
   credentials:"omit",signal:AbortSignal.any([storeRequest.signal,AbortSignal.timeout(10000)])
  });
  if(!response.ok)throw Error(String(response.status));
  const result=await response.json();
  if(!Array.isArray(result?.items))throw Error("Invalid Creator Store response");
  if(generation!==storeGeneration)return;
  storeItems=result.items.filter(item=>typeof item?.value==="string"&&parseImageAsset(item.value)?.store);
  nextStorePage=typeof result.next==="string"?result.next:"";
  toolboxResults.scrollTop=0;
  storeSearchStatus.textContent="";
  showToolboxResults();
 }catch(error){
  if(generation!==storeGeneration)return;
  storeSearchStatus.textContent=tr(error.message==="429"?"Creator Store rate limit reached.":"Creator Store search unavailable.");
 }finally{
  if(generation===storeGeneration)storeNext.disabled=!nextStorePage;
 }
}
function scheduleStoreSearch(){
 stopStoreSearch();
 storeItems=[];nextStorePage="";storeNext.disabled=true;
 const search=toolboxSource.value==="Creator Store"&&toolboxFilter.value.trim().length>=2;
 storeSearchStatus.textContent=toolboxSource.value==="Creator Store"?tr(search?"Searching Creator Store…":"Enter at least 2 characters."):"";
 showToolboxResults();
 if(search)storeTimer=setTimeout(()=>loadStore(),400);
}
function showToolboxResults(){
 const source=toolboxSource.value,query=toolboxFilter.value.trim().toLowerCase();
 toolboxManual.hidden=source!=="Insert by ID";
 toolboxFilterLabel.hidden=toolboxResults.hidden=!toolboxManual.hidden;
 const store=source==="Creator Store";
 for(const control of [storeSortLabel,storeVerifiedLabel,storeSearchStatus])control.hidden=!store;
 storeNext.hidden=!store||!nextStorePage;
 const items=store?storeItems:source==="RoProfile Assets"?assetCatalog.map(item=>({...item,value:"https://create.roblox.com/store/asset/"+item.storeId})):
  (toolboxHistory[source]??[]).map(value=>({value}));
 toolboxResults.replaceChildren();
 for(const item of items.filter(item=>store||[item.value,item.name,item.author,item.category,item.description,...(item.tags??[])].join(" ").toLowerCase().includes(query)).slice(0,40)){
  const asset=parseImageAsset(item.value);
  const imageId=typeof item.imageId==="string"&&parseImageAsset(item.imageId)?.store===false?item.imageId:"";
  const thumb=document.createElement("span");thumb.className="ui-editor-toolbox-thumb";
  thumb.setAttribute("aria-hidden","true");
  showImageThumbnail(thumb,{image:imageId||asset.id,scaleType:"Fit"},true);
  const button=action("", "Image",()=>{
   toolboxListing=asset.store?{storeId:asset.id,imageId}:null;
   toolboxId.value=item.value;previewToolbox();
  });
  if(imageId||!asset.store){
   button.draggable=true;
   button.addEventListener("dragstart",event=>{
    event.dataTransfer.setData(imageDragType,imageId||asset.id);
    event.dataTransfer.effectAllowed="copy";
   });
  }
  button.append((item.name||"#"+asset.id)+(item.author?" · "+item.author:""));
  const row=document.createElement("div");row.append(thumb,button);toolboxResults.append(row);
 }
 if(!toolboxResults.childElementCount&&(!store||!storeSearchStatus.textContent))toolboxResults.textContent=tr("No matching assets.");
}
toolboxSource.onchange=scheduleStoreSearch;toolboxFilter.oninput=scheduleStoreSearch;
storeSort.onchange=scheduleStoreSearch;storeVerified.onchange=scheduleStoreSearch;
imageToolbox.addEventListener("close",stopStoreSearch);
toolboxId.addEventListener("input",()=>{toolboxListing=null;});
toolboxId.addEventListener("keydown",event=>{
 if(event.key!=="Enter")return;
 event.preventDefault();event.stopPropagation();previewToolbox();
});
toolboxControls.append(toolboxSourceLabel,toolboxFilterLabel,storeSortLabel,storeVerifiedLabel);
toolboxControls.after(storeSearchStatus,toolboxResults,storeNext);
toolboxActions.prepend(action("Copy Asset ID","Copy",async()=>{
 const asset=toolboxImage();
 if(!asset)return;
 try{await navigator.clipboard.writeText(asset.id);toolboxStatus.textContent=tr("Copied!");}
 catch{toolboxId.focus();toolboxId.select();}
}),action("Toggle favorite","Image",()=>{
 const asset=toolboxImage();
 if(!asset)return;
 rememberToolbox("Favorites",asset.store?"https://create.roblox.com/store/asset/"+asset.id:asset.id,true);
 showToolboxResults();
}));
async function openImageToolbox(){
 showPanel(imageToolbox,"image-toolbox",toolboxSource);
 if(!imageToolbox.open)return;
 imageToolbox.scrollTop=0;
 if(toolboxSource.value==="Creator Store"&&storeItems.length)showToolboxResults();
 else scheduleStoreSearch();
 try{
  const response=await fetch("/assets/roprofile-assets.json",{signal:AbortSignal.timeout(3000)});
  if(response.ok)assetCatalog=readAssetCatalog(await response.json());
 }catch{}
 if(imageToolbox.open&&toolboxSource.value==="RoProfile Assets")showToolboxResults();
}
const imageDragType="application/x-roprofile-image-id";
stage.addEventListener("dragover",event=>{
 if(!previewMode&&event.dataTransfer.types.includes(imageDragType))event.preventDefault();
});
stage.addEventListener("drop",event=>{
 if(previewMode||!event.dataTransfer.types.includes(imageDragType))return;
 event.preventDefault();
 const asset=parseImageAsset(event.dataTransfer.getData(imageDragType));
 if(!asset||asset.store)return;
 const rect=stage.getBoundingClientRect(),[width,height]=dimensions();
 const [left,top]=screenPreviewRegions(width,height,currentScreen().ScreenInsets).layout;
 applyToolbox("ImageLabel",{
  x:clamp("x",(event.clientX-rect.left)/rect.width*width-left),
  y:clamp("y",(event.clientY-rect.top)/rect.height*height-top)
 },asset);
});
function openInsert(){showPanel(insertDialog,"insert",insertKind);}
const insertQuick=action("Insert object","Plus",openInsert);
insertQuick.classList.add("ui-editor-insert-quick");
$(".ui-editor-layers h2").append(insertQuick);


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
  insertDialog.close();
  nodes=[...nodes,next];
  status.textContent="";
  select(id);save();
 });
}
const templates=document.createElement("div"),templatesTitle=document.createElement("h2");
templatesTitle.textContent=tr("Object templates");addIcon(templatesTitle,"EditorTemplates");
const [templateSearchLabel,templateSearch]=control("template-search","Search templates","search");
const [templateLabel,templateChoice]=control("template-choice","Template","select");
const [categoryLabel,categoryChoice]=control("template-category","Template category","select",["All categories","Controls","Feedback","Panels","Commerce","Navigation","Local templates"]);
const thumbnail=document.createElement("div");thumbnail.className="ui-template-thumbnail";thumbnail.setAttribute("aria-hidden","true");
function showThumbnail(template){
 thumbnail.replaceChildren();thumbnail.hidden=!template;
 if(!template)return;
 const root=template.nodes[0],layers=new Map(),boxes=new Map();
 const [rootWidth,rootHeight]=logicalNodeSize(root,...dimensions());
 const preview=document.createElement("div");preview.className="ui-template-preview";
 preview.style.aspectRatio=rootWidth+" / "+rootHeight;
 preview.style.width=Math.min(100,rootWidth/rootHeight*31)+"%";
 thumbnail.append(preview);
 for(const node of template.nodes){
  const box=layers.get(node.parent),[pw,ph]=boxes.get(node.parent)??[rootWidth,rootHeight];
  const [width,height]=box?logicalNodeSize(node,pw,ph):[pw,ph];
  const layer=document.createElement("span");layer.className="ui-template-layer";
  const x=node.x+node.xScale*pw-width*node.anchorX,y=node.y+node.yScale*ph-height*node.anchorY;
  Object.assign(layer.style,{left:(box?100*x/pw:0)+"%",top:(box?100*y/ph:0)+"%",
   width:100*width/pw+"%",height:100*height/ph+"%",background:objectGradient(node)?
    gradientPaint(node,node.color,node.transparency,node.gradientRotation):`color-mix(in srgb, ${node.color} ${(1-node.transparency)*100}%, transparent)`,
   color:node.textColor,borderRadius:Math.min(6,node.radius/2)+"px",textAlign:isText(node.kind)?node.horizontal.toLowerCase():"",
   transform:`rotate(${node.rotation}deg)`,zIndex:node.zIndex});
  if(isText(node.kind))layer.textContent=node.text||node.placeholder;
  layer.hidden=!node.visible;
  (box??preview).append(layer);layers.set(node.id,layer);boxes.set(node.id,[width,height]);
 }
}
const templateSummary=document.createElement("p");templateSummary.className="st-help";
const templateKey="roprofile.ui-editor.templates.v1",maxTemplates=12;
let localTemplates=[];
try{
 const data=JSON.parse(localStorage.getItem(templateKey));
 if(Array.isArray(data))localTemplates=data.slice(0,maxTemplates).map(decodeProject).filter(item=>item?.kind==="branch");
}catch{}
let matches=[];
function showTemplate(){
 const template=matches[Number(templateChoice.value)];
 showThumbnail(template);
 templateSummary.textContent=template?template.nodes.map(node=>node.name+" · "+node.kind).join(" / "):tr("No matching templates.");
 insertTemplate.disabled=exportTemplate.disabled=!template;removeTemplate.disabled=!localTemplates.includes(template);
}
function renderTemplates(){
 const query=templateSearch.value.trim().toLocaleLowerCase();
 const category=categoryChoice.value;
 matches=[...builtinTemplates.map(item=>({...item,name:tr(item.name)})),...localTemplates]
  .filter(item=>(category==="All categories"||category===(item.category??"Local templates"))&&item.name.toLocaleLowerCase().includes(query));
 templateChoice.replaceChildren(...matches.map((item,i)=>new Option(item.name,String(i))));
 showTemplate();
}
const insertTemplate=action("Insert template","Plus",()=>{
 const node=selected(),parent=nest.checked&&canContain(node?.kind)?node.id:null;
 const result=insertBranch(nodes,matches[Number(templateChoice.value)]?.nodes??[],parent);
 if(!result){projectStatus.textContent=tr("The layout can contain up to 40 elements.");return;}
 nodes=result.nodes;select(result.id);save();
});
const saveTemplate=action("Save branch as template","Download",()=>{
 const node=selected();if(!node)return;
 if(localTemplates.length>=maxTemplates){templateSummary.textContent=tr("The local template limit is 12.");return;}
 if(!storeTemplates([...localTemplates,{name:node.name,nodes:branchNodes(nodes,node.id)}]))return;
 templateSearch.value="";categoryChoice.value="Local templates";renderTemplates();templateChoice.value=String(matches.length-1);showTemplate();
});
function storeTemplates(next){
 try{localStorage.setItem(templateKey,JSON.stringify(next.map(item=>encodeProject("branch",item.name,item.nodes))));}
 catch{templateSummary.textContent=tr("Browser storage is unavailable. Save a project file to keep your changes.");return false;}
 localTemplates=next;return true;
}
const removeTemplate=action("Delete local template","Trash",()=>{
 const template=matches[Number(templateChoice.value)];
 if(localTemplates.includes(template)&&storeTemplates(localTemplates.filter(item=>item!==template)))renderTemplates();
});
templateSearch.oninput=renderTemplates;categoryChoice.onchange=renderTemplates;templateChoice.onchange=showTemplate;
const exportTemplate=action("Download template file","Download",()=>{
 const template=matches[Number(templateChoice.value)];
 if(template)download(encodeProject("branch",template.name,template.nodes),"template.rpui","application/json");
});
const templateFile=document.createElement("input");templateFile.type="file";templateFile.accept=".rpui";templateFile.hidden=true;
const importTemplate=action("Import template file","Package",()=>templateFile.click());
templateFile.onchange=async()=>{
 const file=templateFile.files[0];templateFile.value="";
 if(!file)return;
 if(localTemplates.length>=maxTemplates){templateSummary.textContent=tr("The local template limit is 12.");return;}
 let data;
 try{if(file.size<=fileLimit&&file.name.toLowerCase().endsWith(".rpui"))data=decodeProject(await file.text());}catch{}
 if(data?.kind!=="branch"){templateSummary.textContent=tr("Choose a valid RoProfile branch file.");return;}
 if(storeTemplates([...localTemplates,data])){
  templateSearch.value="";categoryChoice.value="Local templates";renderTemplates();
  templateChoice.value=String(matches.length-1);showTemplate();
 }
};
templates.append(templateSearchLabel,categoryLabel,templateLabel,thumbnail,templateSummary,insertTemplate,saveTemplate,exportTemplate,importTemplate,removeTemplate,templateFile);
templates.className="ui-editor-templates";
const templatesDialog=document.createElement("dialog");
templatesDialog.className="rp-color-dialog ui-editor-templates-dialog";
templatesDialog.setAttribute("aria-label",tr("Object templates"));
templatesDialog.append(templatesTitle,templates,action("Close","Close",()=>templatesDialog.close()));
workbench.append(templatesDialog);
function openTemplates(){showPanel(templatesDialog,"templates",templateSearch);}
explorerTools.after(action("Object templates","EditorTemplates",openTemplates));renderTemplates();
remove.addEventListener("click",deleteObject);
function deleteObject(){
 if(!selected())return;
 const parent=selected().parent;
 for(const id of selection.size?selection:[active])nodes=removeNode(nodes,id);
 const remaining=new Set(nodes.map(node=>node.id));
 for(const flags of [hiddenInEditor,lockedInEditor])for(const id of flags)if(!remaining.has(id))flags.delete(id);
 select(remaining.has(parent)?parent:nodes[0]?.id??null);save();
}
function isLocked(id){
 for(let node=nodes.find(item=>item.id===id);node;node=nodes.find(item=>item.id===node.parent)){
  if(lockedInEditor.has(node.id))return true;
 }
 return false;
}
function copyBranches(){
 const candidates=selection.size?selection:new Set([active]);
 branchClipboard=nodes.filter(node=>{
  if(!candidates.has(node.id))return false;
  for(let id=node.parent;id!==null;id=nodes.find(item=>item.id===id)?.parent??null)if(candidates.has(id))return false;
  return true;
 }).map(node=>branchNodes(nodes,node.id).map(item=>({...item})));
}
function pasteBranches(){
 if(!branchClipboard.length)return;
 const node=selected(),parent=canContain(node?.kind)?node.id:node?.parent??null;
 let next=nodes,last;
 for(const branch of branchClipboard){
  const added=insertBranch(next,branch,parent);
  if(!added){projectStatus.textContent=tr("The layout can contain up to 40 elements.");return;}
  next=added.nodes;last=added.id;
 }
 nodes=next;select(last);save();
}
const contextMenu=document.createElement("div");
contextMenu.className="ui-editor-context";contextMenu.setAttribute("popover","manual");
workbench.append(contextMenu);
document.addEventListener("pointerdown",event=>{
 if(contextMenu.matches(":popover-open")&&!contextMenu.contains(event.target))contextMenu.hidePopover();
});
document.addEventListener("keydown",event=>{
 if(event.key!=="Escape"||!contextMenu.matches(":popover-open"))return;
 event.preventDefault();contextMenu.hidePopover();tree.querySelector(`[data-node="${active}"]`)?.focus();
});
function openTreeMenu(id,x,y){
 if(id!==active)select(id);
 const commands=[
  ["Insert object","Plus",openInsert],["Rename object","Edit",renameObject],["Copy branch","Copy",copyBranches],
  ["Paste branch","Package",pasteBranches],["Duplicate branch","Copy",duplicateObject],
  [hiddenInEditor.has(id)?"Show in editor":"Hide in editor","Eye",()=>togglePreviewFlag(hiddenInEditor)],
  [lockedInEditor.has(id)?"Unlock in editor":"Lock in editor","Lock",()=>togglePreviewFlag(lockedInEditor)],
  ["Delete selected element","Trash",deleteObject]
 ];
 contextMenu.replaceChildren(...commands.map(([label,image,run])=>{
  const button=action(label,image,()=>{
   contextMenu.hidePopover();run();
   if(!form.contains(document.activeElement))tree.querySelector(`[data-node="${active}"]`)?.focus();
  });
  if(run===pasteBranches)button.disabled=!branchClipboard.length;
  return button;
 }));
 if(!contextMenu.matches(":popover-open"))contextMenu.showPopover();
 const bounds=contextMenu.getBoundingClientRect();
 contextMenu.style.left=Math.max(4,Math.min(x,window.innerWidth-bounds.width-4))+"px";
 contextMenu.style.top=Math.max(4,Math.min(y,window.innerHeight-bounds.height-4))+"px";
 contextMenu.querySelector("button").focus();
 function togglePreviewFlag(flags){if(!flags.delete(id))flags.add(id);sync();}
}
tree.addEventListener("contextmenu",event=>{
 const row=event.target.closest("[data-node]");
 if(!row||!contextMenu.showPopover)return;
 event.preventDefault();openTreeMenu(Number(row.dataset.node),event.clientX,event.clientY);
});
tree.addEventListener("keydown",event=>{
 const row=event.target.closest("[data-node]");
 if(!row||!contextMenu.showPopover||!(event.key==="ContextMenu"||(event.shiftKey&&event.key==="F10")))return;
 event.preventDefault();
 const box=row.getBoundingClientRect();openTreeMenu(Number(row.dataset.node),box.left,box.bottom);
});
let dragNode=null,dropMarker=null,dragIds=[],expandTimer,scrollFrame,scrollDelta=0;
function clearDrop(){dropMarker?.removeAttribute("data-drop");dropMarker=null;}
function targetDrop(event){
 const button=event.target.closest(".ui-editor-tree-row")?.querySelector("[data-node]");
 if(!button)return {id:null,where:"inside",marker:tree};
 const rect=button.closest(".ui-editor-tree-row").getBoundingClientRect(),fraction=(event.clientY-rect.top)/rect.height;
 const id=Number(button.dataset.node),item=nodes.find(node=>node.id===id);
 const where=canContain(item?.kind)&&fraction>=.17&&fraction<=.83?"inside":fraction<.5?"before":"after";
 return {id,where,marker:button};
}
tree.addEventListener("dragstart",event=>{
 const item=event.target.closest("[data-node]");
 if(!item||search.value.trim()||isLocked(Number(item.dataset.node))){event.preventDefault();return;}
 dragNode=Number(item.dataset.node);
 dragIds=selection.has(dragNode)?[...selection].filter(id=>!isLocked(id)):[dragNode];
 event.dataTransfer.effectAllowed="move";event.dataTransfer.setData("text/plain",String(dragNode));
});
tree.addEventListener("dragover",event=>{
 if(dragNode===null)return;
 const {id,where,marker}=targetDrop(event);
 const pane=tree.scrollHeight>tree.clientHeight?tree:tree.closest(".ui-editor-panel");
 const bounds=pane.getBoundingClientRect();
 scrollDelta=event.clientY<bounds.top+30?-9:event.clientY>bounds.bottom-30?9:0;
 if(scrollDelta&&!scrollFrame){
  const tick=()=>{if(dragNode===null||!scrollDelta){scrollFrame=null;return;}pane.scrollTop+=scrollDelta;scrollFrame=requestAnimationFrame(tick);};
  scrollFrame=requestAnimationFrame(tick);
 }
 if(dropBranch(nodes,dragIds,id,where)===nodes){clearTimeout(expandTimer);clearDrop();return;}
 event.preventDefault();event.dataTransfer.dropEffect="move";
 if(dropMarker!==marker||marker.dataset.drop!==where){
  clearTimeout(expandTimer);clearDrop();dropMarker=marker;marker.dataset.drop=where;
  if(where==="inside"&&collapsed.has(id))expandTimer=setTimeout(()=>{collapsed.delete(id);renderTree();clearDrop();},550);
 }
});
tree.addEventListener("dragleave",event=>{if(!tree.contains(event.relatedTarget)){scrollDelta=0;clearTimeout(expandTimer);clearDrop();}});
tree.addEventListener("drop",event=>{
 if(dragNode===null)return;
 event.preventDefault();
 const {id,where}=targetDrop(event),moved=dragNode;
 nodes=dropBranch(nodes,dragIds,id,where,(node,parent)=>{
  const next=nodes.find(item=>item.id===parent);
  if(next&&nodeLayout(next)||!canPreserveDrop(node,parent))return node;
  const coordinate=id=>id===null?stage:stage.querySelector(`[data-node="${id}"]`);
  const old=coordinate(node.id)?.getBoundingClientRect(),box=coordinate(parent)?.getBoundingClientRect();
  if(!old?.width||!box?.width)return node;
  const zoom=stage.getBoundingClientRect().width/dimensions()[0];
  const [w,h]=logicalNodeSize(node,box.width/zoom,box.height/zoom);
  return {...node,x:clamp("x",(old.left-box.left)/zoom+node.anchorX*w-node.xScale*box.width/zoom),
   y:clamp("y",(old.top-box.top)/zoom+node.anchorY*h-node.yScale*box.height/zoom)};
 });
 stopDrag();select(moved,true);save();
});
function canPreserveDrop(node,parent){
 for(const start of [node.id,parent])for(let id=start;id!==null;){
  const item=nodes.find(candidate=>candidate.id===id);
  if(!item||item.rotation||item.uiScale!==1||item.kind==="ScrollingFrame"||paddingSides.some(side=>item["padding"+side]||item["padding"+side+"Scale"]))return false;
  id=item.parent;
 }
 return true;
}
function stopDrag(){dragNode=null;dragIds=[];scrollDelta=0;clearTimeout(expandTimer);clearDrop();}
document.addEventListener("dragend",stopDrag);
tree.addEventListener("dblclick",event=>{
 const row=event.target.closest("[data-node]");if(row){select(Number(row.dataset.node));renameObject();}
});
function editText(){
 if(!isText(selected()?.kind))return;
 const field=form.elements.text;field.focus();field.select();
}
workbench.addEventListener("keydown",event=>{
 if(event.defaultPrevented||event.target.closest("dialog,input,textarea,select,[contenteditable],.ui-editor-context"))return;
 const key=event.key.toLowerCase(),mod=event.ctrlKey||event.metaKey;
 if(event.altKey)return;
 const toolKey={v:"select",g:"move",s:"resize",r:"rotate"}[key];
 const run=mod&&key==="0"?fitView:mod&&event.shiftKey&&key==="s"?()=>saveProject.click():
  mod&&key==="a"?()=>{for(const node of nodes)selection.add(node.id);select(active??nodes[0]?.id??null,true);}:
  mod&&key==="x"&&selected()?()=>{copyBranches();deleteObject();}:
  !mod&&toolKey?()=>toolButtons.find(button=>button.dataset.tool===toolKey)?.click():
  !mod&&key==="escape"?()=>select(null):
  mod&&key==="z"?(event.shiftKey?()=>restoreHistory(future,history):()=>restoreHistory(history,future)):
  mod&&key==="y"?()=>restoreHistory(future,history):
  mod&&key==="s"?persist:mod&&key==="c"&&selected()&&window.getSelection()?.isCollapsed?copyBranches:mod&&key==="v"&&branchClipboard.length?pasteBranches:mod&&key==="d"?duplicateObject:key==="delete"?deleteObject:key==="f2"?renameObject:key==="f4"?editText:key==="f"?focusLayer:null;
 if(run){event.preventDefault();run();}
});
const keys=document.createElement("dialog"),keysTitle=document.createElement("h2"),keysHelp=document.createElement("p");
keys.className="ui-editor-shortcuts rp-color-dialog";keys.setAttribute("aria-label",tr("Desktop shortcuts"));keysTitle.textContent=tr("Desktop shortcuts");
keysHelp.textContent=tr("Desktop offers tree drag-and-drop and keyboard shortcuts. Delete removes a branch, F2 renames, F4 edits text, Ctrl+D duplicates, Ctrl+Z undoes, and Ctrl+Shift+Z redoes. Arrow keys move a focused layer; Shift increases the step and Alt temporarily disables snapping while dragging.")+" "+tr("In Explorer, Ctrl+Up and Ctrl+Down move focus. Home and End jump to the first and last layer.");
const textHelp=document.createElement("p");
textHelp.textContent=tr("Double-click text on the canvas to edit it. Convert to Scale applies to the selected branch.");
const viewHelp=document.createElement("p");
viewHelp.textContent=tr("F brings the selected layer into view. Ctrl+S saves to this browser.");
const treeHelp=document.createElement("p");treeHelp.textContent=tr("Ctrl-click or Shift-click selects multiple rows for deletion. Alt+Up and Alt+Down reorder a branch.");
const clipboardHelp=document.createElement("p");clipboardHelp.textContent=tr("Ctrl+C and Ctrl+V copy and paste branches. Right-click a row for editor visibility and locking.");
const canvasHelp=document.createElement("p");canvasHelp.textContent=tr("Ctrl + wheel zooms the canvas. Hold the middle mouse button to pan.");
keys.append(keysTitle,keysHelp,textHelp,viewHelp,treeHelp,clipboardHelp,canvasHelp,action("Close","Close",()=>keys.close()));
for(const [label,size] of [["Full HD","1920x1080"],["Laptop","1366x768"],["Console","1920x1080"],["Phone landscape","720x390"],["Custom viewport","custom"]])viewport.add(new Option(tr(label),size));
const [customWidthLabel,customWidth]=control("preview-width","Viewport width","number");
const [customHeightLabel,customHeight]=control("preview-height","Viewport height","number");
const customViewport=document.createElement("div");customViewport.className="ui-editor-custom-viewport";
for(const [input,value] of [[customWidth,800],[customHeight,450]]){
 Object.assign(input,{min:240,max:3840,step:1,value});
 input.addEventListener("change",()=>{[customWidth.value,customHeight.value]=dimensions();renderStage();});
}
customViewport.append(customWidthLabel,customHeightLabel);stage.parentElement.before(customViewport);customViewport.hidden=true;
viewport.addEventListener("change",()=>{customViewport.hidden=viewport.value!=="custom";renderStage();});

const canvasInfo=document.createElement("output");canvasInfo.className="ui-editor-coordinates";
stage.parentElement.after(canvasInfo);canvasInfo.style.visibility="hidden";
let lastClick=null;
stage.tabIndex=0;stage.addEventListener("scroll",placeGizmo,true);
function parentRotation(node){
 let angle=0;
 for(let parent=node.parent;parent!==null;){
  const item=nodes.find(candidate=>candidate.id===parent);
  if(!item)break;
  angle+=item.rotation;parent=item.parent;
 }
 return angle;
}
function layoutManaged(node){
 const parent=nodes.find(item=>item.id===node.parent);
 return Boolean(parent&&(nodeLayout(parent)||nodes.some(item=>item.id===parent.parent&&nodeLayout(item)?.kind==="UITableLayout")));
}
function dragSelection(node,handle){
 const ids=selection.size&&!handle?selection:new Set([node.id]);
 return nodes.filter(item=>{
  if(!ids.has(item.id)||isLocked(item.id))return false;
  for(let parent=item.parent;parent!==null;parent=nodes.find(candidate=>candidate.id===parent)?.parent??null)if(ids.has(parent))return false;
  return true;
 });
}
const guides=[document.createElement("span"),document.createElement("span")];
guides.forEach((guide,index)=>{guide.className="ui-editor-guide";guide.dataset.axis=index?"y":"x";guide.hidden=true;});
function snapTargets(layer,targets){
 const frame=stage.getBoundingClientRect(),box=layer.getBoundingClientRect(),ids=new Set(targets.map(node=>node.id));
 const ranges=[[],[]];
 function add(rect){
  for(const [i,start,width] of [[0,rect.left-frame.left,rect.width],[1,rect.top-frame.top,rect.height]])ranges[i].push(start,start+width/2,start+width);
 }
 add(frame);
 for(const sibling of layer.parentElement.children){
  if(sibling.dataset.node&&!ids.has(Number(sibling.dataset.node))&&sibling.getClientRects().length)add(sibling.getBoundingClientRect());
 }
 return {ranges,position:[box.left-frame.left,box.top-frame.top],size:[box.width,box.height]};
}
function applyGuides(delta,event){
 guides.forEach(guide=>{guide.hidden=true;});
 if(!drag.guides||event.altKey||!objectSnap.checked)return [false,false];
 return guides.map((guide,i)=>{
  const {ranges,position,size}=drag.guides;
  const side=drag.resize?.[i];
  if(side===0)return false;
  const edge=side>0?position[i]+size[i]:position[i];
  const match=nearestAlignment(edge,side?0:size[i],delta[i]/drag.scale,ranges[i],6);
  if(!match)return false;
  delta[i]+=match.correction*drag.scale;
  guide.style[i?"top":"left"]=match.target+"px";
  if(!guide.isConnected)stage.append(guide);
  guide.hidden=false;
  return true;
 });
}
stage.addEventListener("pointerdown",event=>{
 const gizmo=event.target.closest("[data-control-for]");
 const layer=gizmo?stage.querySelector(`[data-node="${gizmo.dataset.controlFor}"]`):event.target.closest("[data-node]");
 if(spacePan||editorTool==="pan"||previewMode||!layer||!event.isPrimary||event.button!==0||isLocked(Number(layer.dataset.node)))return;
 event.preventDefault();
 const id=Number(layer.dataset.node);
 const handle=event.target.closest(".ui-editor-resize");
 const resize=editorTool==="rotate"?null:handle;
 const rotation=editorTool==="rotate"||Boolean(event.target.closest(".ui-editor-rotate"));
 const box=layer.getBoundingClientRect(),center=[box.left+box.width/2,box.top+box.height/2];
 select(id,selection.has(id));stage.focus({preventScroll:true});
 if(editorTool==="select"||editorTool==="resize"&&!resize||layoutManaged(selected()))return;
 const node=selected(),targets=dragSelection(node,resize||rotation);
 const canSnapResize=!node.rotation&&!parentRotation(node)&&!node.aspectConstraint&&
  !node.sizeConstraint&&node.automaticSize==="None";
 drag={nodeId:id,mouse:event.pointerType==="mouse",moved:false,id:event.pointerId,x:event.clientX,y:event.clientY,
  resize:resize?.dataset.axes.split(",").map(Number),rotation:!!rotation,center,
  guides:!rotation&&(!resize||canSnapResize)?snapTargets(stage.querySelector(`[data-node="${id}"]`),targets):null,
  startAngle:Math.atan2(event.clientY-center[1],event.clientX-center[0]),
  targets:targets.map(item=>{
   const layer=stage.querySelector(`[data-node="${item.id}"]`),geometry=renderedGeometry.get(layer);
   return {item,before:{...item},layer,geometry,angle:parentRotation(item)};
  }).filter(target=>target.geometry),
  scale:dimensions()[0]/stage.getBoundingClientRect().width};
 stage.setPointerCapture(event.pointerId);
});
stage.addEventListener("pointermove",event=>{
 if(drag?.id!==event.pointerId)return;
 if(!drag.moved&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<3)return;
 drag.moved=true;
 const delta=[(event.clientX-drag.x)*drag.scale,(event.clientY-drag.y)*drag.scale];
 const aligned=applyGuides(delta,event);
 const snap=value=>snapping.checked&&!event.altKey?Math.round(value/step())*step():value;
 for(const {item,before,layer,geometry,angle} of drag.targets){
  const {parent,outer,padding,ancestorScale}=geometry;
  const [px,py]=rotateVector(delta.map(value=>value/ancestorScale),-angle);
  if(drag.rotation){
   const radians=Math.atan2(event.clientY-drag.center[1],event.clientX-drag.center[0])-drag.startAngle;
   const next=before.rotation+radians*180/Math.PI;
   item.rotation=wrappedRotation(event.shiftKey?Math.round(next/15)*15:next);
  }else if(drag.resize)Object.assign(item,resizeGeometry(before,parent,drag.resize,[px/item.uiScale,py/item.uiScale],(value,axis)=>aligned[axis]?value:snap(value)));
  else {
   item.x=clamp("x",aligned[0]?before.x+px:snap(before.x+px));item.y=clamp("y",aligned[1]?before.y+py:snap(before.y+py));
   if(layer){
    const [width,height]=geometry.size;
    layer.style.left=(padding[0]+item.x+item.xScale*parent[0]-width*item.anchorX)/outer[0]*100+"%";
    layer.style.top=(padding[2]+item.y+item.yScale*parent[1]-height*item.anchorY)/outer[1]*100+"%";
   }
  }
 }
 const node=selected();
 if(node){
  const [width,height]=logicalNodeSize(node,...parentSize(nodes,node.id,rootSize()));
  canvasInfo.textContent=`X ${node.x} · Y ${node.y} · ${Math.round(width)} × ${Math.round(height)} · ${node.rotation}°`;
  canvasInfo.style.visibility="visible";
 }
 if(drag.resize||drag.rotation){
  renderStage();
  guides.forEach((guide,index)=>{if(aligned[index])stage.append(guide);});
 }else placeGizmo();
});
for(const eventName of ["pointerup","pointercancel","lostpointercapture"]){
 stage.addEventListener(eventName,event=>{
  if(drag?.id!==event.pointerId)return;
  const click=event.type==="pointerup"&&drag.mouse&&!drag.moved&&!drag.resize&&!drag.rotation,id=drag.nodeId;
  drag=null;guides.forEach(guide=>{guide.hidden=true;});canvasInfo.style.visibility="hidden";syncFields();renderOutput();save();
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
let showRulers=false;
const rulerOverlay=document.createElement("div");rulerOverlay.className="ui-editor-rulers";rulerOverlay.setAttribute("aria-hidden","true");
let rulerKey="";
function updateRulers(width,height,zoom){
 if(previewMode||!showRulers){rulerOverlay.remove();return;}
 if(!rulerOverlay.isConnected)stage.append(rulerOverlay);
 const interval=[10,20,25,50,100,200,500,1000].find(value=>value*zoom>=45)??2000;
 const key=[width,height,interval].join("x");
 if(rulerKey===key)return;
 rulerKey=key;rulerOverlay.replaceChildren();
 for(const [axis,length] of [["x",width],["y",height]]){
  const ruler=document.createElement("div");ruler.dataset.axis=axis;
  for(let value=0;value<length;value+=interval){
   const mark=document.createElement("span");mark.textContent=value;
   mark.style[axis==="x"?"left":"top"]=100*value/length+"%";ruler.append(mark);
  }
  rulerOverlay.append(ruler);
 }
}
function toggleRulers(){
 showRulers=!showRulers;updateZoom();
}
function alignSelection(axis,edge){
 const chosen=nodes.filter(node=>selection.has(node.id)&&!isLocked(node.id));
 if(chosen.length<2||chosen.some(node=>node.parent!==chosen[0].parent||node.rotation!==0)){
  projectStatus.textContent=tr("Select two or more unrotated siblings to align.");
  return;
 }
 const parent=parentSize(nodes,chosen[0].id,rootSize());
 const targets=chosen.map(node=>{
  const size=logicalNodeSize(node,...parent)[axis],position=axis?node.y:node.x;
  const scale=axis?node.yScale:node.xScale,anchor=axis?node.anchorY:node.anchorX;
  return {node,position,value:position+scale*parent[axis]+(edge-anchor)*size};
 });
 const values=targets.map(item=>item.value);
 const target=edge===0?Math.min(...values):edge===1?Math.max(...values):(Math.min(...values)+Math.max(...values))/2;
 const key=axis?"y":"x";
 for(const {node,position,value} of targets)node[key]=clamp(key,position+target-value);
 sync();save();
}
function distributeSelection(axis){
 const chosen=nodes.filter(node=>selection.has(node.id)&&!isLocked(node.id));
 if(chosen.length<3||chosen.some(node=>node.parent!==chosen[0].parent||node.rotation)){
  projectStatus.textContent=tr("Select three or more unrotated siblings to distribute.");return;
 }
 const parent=parentSize(nodes,chosen[0].id,rootSize()),key=axis?"y":"x";
 const entries=chosen.map(node=>{
  const size=logicalNodeSize(node,...parent)[axis];
  const start=node[key]+node[axis?"yScale":"xScale"]*parent[axis]-node[axis?"anchorY":"anchorX"]*size;
  return {node,size,start};
 }).sort((a,b)=>a.start-b.start);
 const first=entries[0],last=entries.at(-1);
 const gap=(last.start+last.size-first.start-entries.reduce((sum,item)=>sum+item.size,0))/(entries.length-1);
 let cursor=first.start+first.size+gap;
 for(const {node,size,start} of entries.slice(1,-1)){
  node[key]=clamp(key,node[key]+cursor-start);cursor+=size+gap;
 }
 sync();save();
}
function updateZoom(){
 const [width,height]=dimensions();
 const availableWidth=canvasViewport.clientWidth-12,availableHeight=canvasViewport.clientHeight-12;
 const fit=Math.min(2,Math.max(.01,Math.min(availableWidth/width,availableHeight/height)));
 const effective=zoom??fit;
 stage.style.width=Math.round(width*effective)+"px";
 zoomBadge.textContent=Math.round(effective*100)+"%";
 canvasViewport.classList.toggle("is-fit",zoom===null);
 updateRulers(width,height,effective);
}
function zoomBy(delta){
 const current=Number(zoomBadge.textContent.replace("%",""))/100||1;
 zoom=Math.min(2,Math.max(.1,Math.round((current+delta)*100)/100));updateZoom();placeGizmo();
}
canvasViewport.addEventListener("wheel",event=>{
 if(!event.ctrlKey||event.deltaY===0)return;
 event.preventDefault();
 const before=stage.getBoundingClientRect(),x=(event.clientX-before.left)/before.width,y=(event.clientY-before.top)/before.height;
 zoomBy(event.deltaY<0?.1:-.1);
 const after=stage.getBoundingClientRect();
 canvasViewport.scrollLeft+=after.left+x*after.width-event.clientX;
 canvasViewport.scrollTop+=after.top+y*after.height-event.clientY;
},{passive:false});
let pan,spacePan=false;
workbench.addEventListener("keydown",event=>{
 if(event.code!=="Space"||event.target!==stage)return;
 event.preventDefault();spacePan=true;
});
window.addEventListener("keyup",event=>{if(event.code==="Space")spacePan=false;});
window.addEventListener("blur",()=>{spacePan=false;});
canvasViewport.addEventListener("pointerdown",event=>{
 if(event.button!==1&&!(event.button===0&&(spacePan||editorTool==="pan")))return;
 event.preventDefault();
 pan={x:event.clientX,y:event.clientY,left:canvasViewport.scrollLeft,top:canvasViewport.scrollTop};
 canvasViewport.setPointerCapture(event.pointerId);
 canvasViewport.classList.add("is-panning");
});
canvasViewport.addEventListener("pointermove",event=>{
 if(!pan||!canvasViewport.hasPointerCapture(event.pointerId))return;
 canvasViewport.scrollLeft=pan.left+pan.x-event.clientX;
 canvasViewport.scrollTop=pan.top+pan.y-event.clientY;
});
canvasViewport.addEventListener("lostpointercapture",()=>{pan=null;canvasViewport.classList.remove("is-panning");});
function fitView(){zoom=null;canvasViewport.scrollTop=canvasViewport.scrollLeft=0;updateZoom();placeGizmo();}
function focusLayer(){
 const item=stage.querySelector(`[data-node="${active}"]`);
 if(!item)return;
 item.scrollIntoView({block:"nearest",inline:"nearest"});stage.focus({preventScroll:true});
}
const previewButton=action("Preview mode","Eye",()=>{
 previewMode=!previewMode;previewButton.setAttribute("aria-pressed",String(previewMode));
 stage.classList.toggle("is-preview",previewMode);renderStage();
});
previewButton.setAttribute("aria-pressed","false");
toolbar.append(previewButton);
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
 const keysByCommand={"Undo":"Ctrl+Z","Redo":"Ctrl+Y","Rename object":"F2","Duplicate branch":"Ctrl+D",
  "Delete selected element":"Del","Fit view":"Ctrl+0","Save project file":"Ctrl+Shift+S"};
 for(const button of body.querySelectorAll("button")){
  const label=button.textContent.trim();
  const shortcut=Object.entries(keysByCommand).find(([name])=>tr(name)===label)?.[1];
  if(!shortcut)continue;
  button.setAttribute("aria-label",label);
  const hint=document.createElement("kbd");hint.textContent=shortcut;hint.setAttribute("aria-hidden","true");button.append(hint);
 }
 details.append(summary,body);menus.append(details);
 function positionMenu(){
  if(!details.open)return;
  const anchor=summary.getBoundingClientRect();
  body.style.setProperty("--menu-shift","0px");
  body.style.setProperty("--menu-height","min(65dvh,480px)");
  const panel=body.getBoundingClientRect();
  const below=innerHeight-anchor.bottom-8,above=anchor.top-8;
  const openAbove=panel.height>below&&above>below;
  body.classList.toggle("opens-above",openAbove);
  body.style.setProperty("--menu-height",Math.max(32,Math.min(480,openAbove?above:below))+"px");
  body.style.setProperty("--menu-shift",Math.min(0,innerWidth-panel.right-8)+"px");
 }
 details.addEventListener("toggle",()=>{
  if(!details.open)return;
  for(const peer of menus.children)if(peer!==details)peer.open=false;
  positionMenu();
 });
 window.addEventListener("resize",positionMenu);
 body.addEventListener("click",event=>{if(event.target.closest("button"))details.open=false;});
 details.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&details.open){
   event.preventDefault();event.stopPropagation();details.open=false;summary.focus();return;
  }
  if(!["ArrowDown","ArrowUp","Home","End"].includes(event.key))return;
  event.preventDefault();event.stopPropagation();details.open=true;
  const items=[...body.querySelectorAll("button:not(:disabled)")];
  const current=items.indexOf(document.activeElement);
  const index=event.key==="Home"?0:event.key==="End"?items.length-1:
   current<0?(event.key==="ArrowDown"?0:items.length-1):(current+(event.key==="ArrowDown"?1:-1)+items.length)%items.length;
  items[index]?.focus();
 });
}
const togglePanel=key=>{arrangement[key]=!arrangement[key];placePanels();};
menu("File",[newButton,["Rename project","Edit",()=>{projectTools.hidden=false;projectName.focus();}],importButton,saveProject,saveBranch,xmlModel,branchLua,["Export Luau","Code",()=>lua.click()],deleteButton]);
menu("Edit",[["Undo","ArrowLeft",()=>undo.click()],["Redo","ArrowRight",()=>redo.click()],["Rename object","Edit",renameObject],["Duplicate branch","Copy",duplicateObject],["Align left","Grid",()=>alignSelection(0,0)],["Center horizontally","Grid",()=>alignSelection(0,.5)],["Align right","Grid",()=>alignSelection(0,1)],["Align top","Grid",()=>alignSelection(1,0)],["Center vertically","Grid",()=>alignSelection(1,.5)],["Align bottom","Grid",()=>alignSelection(1,1)],["Distribute horizontally","Grid",()=>distributeSelection(0)],["Distribute vertically","Grid",()=>distributeSelection(1)],["Delete selected element","Trash",deleteObject]]);
menu("Insert",[["Object templates","EditorTemplates",openTemplates],["Insert object","Plus",openInsert],["Roblox Toolbox","Image",openImageToolbox]]);
menu("View",[["Fullscreen","Monitor",()=>fullscreen.click()],["Preview mode","Eye",()=>previewButton.click()],["Toggle rulers","Grid",toggleRulers],["Show grid","Grid",()=>toggleCheckbox(grid)],["Snap to grid","Grid",()=>toggleCheckbox(snapping)],
 ["Expand all","Layers",()=>{collapsed.clear();renderTree();}],
 ["Collapse all","Layers",()=>{nodes.forEach(node=>collapsed.add(node.id));renderTree();}],
 ["Expand selected branch","Layers",()=>{if(selected())for(const node of branchNodes(nodes,active))collapsed.delete(node.id);select(active,true);}],
 ["UI Explorer","Layers",()=>togglePanel("hideExplorer")],["Properties","Settings",()=>togglePanel("hideProperties")],
 ["Zoom in","Plus",()=>zoomBy(.1)],["Zoom out","Minus",()=>zoomBy(-.1)],["Fit view","Monitor",fitView],
 ["Reset layout","Refresh",()=>{arrangement={...defaults};placePanels();fitView();}],["Desktop shortcuts","Help",()=>showPanel(keys,"shortcuts")]]);
menu("Help",[["Desktop shortcuts","Help",()=>showPanel(keys,"shortcuts")]]);
const footer=document.createElement("div"),state=document.createElement("p");footer.className="ui-editor-footer";state.setAttribute("role","status");
footer.append(state,action("Open project or branch","Package",()=>importButton.click()),action("Save project file","Download",()=>saveProject.click()),lua);
lua.classList.replace("button-outline","button-primary");
workbench.append(footer,projectStatus,keys);
projectTools.hidden=true;
function compactAction(button){
 const label=button.textContent.trim();
 button.setAttribute("aria-label",label);button.dataset.caption=label;
 button.classList.add("ui-editor-icon-action");
 for(const part of [...button.childNodes])if(part.nodeType===Node.TEXT_NODE)part.remove();
}
for(const button of [zoomIn,zoomOut,fit,undo,redo,previewButton,insertQuick])compactAction(button);
function toolbarGroup(...controls){
 const group=document.createElement("div");group.className="ui-editor-toolbar-group";group.append(...controls);return group;
}
let editorTool="move";
const toolButtons=[["select","Select tool","EditorSelect"],["move","Move tool","EditorMove"],["resize","Resize tool","EditorResize"],["rotate","Rotate tool","EditorRotate"],["pan","Pan canvas","EditorPan"]].map(([tool,label,iconName])=>{
 const button=action(label,iconName,()=>{
  editorTool=tool;stage.dataset.tool=tool;
  for(const item of toolButtons)item.setAttribute("aria-pressed",String(item.dataset.tool===tool));
 });
 button.dataset.tool=tool;button.setAttribute("aria-pressed",String(tool===editorTool));compactAction(button);button.dataset.caption+=" · "+({select:"V",move:"G",resize:"S",rotate:"R",pan:"Space + Drag"}[tool]??"");return button;
});
function toggleCheckbox(field){
 field.checked=!field.checked;
 field.dispatchEvent(new Event("change",{bubbles:true}));
}
function toggleToolbar(label,image,field){
 const button=action(label,image,()=>toggleCheckbox(field));
 const sync=()=>button.setAttribute("aria-pressed",String(field.checked));
 field.addEventListener("change",sync);sync();compactAction(button);return button;
}
const gridSettings=document.createElement("dialog");
gridSettings.className="rp-color-dialog";gridSettings.setAttribute("aria-label",tr("Grid settings"));
const gridTitle=document.createElement("h2");gridTitle.textContent=tr("Grid settings");
gridSettings.append(gridTitle,sizeLabel,action("Close","Close",()=>gridSettings.close()));workbench.append(gridSettings);
const configureGrid=action("Grid settings","Settings",()=>showPanel(gridSettings,"grid",gridSize));compactAction(configureGrid);
toolbar.replaceChildren(toolbarGroup(...toolButtons),toolbarGroup(
 toggleToolbar("Show grid","Grid",grid),toggleToolbar("Snap to grid","Maximize",snapping),
 toggleToolbar("Snap to objects","EditorSnap",objectSnap),configureGrid),
 toolbarGroup(zoomOut,zoomBadge,zoomIn,fit),toolbarGroup(undo,redo),toolbarGroup(previewButton,action("Responsive UI Toolkit","EditorResponsive",()=>showPanel(toolkitDialog,"responsive"))),toolbarGroup(fullscreen));
fullscreen.classList.add("ui-editor-icon-action");
fullscreen.setAttribute("aria-label",fullscreen.textContent.trim());
const fontDialog=document.createElement("dialog");fontDialog.className="rp-color-dialog ui-editor-font-dialog";
fontDialog.setAttribute("aria-label",tr("Font picker"));
const fontTitle=document.createElement("h2");fontTitle.textContent=tr("Font picker");
const [fontQueryLabel,fontQuery]=control("font-query","Search fonts","search");
const fontList=document.createElement("div");fontList.className="ui-editor-font-list";
const fontSample=document.createElement("p");fontSample.className="ui-editor-font-sample";
function showFontSample(value){
 const node=selected();
 if(!node)return;
 fontSample.textContent=node.text||node.placeholder||"Aa Bb 0123";
 fontSample.style.fontFamily=fontPreview({...node,fontFamily:value});
 fontSample.style.fontWeight=(fontWeights.indexOf(node.fontWeight)+1)*100;
 fontSample.style.fontStyle=node.fontStyle.toLowerCase();
}
const fontHistoryKey="roprofile.ui-editor.font-history.v1";
let fontHistory={favorite:[],recent:[]};
try{
 const data=JSON.parse(localStorage.getItem(fontHistoryKey));
 for(const key of ["favorite","recent"])if(Array.isArray(data?.[key]))fontHistory[key]=data[key].filter(v=>Object.hasOwn(fontFamilies,v)).slice(0,40);
}catch{}
const [fontCategoryLabel,fontCategory]=control("font-category","Font category","select",["All fonts","Browser preview","Roblox export only","Favorite fonts","Recent fonts"]);
function saveFontHistory(){try{localStorage.setItem(fontHistoryKey,JSON.stringify(fontHistory));}catch{}}
const fontObserver=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries)if(isIntersecting){
  target.style.fontFamily=fontPreview({...selected(),fontFamily:target.dataset.font,fontWeight:"Regular",fontStyle:"Normal"});
  fontObserver.unobserve(target);
 }
},{root:fontList});
function showFonts(){
 const query=fontQuery.value.trim().toLowerCase(),category=fontCategory.value;
 fontObserver.disconnect();
 const options=Array.from(fontFamilyInput.options).filter(option=>{
  const files=fontFamilies[option.value]?.files.length;
  return option.text.toLowerCase().includes(query)&&(
   category==="All fonts"||category==="Browser preview"&&files||category==="Roblox export only"&&option.value&&!files||
   category==="Favorite fonts"&&fontHistory.favorite.includes(option.value)||category==="Recent fonts"&&fontHistory.recent.includes(option.value));
 });
 if(category==="Recent fonts")options.sort((a,b)=>fontHistory.recent.indexOf(a.value)-fontHistory.recent.indexOf(b.value));
 fontList.replaceChildren(...options.map(option=>{
  const row=document.createElement("div");row.className="ui-editor-font-row";
  const button=action(option.text,"Message",()=>{
   if(option.value){fontHistory.recent=[option.value,...fontHistory.recent.filter(value=>value!==option.value)].slice(0,12);saveFontHistory();}
   fontFamilyInput.value=option.value;fontFamilyInput.dispatchEvent(new Event("input",{bubbles:true}));fontDialog.close();
  });
  button.dataset.font=option.value;
  button.setAttribute("aria-pressed",String(option.value===fontFamilyInput.value));
  button.onpointerenter=button.onfocus=()=>showFontSample(option.value);
  if(fontFamilies[option.value]?.files.length)fontObserver.observe(button);
  row.append(button);
  if(option.value){
   const favorite=action("Favorite fonts","Star",()=>{
    const index=fontHistory.favorite.indexOf(option.value);
    if(index<0)fontHistory.favorite.push(option.value);else fontHistory.favorite.splice(index,1);
    saveFontHistory();
    if(category==="Favorite fonts")showFonts();else favorite.setAttribute("aria-pressed",String(index<0));
   });
   favorite.setAttribute("aria-pressed",String(fontHistory.favorite.includes(option.value)));
   compactAction(favorite);row.append(favorite);
  }
  return row;
 }));
}
fontCategory.onchange=showFonts;
fontQuery.oninput=showFonts;
const browseFonts=action("Font picker","Message",()=>{fontQuery.value="";showFonts();showFontSample(fontFamilyInput.value);showPanel(fontDialog,"fonts",fontQuery);});
fontFaceSection.append(browseFonts);
fontDialog.append(fontTitle,fontQueryLabel,fontCategoryLabel,fontSample,fontList,action("Close","Close",()=>fontDialog.close()));workbench.append(fontDialog);
const screenDialog=document.createElement("dialog");screenDialog.className="rp-color-dialog ui-editor-screen-dialog";
screenDialog.setAttribute("aria-label","ScreenGui");
const screenTitle=document.createElement("h2");screenTitle.textContent="ScreenGui";
const screenFields=Object.entries(screenGuiDefaults).map(([name,value])=>control(name,name,screenGuiEnums[name]?"select":typeof value==="boolean"?"checkbox":"number",screenGuiEnums[name]));
function openScreenSettings(){
 const screen=projects[current].screen??screenGuiDefaults;
 for(const [,field] of screenFields){
  if(field.type==="checkbox")field.checked=screen[field.name];else field.value=screen[field.name];
 }
 showPanel(screenDialog,"screen");
}
const saveScreen=action("Apply settings","Check",()=>{
 const screen=restoreScreenGui(Object.fromEntries(screenFields.map(([,field])=>[field.name,field.type==="checkbox"?field.checked:field.type==="number"?field.valueAsNumber:field.value])));
 if(!screen){screenFields.find(([,field])=>field.type==="number")[1].focus();return;}
 projects[current].screen=screen;persist();renderOutput();renderStage();screenDialog.close();
});
const screenHelp=document.createElement("p");screenHelp.className="st-help";
screenHelp.textContent=tr("Safe-area boundaries are estimates. Verify them in Roblox Studio.");
screenDialog.append(screenTitle,screenHelp,...screenFields.map(([label])=>label),saveScreen,action("Close","Close",()=>screenDialog.close()));workbench.append(screenDialog);
function renderStatus(){
 const count=1+nodes.reduce((n,node)=>n+1+Number(node.radius>0&&node.kind!=="ScrollingFrame")+Number(node.stroke>0)+Number(objectGradient(node)||strokeGradient(node))+Number(node.aspectConstraint)+Number(node.sizeConstraint)+Number(node.textConstraint)+Number(Boolean(nodeLayout(node))),0);
 state.textContent=count+" "+tr("instances")+" · "+tr(saved?"Project saved":"Project in memory");
}
placePanels(false);
const viewportObserver=new ResizeObserver(()=>{updateZoom();placeGizmo();});viewportObserver.observe(canvasViewport);
renderProjects();sync();updateHistoryButtons();persist();
