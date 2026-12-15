import {copyLinkedEditorData} from "./studio-editor-linked-copy.mjs?v=1";
import {createLuauSource} from "./studio-editor-source.mjs?v=1";
import {interactiveDemo} from "./studio-editor-interactive-demo.mjs?v=1";
import {createLogicPanel} from "./studio-editor-logic-panel.mjs?v=5";
import {createInteractivePreview} from "./studio-editor-interactive.mjs?v=1";
import {reconcileLogic,validateLogic} from "./studio-editor-logic.mjs?v=1";
import {createTimeline} from "./studio-editor-timeline.mjs?v=6";
import {animationFields,animationOptions,animationProperties,animationValues,normalizeAnimations,sampleAnimation} from "./studio-editor-animation.mjs?v=3";
import {editorWorkspaceActivity,recordEditorActivity} from "./editor-activity.mjs?v=1";
import {openLayoutSettings} from "./studio-editor-layout-settings.mjs?v=5";
import {createEditorNotices} from "./studio-editor-notices.mjs?v=4";
import {createEditorControls} from "./studio-editor-controls.mjs?v=1";
import {bindAssetDrag,createAssetLibrary,loadEditorLibrary,packagedImage} from "./studio-editor-library.mjs?v=6";
import {parseImageAsset,thumbnailLoader,readAssetCatalog,imageApiOrigin} from "./studio-editor-images.mjs?v=3";
import {layoutSchemas,nodeLayout,layoutBoxes} from "./studio-editor-layouts.mjs?v=5";
import {exportRbxmx,importRbxmx} from "./studio-editor-rbxmx.mjs?v=19";
import {resizeGeometry,rotateVector,wrappedRotation,nearestAlignment,screenPreviewRegions} from "./studio-editor-geometry.mjs?v=18";
import {createSequenceEditor,reverseSequence} from "./studio-editor-sequence.mjs?v=17";
import {builtinTemplates} from "./studio-editor-templates.mjs?v=18";
import {createColorPicker} from "./studio-editor-color.mjs?v=5";
import {fontFamilies} from "./studio-editor-fonts.mjs?v=1";
import {projectLimit,fileLimit,paletteLimit,normalizePalette,projectLuau,encodeProject,decodeProject,encodeLuauProject,decodeLuauProject,branchNodes,insertBranch,dropBranch,parentSize,scaleNode} from "./studio-editor-projects.mjs?v=22";
import {tr as translate} from "./locales.mjs?v=2.4.80";
import {scrollEnums,scrollImages,navigationLinks,remapNavigation,automaticSizes,paddingInsets,paddedSize,paddingSides,flexModes,lineAlignments,screenGuiDefaults,screenGuiEnums,restoreScreenGui,bounds,clamp,exportLayout,limit,instanceLimit,capacityError,makeNode,removeNode,restoreNodes,isScript,scriptSourceLimit,moveInto,duplicateBranch,kinds,fonts,fontWeights,logicalNodeSize,gradientStops,gradientSequences,hasObjectGradient,canContain,isText,isImage,isComponent,componentSchemas,makeComponent,normalizeComponent,canParent,migrateComponents,projectGui,modifierFields,guiCount} from "./studio-editor-core.mjs?v=24";

const $=selector=>document.querySelector(selector);
const editorLocale=location.pathname.startsWith("/ru/")?"ru":location.pathname.startsWith("/uk/")?"uk":"en";
const tr=label=>{
 const localized=translate(editorLocale,label);
 return localized===label?label.replace(/^UI editor /,""):localized;
};
const legacyKey="roprofile.ui-editor.v1",legacyProjectsKey="roprofile.ui-editor.projects.v1",key="roprofile.ui-editor.projects.v2";
const stage=$("#ui-editor-stage"),tree=$("#ui-editor-tree"),form=$("#ui-editor-inspector");
const output=$("#ui-editor-code"),status=$("#ui-editor-status"),empty=$("#ui-editor-empty");
const remove=$("#ui-editor-delete"),viewport=$("#ui-editor-viewport"),nest=$("#ui-editor-nest");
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
const {action,control,compactAction}=createEditorControls({tr,addIcon});
function section(label,specs,host=form){
 const group=document.createElement("details"),heading=document.createElement("summary"),grid=document.createElement("div");
 heading.textContent=tr(label==="Gradient"?"UI editor Gradient":label);addIcon(heading,({Object:"Layers",Transform:"Grid","Layer appearance":"Eye",Typography:"Message",Image:"Image",Scrolling:"List",FontFace:"Message",Gradient:"Grid","Canvas group":"Layers",Behavior:"Settings","Size constraints":"Grid","Text size constraints":"Message","Text input":"Message","Spacing and scale":"EditorPadding","Flex item":"EditorMove","Automatic sizing":"Maximize","Layout component":"List"})[label]??"Layers");grid.className="ui-editor-fields";
 const inputs=specs.map(spec=>{const [label,input]=control(...spec);grid.append(label);return input;});
 if(["Gradient","Spacing and scale","Flex item","Size constraints","Text size constraints"].includes(label))group.hidden=true;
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
const [typography]=section("Typography", [["font","Font","select",fonts],["horizontal","Horizontal alignment","select",["Left","Center","Right"]],["vertical","Vertical alignment","select",["Top","Center","Bottom"]],["textTransparency","Text transparency","number"],["wrapped","Wrap text","checkbox"],["textScaled","Scale text","checkbox"],["textStrokeColor","TextStrokeColor3","color"],["textStrokeTransparency","TextStrokeTransparency","number"],["maxVisibleGraphemes","MaxVisibleGraphemes","number"],["richText","RichText","checkbox"],["lineHeight","LineHeight","number"],["textDirection","TextDirection","select",["Auto","LeftToRight","RightToLeft"]],["textTruncate","TextTruncate","select",["None","AtEnd","SplitWord"]]]);
const [buttonSettings]=section("Button behavior",[["autoButtonColor","AutoButtonColor","checkbox"],["modal","Modal","checkbox"]]);
const [textBoxSettings,[placeholder]]=section("Text input",[["placeholder","Placeholder text","text"],["placeholderColor","Placeholder color","color"],["clearText","Clear on focus","checkbox"],["multiLine","Multiline","checkbox"],["textEditable","Text editable","checkbox"]]);
placeholder.maxLength=120;
const [imageSettings,[image]]=section("Image", [["image","Image asset ID","text"],["hoverImage","HoverImage","text"],["pressedImage","PressedImage","text"],["imageTransparency","Image transparency","number"],["imageColor","Image tint","color"],["scaleType","Scale type","select",["Stretch","Slice","Tile","Fit","Crop"]],["resampleMode","ResampleMode","select",["Default","Pixelated"]],["rectOffsetX","ImageRectOffset X","number"],["rectOffsetY","ImageRectOffset Y","number"],["rectSizeX","ImageRectSize X","number"],["rectSizeY","ImageRectSize Y","number"],["sliceLeft","SliceCenter Min X","number"],["sliceTop","SliceCenter Min Y","number"],["sliceRight","SliceCenter Max X","number"],["sliceBottom","SliceCenter Max Y","number"],["tileOffsetX","TileSize X Offset","number"],["tileOffsetY","TileSize Y Offset","number"],["tileScaleX","TileSize X Scale","number"],["tileScaleY","TileSize Y Scale","number"],["sliceScale","SliceScale","number"]]);
image.inputMode="numeric";image.maxLength=18;
const [scrollSettings]=section("Scrolling", [["scrollingEnabled","ScrollingEnabled","checkbox"],["canvasWidth","CanvasSize.X.Offset","number"],["canvasHeight","Canvas height","number"],["canvasScaleX","CanvasSize.X.Scale","number"],["canvasScaleY","CanvasSize.Y.Scale","number"],["canvasPositionX","CanvasPosition.X","number"],["canvasPositionY","CanvasPosition.Y","number"],["automaticCanvasSize","AutomaticCanvasSize","select",automaticSizes],["scrollDirection","ScrollingDirection","select",["X","Y","XY"]],["scrollBarThickness","ScrollBarThickness","number"],["scrollBarColor","ScrollBarImageColor3","color"],["scrollBarTransparency","ScrollBarImageTransparency","number"],
 ...scrollEnums.map(([name,key,,values])=>[key,name,"select",values]),
 ...scrollImages.map(([name,key])=>[key,name,"text"])]);
const [videoSettings]=section("Video", [["video","Video asset ID","text"],["looped","Looped","checkbox"]]);
const [groupSettings]=section("Canvas group",[["groupColor","Group tint","color"],["groupTransparency","Group transparency","number"]]);
section("Behavior",[["interactable","Interactable","checkbox"],["selectable","Selectable","checkbox"],["selectionOrder","Selection order","number"],["layoutOrder","Layout order","number"],["borderMode","Border mode","select",["Outline","Middle","Inset"]]]);
section("Selection navigation",navigationLinks.map(key=>[key,key,"select"]));
const listNotice=document.createElement("p");listNotice.className="st-help";listNotice.textContent=tr("Position is controlled by the parent layout.");
transformSection.before(listNotice);
const pageIndex=new Map();
section("Automatic sizing",[["automaticSize","Automatic size","select",automaticSizes]]);
for(const field of form.querySelectorAll("[name]"))if(modifierFields.has(field.name))field.closest("label")?.remove();
const fields=[...form.querySelectorAll("[name]")].filter(field=>field!==parentChoice);
const toolbar=document.createElement("div");toolbar.className="ui-editor-toolbar";workbench.prepend(toolbar);
const [gridLabel,grid]=control("grid","Show grid","checkbox");
const [snapLabel,snapping]=control("snap","Snap to grid","checkbox");
const [objectSnapLabel,objectSnap]=control("object-snap","Snap to objects","checkbox");
const [sizeLabel,gridSize]=control("size","Grid size (px)","number");
Object.assign(gridSize,{min:4,max:128,step:1});
const fullscreen=document.createElement("button");fullscreen.type="button";fullscreen.className="button button-outline ui-editor-fullscreen ui-editor-icon-action";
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
 const caption=document.createElement("span");caption.className="ui-editor-action-label";caption.textContent=tr(on?"Exit":"Fullscreen");fullscreen.replaceChildren(caption);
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
 if(event.key==="Escape"&&!event.defaultPrevented&&workbench.classList.contains("is-expanded")){workbench.classList.remove("is-expanded");updateFullscreen();fullscreen.focus();}
});
updateFullscreen();
const collapsed=new Set();
let previewMode=false,interactivePreview=null;
const grips=[[1,1,"se"],[0,1,"s"],[-1,1,"sw"],[-1,0,"w"],[-1,-1,"nw"],[0,-1,"n"],[1,-1,"ne"],[1,0,"e"]];
const sample=[
 makeNode(1,"Frame",null),
 {...makeNode(2,"TextLabel",1),x:20,y:20,width:280,text:"Hello Roblox",color:"#233557"},
 {...makeNode(3,"TextButton",1),x:20,y:84,text:"Play"},
];
const databaseKey=key+".indexed";
function localDatabase(){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open("roprofile-ui-editor",1);
  request.onupgradeneeded=()=>request.result.createObjectStore("workspace");
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(Error("Database blocked"));
  request.onsuccess=()=>resolve(request.result);
 });
}
async function databaseSnapshot(value){
 const database=await localDatabase();
 try{
  return await new Promise((resolve,reject)=>{
   const writing=value!==undefined;
   const transaction=database.transaction("workspace",writing?"readwrite":"readonly");
   const store=transaction.objectStore("workspace");
   const request=writing?store.put(value,key):store.get(key);
   transaction.oncomplete=()=>resolve(request.result);
   transaction.onabort=()=>reject(transaction.error);
  });
 }finally{database.close();}
}
let indexedWorkspace=false,storageReadFailed=false;
let projects=[],current=0;
try{
 indexedWorkspace=localStorage.getItem(databaseKey)==="1";
 let snapshot;
 if(indexedWorkspace){
  try{snapshot=await databaseSnapshot();if(typeof snapshot!=="string")throw Error("Missing workspace");}
  catch{storageReadFailed=true;}
 }
 const data=JSON.parse(snapshot??localStorage.getItem(key)??localStorage.getItem(legacyProjectsKey));
 if(Array.isArray(data?.projects)&&data.projects.length<=projectLimit){
  projects=data.projects.flatMap(project=>{
   const nodes=restoreNodes(project.nodes);
   return nodes&&typeof project.name==="string"&&project.name.trim()&&project.name.length<=80?[{name:project.name,nodes:migrateComponents(nodes),palette:normalizePalette(project.palette)??[],screen:restoreScreenGui(project.screen)??undefined,animations:normalizeAnimations(project.animations??[],nodes)??[],procedures:validateLogic(project.procedures??[],nodes,project.animations??[])?project.procedures:[]}]:[];
  });
  if(Number.isInteger(data.current)&&data.current>=0&&data.current<projects.length)current=data.current;
 }
}catch{}
if(!projects.length){
 let previous;
 try{previous=restoreNodes(JSON.parse(localStorage.getItem(legacyKey)));}catch{}
 projects=[{name:tr("Untitled project"),nodes:migrateComponents(previous??sample)}];
}
let nodes=projects[current].nodes,active=nodes[0]?.id??null,drag=null;
const selection=new Set(),hiddenInEditor=new Set(),lockedInEditor=new Set();
let branchClipboard=[],branchClipboardLinks,branchClipboardProject;
let selectionAnchor=null;
const selected=()=>nodes.find(node=>node.id===active);
const dimensions=()=>viewport.value==="custom"?[customWidth.valueAsNumber,customHeight.valueAsNumber].map((value,index)=>
 Number.isFinite(value)?Math.min(3840,Math.max(240,Math.round(value))):[800,450][index]):viewport.value.split("x").map(Number);
const currentScreen=()=>projects[current].screen??screenGuiDefaults;
const rootSize=()=>paddedSize(rootContainer(nodes.filter(node=>node.parent===null&&isComponent(node.kind))),...screenPreviewRegions(...dimensions(),currentScreen().ScreenInsets).layout.slice(2));
const animationClips=()=>projects[current].animations??[];
const logicProcedures=()=>projects[current].procedures??[];
const historySnapshot=()=>JSON.stringify({nodes,animations:animationClips(),procedures:logicProcedures()});
let previous=historySnapshot();
const history=[],future=[];
let saveFailed=false;
let saved=false,saveRevision=0,queuedSnapshot=null,writing=false;
async function flushWorkspace(){
 if(writing)return;
 writing=true;
 try{
  while(queuedSnapshot){
   const {snapshot,revision}=queuedSnapshot;
   queuedSnapshot=null;
   try{
    await databaseSnapshot(snapshot);
    localStorage.setItem(databaseKey,"1");
    indexedWorkspace=true;
    if(revision===saveRevision)saved=true;
   }catch(error){
    if(revision===saveRevision)saveFailed=true;
    if(revision===saveRevision)projectStatus.textContent=tr(error?.name==="QuotaExceededError"?
     "Not enough browser storage. Download a project file to keep your changes.":
     "Browser storage is unavailable. Save a project file to keep your changes.");
   }
   renderStatus();
  }
 }finally{writing=false;}
}
function persist(){
 projects[current].nodes=nodes;
 const revision=++saveRevision;
 const snapshot=JSON.stringify({projects,current});
 saved=false;saveFailed=false;
 if(storageReadFailed){
  projectStatus.textContent=tr("Stored projects could not be loaded. Changes are in memory.");
  renderStatus();return;
 }
 if(!indexedWorkspace&&!writing&&snapshot.length<1_000_000){
  try{localStorage.setItem(key,snapshot);saved=true;}catch{}
 }
 if(!saved){queuedSnapshot={snapshot,revision};void flushWorkspace();}
 renderStatus();
}
function save(){
 const ids=new Set(nodes.map(node=>node.id));
 projects[current].animations=animationClips().map(clip=>({...clip,tracks:clip.tracks.filter(track=>ids.has(track.target))}));
 projects[current].procedures=reconcileLogic(logicProcedures(),nodes,animationClips());
 const snapshot=historySnapshot();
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
 if(picker.dialog.open)picker.dismiss();
 if(gradientDialog.open)gradientDialog.close();
 to.push(historySnapshot());
 previous=from.pop();
 const snapshot=JSON.parse(previous);nodes=snapshot.nodes;projects[current].animations=snapshot.animations;projects[current].procedures=snapshot.procedures;selection.clear();
 animationEditor.stop();animationEditor.refresh();
 if(editedScript()){draftSource=editedScript().props.Source;if(scriptDialog.open)showSourceTab(scriptTab);}
 if(logicPanel.dialog.open)logicPanel.render();
 if(!selected())active=nodes[0]?.id??null;
 sync();persist();updateHistoryButtons();
}
const projectTools=document.createElement("section"),projectStatus=document.createElement("p");
projectTools.className="ui-editor-panel ui-projects";
projectStatus.setAttribute("role","status");projectStatus.className="st-help";
const [projectLabel,projectChoice]=control("project","Project","select");
const [projectNameLabel,projectName]=control("project-name","Project name","text");projectName.maxLength=80;
const projectActions=document.createElement("div");projectActions.className="ui-project-actions";
const newButton=action("New project","Plus",()=>{if(addProject(tr("Untitled project"),[]))recordEditorActivity("created");projectTools.hidden=false;projectName.focus();});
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
  renderedParents.get(item.id)??parentSize(projectGui(nodes),item.id,rootSize()),scope,unit));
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
const conversionButtons=[];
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
  const [width,height]=renderedGeometry.get(layer)?.size??logicalNodeSize(node,...parentSize(projectGui(nodes),node.id,rootSize()));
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
const centerSelected=()=>{
 const node=selected();if(!node||layoutManaged(node))return;
 Object.assign(node,{x:0,y:0,xScale:.5,yScale:.5,anchorX:.5,anchorY:.5});sync();save();
};
const centerInParent=action("Center in parent","Grid",centerSelected);
toolkit.append(anchors,centerInParent);
scopeChoice.addEventListener("change",syncToolkitControls);

for(const [scope,title] of [["position","Position"],["size","Size"]]){
 const row=document.createElement("fieldset"),caption=document.createElement("legend");
 caption.textContent=tr(title);
 const buttons=[["scale","To Scale"],["offset","To Offset"]].map(([unit,label])=>action(label,"Grid",()=>convertGeometry(scope,unit,conversionScope())));
 conversionButtons.push(...buttons);
 row.append(caption,...buttons);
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
const geometryActions=responsiveActions.map(([label,values])=>action(label,"Grid",()=>responsiveEdit(values)));
toolkit.append(...geometryActions);
toolkit.append(action("Scale text in selection","Message",()=>{
 const node=selected();if(!node||isComponent(node.kind))return;
 const scope=conversionScope(),ids=new Set((scope==="project"?nodes:scope?branchNodes(nodes,node.id):[node]).map(item=>item.id));
 nodes=nodes.map(item=>ids.has(item.id)&&isText(item.kind)?{...item,textScaled:true}:item);
 sync();save();
}));
const newTextConstraint=action("Add text size constraint","Message",()=>{
 const node=selected();if(!isText(node?.kind))return;
 node.textScaled=true;appendObject("UITextSizeConstraint",node.id);
});
const addAspect=action("Add aspect ratio constraint","Grid",()=>{
 const node=selected();if(!node)return;
 const layer=stage.querySelector(`[data-node="${node.id}"]`);
 const [width,height]=renderedGeometry.get(layer)?.size??logicalNodeSize(node,...parentSize(projectGui(nodes),node.id,rootSize()));
 appendObject("UIAspectRatioConstraint",node.id,{AspectRatio:clamp("ratio",width/height)});
});
const addSizeConstraint=action("Add size constraint","Grid",()=>{
 const node=selected();if(!node)return;
 appendObject("UISizeConstraint",node.id);
});
const selectionToolkitControls=[...anchorGrid.children,keepAnchor,centerInParent,...geometryActions,addAspect,addSizeConstraint];
toolkit.append(addAspect,addSizeConstraint,newTextConstraint);
const diagnostics=document.createElement("div");diagnostics.className="ui-editor-diagnostics";diagnostics.setAttribute("aria-live","polite");
toolkit.append(action("Responsive UI check","Monitor",runDiagnostics),diagnostics);
function runDiagnostics(){
 diagnostics.replaceChildren();
 for(const [label,screenWidth,screenHeight] of [["Current",...dimensions()],["Desktop",1920,1080],["Tablet",820,1180],["Phone",390,844],["Phone landscape",874,401]]){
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
  heading.textContent=tr(label)+" · "+screenWidth+" × "+screenHeight+" · "+issues.length;result.append(heading);
  if(!issues.length){
   const message=document.createElement("p");message.textContent=tr("No issues in the basic checks.");result.append(message);
  }
  for(const [node,label,other] of issues)result.append(action(node.name+" · "+tr(label)+(other?" · "+other:""),"Monitor",()=>{select(node.id);focusLayer();}));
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
 link.href=url;link.download="roprofile-"+suffix;link.click();recordEditorActivity(suffix.split(".").at(-1));setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const saveProject=action("Save project file","Download",()=>download(encodeProject("project",projects[current].name,nodes,projects[current].palette,projects[current].screen,2,animationClips(),logicProcedures()),"project.rpui","application/json"));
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
 if(!flushScript())return;
 if(scriptDialog.open&&workspaceMode!=="code")scriptDialog.close();
 scriptTarget=undefined;
 if(logicPanel.dialog.open&&workspaceMode!=="logic")logicPanel.dialog.close();
 interactivePreview?.dispose();interactivePreview=null;
 current=index;nodes=projects[index].nodes;selection.clear();selectionAnchor=null;hiddenInEditor.clear();lockedInEditor.clear();active=nodes[0]?.id??null;
 animationEditor.stop();animationEditor.refresh();
 previous=historySnapshot();history.length=future.length=0;collapsed.clear();restoreTreeState();search.value="";
 renderProjects();sync();updateHistoryButtons();
 if(workspaceMode==="logic")logicPanel.select();
 if(workspaceMode==="code"){
  const script=nodes.find(node=>isScript(node.kind));
  if(script)openScriptEditor(script.id);else{showSourceTab("generated");refreshScriptFiles();}
 }
 if(previewMode)startInteractivePreview();
}
function usageMessage(error){
 const [message,...numbers]=error;
 return tr(message)+(numbers.length?": "+numbers.map(value=>value.toLocaleString(editorLocale)).join(" / "):"");
}
function addProject(title,content,palette=[],screen,animations=[],procedures=[]){
 const migrated=migrateComponents(content);
 const failure=capacityError(migrated)??(projects.length>=projectLimit?["Local project limit exceeded",projects.length+1,projectLimit]:null);
 if(failure){projectStatus.textContent=usageMessage(failure);return false;}
 projects.push({name:title,nodes:migrated,palette,screen,animations,procedures});openProject(projects.length-1);persist();return true;
}
projectChoice.onchange=()=>{openProject(Number(projectChoice.value));persist();};
function commitProjectName(value){
 const label=value.trim();
 if(!label||label===projects[current].name)return;
 projects[current].name=label;renderProjects();persist();
}
projectName.onchange=()=>{projectTools.hidden=true;commitProjectName(projectName.value);projectName.value=projects[current].name;};
projectName.addEventListener("keydown",event=>{
 if(event.key==="Escape"){event.preventDefault();event.stopPropagation();projectName.value=projects[current].name;projectTools.hidden=true;}
 if(event.key==="Enter"){event.preventDefault();projectName.onchange();}
});
openFile.onchange=async()=>{
 const file=openFile.files[0];openFile.value="";
 if(!file)return;
 let data,failure;
 const report=error=>{failure=error;};
 try{
  const name=file.name.toLowerCase();
  if(file.size<=fileLimit){
   if(name.endsWith(".rpui"))data=decodeProject(await file.text(),report);
   else if(name.endsWith(".luau"))data=decodeLuauProject(await file.text(),report);
   else if(name.endsWith(".rbxmx")){
    const model=importRbxmx(await file.text(),{objects:true,report});
    if(model){
     if(model.omitted.length){projectStatus.textContent=tr("Unsupported Roblox object classes")+" · "+model.omitted.join(", ");return;}
     if(addProject(file.name.slice(0,-6).slice(0,80)||tr("Untitled project"),model.nodes,[],model.screen,model.animations,model.procedures))
      {recordEditorActivity("imported");projectStatus.textContent=tr("Roblox model imported.");}
     return;
    }
   }
  }
 }catch{}
 if(!data){projectStatus.textContent=usageMessage(failure??(file.size>fileLimit?["File size limit exceeded (bytes)",file.size,fileLimit]:["Damaged or unrecognized project file"]));return;}
 if(data.kind==="project"){if(addProject(data.name,data.nodes,data.palette,data.screen,data.animations,data.procedures))recordEditorActivity("imported");return;}
 const parent=nest.checked&&canContain(selected()?.kind)?active:null;
 const branch=migrateComponents(data.nodes);
 const result=insertBranch(nodes,branch,parent);
 if(!result){projectStatus.textContent=usageMessage(capacityError(nodes,branch)??["Cannot insert branch here"]);return;}
 nodes=result.nodes;search.value="";select(result.id);save();recordEditorActivity("imported");
};
const xmlModel=action("Download Roblox model","Download",()=>download(exportRbxmx(nodes,projects[current].screen,animationClips(),logicProcedures()),"ui.rbxmx","application/xml"));
const branchLua=action("Download branch Luau","Code",()=>{
 const node=selected();if(node)download(exportLayout(branchNodes(nodes,node.id)),"branch.luau","text/plain");
});
const lua=action("Download Luau","Download",()=>download(encodeLuauProject(projects[current].name,nodes,projects[current].palette,projects[current].screen,animationClips(),logicProcedures()),"ui.luau","text/plain"));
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
search.placeholder=tr("Search objects");
for(const button of [rename,duplicate])compactAction(button);
tree.before(searchLabel,treeFeedback);
$(".ui-editor-layers h2").append(explorerTools);
search.addEventListener("input",renderTree);
function renameObject(){
 const node=selected();
 if(!node)return;
 openRenameDialog("Rename object","Name",node.name,value=>{
  const next=value.trim();
  if(!next||next===node.name)return;
  node.name=next;sync();save();
 });
}
function linkedEditorData(){return {animations:animationClips(),procedures:logicProcedures()};}
function applyLinkedCopy(result,source,sameProject){
 const links=copyLinkedEditorData({source,ids:result.ids,destination:linkedEditorData(),nodes:result.nodes,sameProject});
 if(!links){projectStatus.textContent=tr("The copy exceeds animation or procedure limits.");return false;}
 nodes=result.nodes;
 projects[current].animations=links.animations;projects[current].procedures=links.procedures;
 return links;
}
function duplicateObject(){
 const result=duplicateBranch(nodes,active);
 if(!result){treeFeedback.textContent=usageMessage(capacityError(nodes,branchNodes(nodes,active))??["Cannot insert branch here"]);return;}
 if(!applyLinkedCopy(result,linkedEditorData(),true))return;
 search.value="";
 select(result.id);
 tree.querySelector(`[data-node="${active}"]`)?.focus();
 save();
}
rename.onclick=renameObject;duplicate.onclick=duplicateObject;
const modifierIcons={LocalScript:"Code",ModuleScript:"Package",UICorner:"EditorResponsive",UIStroke:"EditorStroke",UIGradient:"Image",UIScale:"EditorResize",
 UIFlexItem:"EditorMove",UIPadding:"EditorPadding",UIAspectRatioConstraint:"Monitor",UISizeConstraint:"Maximize",UITextSizeConstraint:"Message"};
const classIcon=kind=>objectIcons[kind]??modifierIcons[kind]??"List";
function treeStorageKey(){return "roprofile.ui-editor.tree."+current;}
function storeTreeState(){
 try{
  if(editorPrefs.branches)localStorage.setItem(treeStorageKey(),JSON.stringify([...collapsed]));
  else localStorage.removeItem(treeStorageKey());
 }catch{}
}
function restoreTreeState(){
 if(!editorPrefs.branches)return;
 try{
  const restored=JSON.parse(localStorage.getItem(treeStorageKey()));
  if(Array.isArray(restored))for(const node of nodes)if(restored.includes(node.id))collapsed.add(node.id);
 }catch{}
}
let treeStructure=null;
function renderTree(){
 syncToolkitControls();
 const query=search.value.trim().toLocaleLowerCase(),matches=new Set(),visible=new Set();
 if(query)for(const node of [...nodes].reverse()){
  if([node.name,node.kind].some(text=>text.toLocaleLowerCase().includes(query))){matches.add(node.id);visible.add(node.id);}
  if(visible.has(node.id))visible.add(node.parent);
 }
 rename.disabled=duplicate.disabled=!selected();
 treeFeedback.textContent=query?(matches.size?Intl.NumberFormat(editorLocale).format(matches.size)+" · "+tr("Matching objects"):tr("No matching objects.")):"";
 const children=new Map();
 for(const node of nodes){
  if(query&&!visible.has(node.id))continue;
  if(!children.has(node.parent))children.set(node.parent,[]);
  children.get(node.parent).push(node);
 }
 const structure=JSON.stringify([query,[...collapsed],nodes.map(({id,parent,kind,name,visible})=>[id,parent,kind,name,visible,hiddenInEditor.has(id),lockedInEditor.has(id)])]);
 if(structure===treeStructure){
  for(const button of tree.querySelectorAll("[data-node]")){
   const id=Number(button.dataset.node);
   button.setAttribute("aria-pressed",String(id===active||selection.has(id)));
  }
  return;
 }
 treeStructure=structure;
 const oldScroll=tree.scrollTop;
 const focused=tree.contains(document.activeElement)?document.activeElement:null;
 const focusedRow=focused?.closest(".ui-editor-tree-row")?.querySelector("[data-node]")?.dataset.node;
 tree.replaceChildren();
 const starter=document.createElement("div");starter.className="ui-editor-starter";
 starter.textContent="StarterGui";addIcon(starter,"EditorStarterGui");tree.append(starter);
 const root=document.createElement("button");root.type="button";root.className="ui-editor-tree-root button button-outline";root.onclick=openScreenSettings;
 root.textContent="ScreenGui";addIcon(root,"Monitor");tree.append(root);
 tree.tabIndex=0;
 tree.setAttribute("aria-label",tr("UI Explorer"));
 function append(parent,depth,ancestry=[]){
  const siblings=children.get(parent)??[];
  for(const [index,node] of siblings.entries()){
   const row=document.createElement("div"),button=document.createElement("button");
   row.className="ui-editor-tree-row";
   row.style.setProperty("--tree-depth",depth);row.dataset.depth=depth;
   const continuation=index<siblings.length-1;
   for(const [column,ongoing] of [...ancestry,continuation].entries()){
    if(column>=9)break;
    if(!ongoing&&column!==ancestry.length)continue;
    const line=document.createElement("span");line.className="ui-editor-tree-line";
    if(column===ancestry.length)line.classList.add("is-elbow");
    if(!ongoing)line.classList.add("is-last");
    line.style.setProperty("--line-depth",column+1);row.append(line);
   }
   button.type="button";button.className="button button-outline";button.dataset.node=String(node.id);
   button.setAttribute("aria-pressed",String(node.id===active||selection.has(node.id)));
   const title=document.createElement("span"),kind=document.createElement("small");
   title.textContent=node.name;kind.textContent=node.kind;kind.setAttribute("aria-hidden","true");
   const caption=document.createElement("span");
   caption.className="ui-editor-layer-caption";caption.append(title,kind);
   button.append(icon(classIcon(node.kind)),caption);button.draggable=!query;
   if(isComponent(node.kind))row.dataset.component="true";
   if(node.visible===false||hiddenInEditor.has(node.id)){
    if(hiddenInEditor.has(node.id))button.append(icon("Eye"));
    row.classList.add("is-hidden-layer");
   }
   if(lockedInEditor.has(node.id))button.append(icon("Lock"));

   if(!query&&children.has(node.id)){
    const toggle=document.createElement("button");
    toggle.type="button";toggle.className="button button-outline";toggle.dataset.toggle=String(node.id);
    toggle.setAttribute("aria-expanded",String(!collapsed.has(node.id)));
    toggle.setAttribute("aria-label",tr("Toggle children")+" · "+node.name);
    toggle.append(icon(collapsed.has(node.id)?"ChevronRight":"ChevronDown"));row.append(toggle);
   }else{
    const spacer=document.createElement("span");spacer.className="ui-tree-toggle-space";row.append(spacer);
   }
   row.append(button);
   if(!isComponent(node.kind)){
    const visible=action(node.visible?"Hide object":"Show object","Eye",()=>{
     node.visible=!node.visible;sync();save();
    });
    compactAction(visible);visible.classList.add("ui-editor-row-visibility");
    visible.dataset.visible=String(node.visible);row.append(visible);
   }
   if(canInsertChild(node.kind)){
    const plus=action("Insert child object","Plus",event=>{event.stopPropagation();openInsert(node.id);});
    compactAction(plus);plus.classList.add("ui-editor-row-insert");row.append(plus);
   }
   tree.append(row);
   if(query||!collapsed.has(node.id)){
    append(node.id,depth+1,[...ancestry,continuation]);
   }
  }
 }
 append(null,2);
 tree.scrollTop=oldScroll;
 if(focusedRow){
  const row=tree.querySelector(`[data-node="${focusedRow}"]`);
  const selector=["[data-toggle]",".ui-editor-row-insert",".ui-editor-row-visibility"].find(item=>focused.matches(item));
  const control=selector?row?.parentElement.querySelector(selector):row;
  (control??row??tree).focus({preventScroll:true});
 }
 if(!query)storeTreeState();
 empty.hidden=nodes.length>0;
 saveBranch.disabled=!selected();
 for(const button of anchorGrid.children)button.setAttribute("aria-pressed",String(button.dataset.anchor===selected()?.anchorX+","+selected()?.anchorY));
}
function syncToolkitControls(){
 const node=selected(),hasGui=Boolean(node&&!isComponent(node.kind));
 for(const control of selectionToolkitControls)control.disabled=!hasGui;
 for(const control of [scale,...conversionButtons])control.disabled=!hasGui&&conversionScope()!=="project";
 newTextConstraint.disabled=!isText(node?.kind);
}
const loadedFonts=new Map();
function fontPreview(node){
 const record=fontFamilies[node.fontFamily];
 if(!record?.files.length)return node.font==="Code"?"monospace":node.font==="Arial"?"Arial,sans-serif":"system-ui";
 const italic=node.fontStyle==="Italic",weight=(fontWeights.indexOf(node.fontWeight)+1)*100;
 const variant=node.fontWeight;
 const candidates=record.files.filter(path=>/italic/i.test(path)===italic);
 const files=candidates.length?candidates:record.files;
 const staticWeight=path=>{
  const filename=path.split("/").at(-1).replace(/[^a-z]/gi,"").toLowerCase();
  const name=[...fontWeights].sort((a,b)=>b.length-a.length).find(value=>filename.includes(value.toLowerCase()));
  return name?(fontWeights.indexOf(name)+1)*100:400;
 };
 const file=files.find(path=>path.includes("[wght]"))??
  files.find(path=>new RegExp("-"+variant+"(?:Italic)?\\.","i").test(path))??
  files.reduce((best,path)=>Math.abs(staticWeight(path)-weight)<Math.abs(staticWeight(best)-weight)?path:best);
 if(!loadedFonts.has(file)){
  const key="RoProfilePreview"+loadedFonts.size;
  const face=new FontFace(key,`url("/assets/fonts/${encodeURI(file)}")`,{weight:file.includes("[wght]")?"100 900":String(staticWeight(file))});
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
function strokeGradient(node){return node.strokeEnabled&&node.stroke>0&&(node.strokePaint?.gradient||node.gradient&&node.gradientTarget==="stroke");}
function objectGradient(node){return node.gradient&&node.gradientTarget==="object"&&hasObjectGradient(node.kind);}
const renderedGeometry=new WeakMap();
function placeSelectionOutlines(){
 stage.querySelector(".ui-editor-selection-outlines")?.remove();
 if(previewMode)return;
 const host=document.createElement("div");
 host.className="ui-editor-selection-outlines";host.setAttribute("aria-hidden","true");
 const canvas=stage.getBoundingClientRect(),zoom=canvas.width/dimensions()[0];
 const byId=new Map(nodes.map(item=>[item.id,item]));
 for(const layer of stage.querySelectorAll(".ui-editor-layer.is-selected")){
  const geometry=renderedGeometry.get(layer);
  if(!geometry||!layer.getClientRects().length)continue;
  const node=byId.get(Number(layer.dataset.node)),box=layer.getBoundingClientRect();
  const [width,height]=geometry.size.map(value=>value*geometry.ownScale*geometry.ancestorScale*zoom);
  const mark=document.createElement("span");
  mark.classList.toggle("is-primary",node.id===active);
  Object.assign(mark.style,{left:box.left+box.width/2-canvas.left+"px",top:box.top+box.height/2-canvas.top+"px",
   width:width+"px",height:height+"px",transform:`translate(-50%,-50%) rotate(${parentRotation(node)+node.rotation}deg)`});
  host.append(mark);
 }
 stage.append(host);
}
function placeAnchorIndicator(node,layer){
 stage.querySelector(".ui-editor-anchor-marker")?.remove();
 if(!editorPrefs.anchorIndicator||previewMode||!node||!layer?.getClientRects().length)return;
 const canvas=stage.getBoundingClientRect();
 const probe=document.createElement("span");
 Object.assign(probe.style,{position:"absolute",left:node.anchorX*100+"%",top:node.anchorY*100+"%",width:"0",height:"0",pointerEvents:"none"});
 layer.append(probe);
 const {left,top}=probe.getBoundingClientRect();
 probe.remove();
 const marker=document.createElement("span");
 marker.className="ui-editor-anchor-marker";marker.setAttribute("aria-hidden","true");
 marker.style.left=left-canvas.left-stage.clientLeft+"px";
 marker.style.top=top-canvas.top-stage.clientTop+"px";
 stage.append(marker);
}
function placeMeasurements(node,layer){
 stage.querySelector(".ui-editor-measurements")?.remove();
 if(previewMode||!node||!layer?.getClientRects().length)return;
 if(!editorPrefs.dimensionsOverlay&&!editorPrefs.distanceIndicators)return;
 const geometry=renderedGeometry.get(layer),canvas=stage.getBoundingClientRect(),box=layer.getBoundingClientRect();
 const zoom=canvas.width/dimensions()[0];
 if(!geometry||!zoom)return;
 const host=document.createElement("div");host.className="ui-editor-measurements";host.setAttribute("aria-hidden","true");
 const position=(element,x,y)=>Object.assign(element.style,{left:x-canvas.left+"px",top:y-canvas.top+"px"});
 const cx=box.left+box.width/2,cy=box.top+box.height/2;
 if(editorPrefs.dimensionsOverlay){
  const label=document.createElement("span");
  label.className="ui-editor-measure-size";
  label.textContent=geometry.size.map(Math.round).join(" × ");
  position(label,cx,box.bottom+8);host.append(label);
 }
 if(editorPrefs.distanceIndicators){
  const parent=layer.parentElement.getBoundingClientRect();
  for(const [axis,x,y,length] of [
   ["x",parent.left,cy,box.left-parent.left],["x",box.right,cy,parent.right-box.right],
   ["y",cx,parent.top,box.top-parent.top],["y",cx,box.bottom,parent.bottom-box.bottom]
  ]){
   if(length<20)continue;
   const line=document.createElement("span"),label=document.createElement("span");
   line.className="ui-editor-measure-distance";line.dataset.axis=axis;
   position(line,x,y);line.style[axis==="x"?"width":"height"]=length+"px";
   label.textContent=Math.round(length/zoom);line.append(label);host.append(line);
  }
 }
 stage.append(host);
}
function placeGizmo(){
 placeSelectionOutlines();
 const node=drag?.targets.find(target=>target.item.id===active)?.item??(animationEditor.autoKey?posedNodes().find(item=>item.id===active):selected()),layer=stage.querySelector(`[data-node="${active}"]`);
 placeAnchorIndicator(node,layer);
 placeMeasurements(node,layer);
 let gizmo=stage.querySelector(".ui-editor-gizmo");
 if(previewMode||!node||layoutManaged(node)||!layer?.getClientRects().length||isLocked(node.id)){gizmo?.remove();return;}
 const groupItems=groupTargets(node),guis=projectGui(nodes);
 const group=groupBounds(groupItems);
 const box=group??layer.getBoundingClientRect(),canvas=stage.getBoundingClientRect();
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
 gizmo.classList.toggle("group-cannot-resize",Boolean(group&&!canResizeGroup(groupItems,guis)));
 const scale=canvas.width/dimensions()[0];
 const geometry=renderedGeometry.get(layer);
 const [width,height]=geometry.size.map(value=>value*geometry.ancestorScale*(guis.find(item=>item.id===node.id)?.uiScale??1));
 Object.assign(gizmo.style,{left:box.left+box.width/2-canvas.left+"px",top:box.top+box.height/2-canvas.top+"px",
  width:(group?.width??width*scale)+"px",height:(group?.height??height*scale)+"px",transform:`translate(-50%,-50%) rotate(${group?0:parentRotation(node)+node.rotation}deg)`});
}
let animationPose=null;
let workspaceMode="design";
let timelineDocked=localStorage.getItem("roprofile.timeline.docked")!=="false";
const timelineHeight=Number(localStorage.getItem("roprofile.timeline.height"))||320;
workbench.style.setProperty("--timeline-height",timelineHeight+"px");
function setTimelineDocked(value){
 timelineDocked=value;
 animationEditor.dialog.classList.toggle("is-docked",value);
 try{localStorage.setItem("roprofile.timeline.docked"+(workspaceMode==="animation"?".animation":""),String(value));}catch{}
 requestAnimationFrame(()=>{renderStage();placeGizmo();});
}
function posedNodes(){return animationPose?sampleAnimation(nodes,animationPose.clip,animationPose.time):nodes;}

const animationEditor=createTimeline({tr,action,control,getClips:animationClips,getNodes:()=>nodes,
 commit(clips){projects[current].animations=clips;renderOutput();save();},
 undo:()=>restoreHistory(history,future),redo:()=>restoreHistory(future,history),
 setDocked:setTimelineDocked,selectObject:id=>select(id,false,true),
 preview(clip,time){animationPose=clip?{clip,time}:null;renderStage();syncFields();}

});
workbench.append(animationEditor.dialog);
function openAnimationEditor(){
 animationEditor.refresh();
 const suffix=workspaceMode==="animation"?".animation":"";
 try{
  timelineDocked=localStorage.getItem("roprofile.timeline.docked"+suffix)!=="false";
  workbench.style.setProperty("--timeline-height",(Number(localStorage.getItem("roprofile.timeline.height"+suffix))||320)+"px");
 }catch{}
 setTimelineDocked(timelineDocked);
 showPanel(animationEditor.dialog,"animation");
}
const scriptDialog=document.createElement("dialog"),scriptTitle=document.createElement("h2");
scriptDialog.className="rp-color-dialog ui-editor-script-dialog";
scriptDialog.setAttribute("aria-label",tr("Script Editor"));
scriptTitle.textContent=tr("Script Editor");
const scriptMessage=document.createElement("p");scriptMessage.setAttribute("role","status");
let scriptTarget,scriptTab="source",draftSource="";
const editedScript=()=>scriptTarget?.project===projects[current]?nodes.find(node=>node.id===scriptTarget.id&&isScript(node.kind)):null;
const sourceEditor=createLuauSource({tr,action,limit:scriptSourceLimit,onEdit(value){if(scriptTab==="source")draftSource=value;}});
const sourceField=sourceEditor.editor;
function flushScript(){
 const node=editedScript();
 if(!node||node.props.Source===draftSource)return true;
 const updated=normalizeComponent({...node,props:{...node.props,Source:draftSource}});
 if(!updated){scriptMessage.textContent=tr("Invalid Luau source text.");return false;}
 node.props=updated.props;save();return true;
}
const manualTab=action("Luau source","Edit",()=>showSourceTab("source"));
const generatedTab=action("Generated Luau","Code",()=>showSourceTab("generated"));
const logicTab=action("Visual Logic Editor","Code",()=>{
 const node=editedScript();if(node?.kind==="LocalScript"&&flushScript())openLogicEditor(node.id);
});
const openScriptTabs=document.createElement("nav");openScriptTabs.className="ui-workspace-script-files";
const scriptFiles=new WeakMap();
function refreshScriptFiles(){
 const project=projects[current],opened=scriptFiles.get(project)??new Set();
 openScriptTabs.replaceChildren();
 for(const id of opened){
  const node=nodes.find(item=>item.id===id&&isScript(item.kind));
  if(!node){opened.delete(id);continue;}
  const tab=action(node.name,"Code",()=>openScriptEditor(id));
  tab.setAttribute("aria-pressed",String(editedScript()?.id===id));
  const close=action("Close script tab","Close",()=>{
   const current=editedScript()?.id===id;
   if(current&&!flushScript())return;
   opened.delete(id);
   if(current){
    const next=[...opened].at(-1);
    if(next!==undefined){openScriptEditor(next);return;}
    scriptTarget=undefined;showSourceTab("generated");
   }
   refreshScriptFiles();
  });
  compactAction(close);
  const item=document.createElement("span");item.append(tab,close);openScriptTabs.append(item);
 }
}
const scriptTabs=document.createElement("nav");
scriptTabs.className="ui-script-tabs";scriptTabs.append(manualTab,generatedTab,logicTab);
function showSourceTab(tab){
 if(!flushScript())return;
 scriptTab=tab;
 manualTab.setAttribute("aria-pressed",String(tab==="source"));generatedTab.setAttribute("aria-pressed",String(tab==="generated"));
 const node=editedScript();
 manualTab.disabled=!node;
 sourceEditor.setText(tab==="source"?draftSource:projectLuau(nodes,projects[current].screen,animationClips(),logicProcedures()),tab!=="source");
 logicTab.hidden=node?.kind!=="LocalScript";
}
function openScriptEditor(id){
 const node=nodes.find(node=>node.id===id&&isScript(node.kind));if(!node||!flushScript())return;
 if(scriptDialog.open&&workspaceMode!=="code")scriptDialog.close();
 if(!scriptFiles.has(projects[current]))scriptFiles.set(projects[current],new Set());
 scriptFiles.get(projects[current]).add(id);
 scriptTarget={project:projects[current],id};draftSource=node.props.Source;
 scriptTitle.textContent=tr("Script Editor")+" · "+node.name;
 scriptMessage.textContent="";
 showSourceTab("source");refreshScriptFiles();
 if(!scriptDialog.open)showPanel(scriptDialog,"script-editor",sourceField);
}
sourceField.addEventListener("blur",flushScript);
scriptDialog.addEventListener("close",flushScript);
window.addEventListener("pagehide",flushScript);
scriptDialog.addEventListener("keydown",event=>{
 if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="s"){
  event.preventDefault();event.stopPropagation();if(flushScript())scriptMessage.textContent=tr("Saved");
 }
});
scriptDialog.append(scriptTitle,openScriptTabs,scriptTabs,sourceEditor.root,scriptMessage,
 action("Copy Luau source","Copy",async()=>{
  try{await navigator.clipboard.writeText(sourceField.value);scriptMessage.textContent=tr("Copied!");}
  catch{sourceField.focus();sourceField.select();}
 }),
 action("Save script","Check",()=>{if(flushScript())scriptMessage.textContent=tr("Saved");}),
 action("Download Luau source","Download",()=>{if(editedScript())download(sourceField.value,"script.luau","text/plain");}),
 action("Close","Close",()=>{if(flushScript())scriptDialog.close();}));
workbench.append(scriptDialog);
const logicPanel=createLogicPanel({tr,action,getNodes:()=>nodes,getAnimations:animationClips,getProcedures:logicProcedures,sourceFor:()=>projectLuau(nodes,projects[current].screen,animationClips(),logicProcedures()),
 commit(procedures){projects[current].procedures=procedures;save();renderOutput();}
});
workbench.append(logicPanel.dialog);
function openLogicEditor(owner,object){
 if(logicPanel.dialog.open&&workspaceMode!=="logic")logicPanel.dialog.close();
 logicPanel.select(owner,object);
 if(logicPanel.dialog.open)return;
 showPanel(logicPanel.dialog,"visual-logic");
}
function startInteractivePreview(){
 interactivePreview?.dispose();
 interactivePreview=createInteractivePreview({nodes,procedures:logicProcedures(),animations:animationClips(),redraw:renderStage});
 interactivePreview.emit("start");
}
let restoringPreviewFocus=false;
const previewEvents={click:"activated",pointerdown:"mouseDown",pointerup:"mouseUp",focusin:"focused",focusout:"focusLost",input:"textChanged",keydown:"activated"};
for(const [type,eventName] of Object.entries(previewEvents))stage.addEventListener(type,event=>{
 if(!interactivePreview||restoringPreviewFocus)return;
 const id=Number(event.target.closest("[data-node]")?.dataset.node);
 if(!id)return;
 if(type==="keydown"){
  if(!["Enter"," "].includes(event.key)||event.repeat||event.target instanceof HTMLInputElement)return;
  event.preventDefault();
 }
 if(type==="input"&&event.target instanceof HTMLInputElement)interactivePreview.write(id,"text",event.target.value);
 interactivePreview.emit(eventName,id);
 if(type==="pointerdown"||type==="pointerup")interactivePreview.emit(type==="pointerdown"?"inputBegan":"inputEnded",id);
});
let hoveredPreviewNode;
stage.addEventListener("pointermove",event=>{
 if(!interactivePreview)return;
 const id=Number(event.target.closest("[data-node]")?.dataset.node)||undefined;
 if(hoveredPreviewNode===id)return;
 if(hoveredPreviewNode)interactivePreview.emit("mouseLeave",hoveredPreviewNode);
 hoveredPreviewNode=id;
 if(id)interactivePreview.emit("mouseEnter",id);
});
stage.addEventListener("pointerleave",()=>{
 if(hoveredPreviewNode)interactivePreview?.emit("mouseLeave",hoveredPreviewNode);
 hoveredPreviewNode=undefined;
});
function renderStage(){
 const [w,h]=dimensions();
 stage.style.aspectRatio=w+" / "+h;
 updateZoom();
 stage.classList.toggle("has-grid",grid.checked&&!previewMode);
 stage.style.backgroundSize=step()/w*100+"% "+step()/h*100+"%";
 renderLayers(stage,w,h,interactivePreview?interactivePreview.snapshot():drag?.recording?posedNodes().map(node=>drag.targets.find(target=>target.item.id===node.id)?.item??node):posedNodes(),previewMode||Boolean(animationPose&&!animationEditor.autoKey),true);
 placeGizmo();
 if(showRulers&&!previewMode)stage.append(rulerOverlay,customGuideOverlay);
 updateComputedProperties();
}
const textMetrics=document.createElement("canvas").getContext("2d");
const textClusters=new Intl.Segmenter(undefined,{granularity:"grapheme"});
function textLineHeight(size){
 const metrics=textMetrics.measureText("Mg");
 return metrics.fontBoundingBoxAscent+metrics.fontBoundingBoxDescent||size;
}
function measureTextLayout(text,width,size,family,weight,style,wrapped){
 textMetrics.font=`${style} ${weight} ${size}px ${family}`;
 const measure=value=>textMetrics.measureText(value).width;
 const lines=[];
 for(const paragraph of text.split("\n")){
  if(!wrapped){lines.push(paragraph);continue;}
  let line="";
  for(const token of paragraph.match(/\S+|[^\S\n]+/gu)??[]){
   if(line.trim()&&token.trim()&&measure(line+token)>width){
    lines.push(line.trimEnd());line=token;
   }else line+=token;
   if(token.trim()&&measure(line)>width){
    let segment="";
    for(const {segment:character} of textClusters.segment(line)){
     if(segment&&measure(segment+character)>width){lines.push(segment);segment="";}
     segment+=character;
    }
    line=segment;
   }
  }
  lines.push(line);
 }
 const lineHeight=textLineHeight(size);
 return {width:Math.max(...lines.map(measure)),height:lines.length*lineHeight,lineHeight};
}
function textAppearance(node){
 return {family:fontPreview(node),weight:node.fontFamily?(fontWeights.indexOf(node.fontWeight)+1)*100:node.font.endsWith("Bold")?700:400,
  style:node.fontFamily&&node.fontStyle==="Italic"?"italic":"normal"};
}
function richTextRuns(value){
 const tags={b:"strong",i:"em",u:"u",s:"s",font:"span"};
 const entities={amp:"&",lt:"<",gt:">",quot:'"',apos:"'"};
 const runs=[],stack=[];
 for(const match of value.matchAll(/<[^<>]*>|[^<]+|</g)){
  const token=match[0];
  if(/^<br\s*\/?\s*>$/i.test(token)){runs.push({text:"\n",styles:[...stack]});continue;}
  const tag=token.match(/^<(\/?)(b|i|u|s|font)(\s+[^>]*)?>$/i);
  if(tag){
   const name=tag[2].toLowerCase();
   if(tag[1]){
    if(stack.at(-1)?.name===name)stack.pop();
   }else{
    const color=name==="font"?tag[3]?.match(/color\s*=\s*["'](#[0-9a-f]{6})["']/i)?.[1]:null;
    stack.push({name,element:tags[name],color});
   }
   continue;
  }
  runs.push({text:token.replace(/&(amp|lt|gt|quot|apos);/g,(_,name)=>entities[name]),styles:[...stack]});
 }
 return runs;
}
function paintRichText(element,runs,limit){
 const fragment=document.createDocumentFragment();
 let remaining=limit<0?Infinity:limit;
 for(const {text,styles} of runs){
  if(remaining<=0)break;
  const clusters=Array.from(textClusters.segment(text),part=>part.segment);
  let current=document.createTextNode(clusters.slice(0,remaining).join(""));
  remaining-=clusters.length;
  for(const style of [...styles].reverse()){
   const wrapper=document.createElement(style.element);
   if(style.color)wrapper.style.color=style.color;
   wrapper.append(current);current=wrapper;
  }
  fragment.append(current);
 }
 const wrapper=document.createElement("span");wrapper.append(fragment);element.replaceChildren(wrapper);
}
function layoutText(node,text,width,height,{family,weight,style}){
 const measure=size=>{
  const result=measureTextLayout(text,width,size,family,weight,style,node.wrapped||node.textScaled||node.textTruncate==="SplitWord");
  return {...result,height:result.height*node.lineHeight,lineHeight:result.lineHeight*node.lineHeight};
 };
 let size=node.textSize;
 if(node.textScaled&&text){
  let low=node.textConstraint?node.minText:1,high=node.textConstraint?node.maxText:100;
  while(low<high){
   const mid=Math.ceil((low+high)/2),bounds=measure(mid);
   if(bounds.width<=width&&bounds.height<=height)low=mid;else high=mid-1;
  }
  size=low;
 }
 return {...measure(size),size};
}
function measureAutomaticSize(node,pw,ph,children,measure){
 if(node.automaticSize==="None")return logicalNodeSize(node,pw,ph);
 const [width,height]=logicalNodeSize(node,pw,ph);
 const content=[0,0],text=node.text||(node.kind==="TextBox"?node.placeholder:"");
 if(isText(node.kind)&&!node.textScaled&&text&&textMetrics){
  const [innerWidth]=paddedSize(node,width,height);
  const measured=layoutText(node,text,innerWidth,height,textAppearance(node));
  if(!node.wrapped)content[0]=measured.width;
  content[1]=measured.height;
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
 loadEditorLibrary().catch(()=>null).then(()=>container.isConnected?(packagedImage(node.image)??loadImageThumbnail(node.image)):null).then(url=>{
  if(!container.isConnected)return;
  if(!url){fallback("Thumbnail unavailable");return;}
  const picture=document.createElement("img");
  picture.alt="";picture.draggable=false;picture.loading=card?"eager":"lazy";picture.referrerPolicy="no-referrer";
  Object.assign(picture.style,{width:"100%",height:"100%",minHeight:0,
   imageRendering:node.resampleMode==="Pixelated"?"pixelated":"auto",objectFit:({Fit:"contain",Crop:"cover"})[node.scaleType]??"fill"});
  picture.addEventListener("error",()=>fallback("Thumbnail unavailable"),{once:true});
  if(card)Object.assign(picture.style,{position:"absolute",inset:0});
  const tint=tintImage(picture,node.imageColor);
  picture.src=url;container.replaceChildren(picture);
  if(tint)container.append(tint);
  if(card)container.removeAttribute("title");
  const approximate=!packagedImage(node.image);
  if(approximate&&editorPrefs.thumbnailNotice)picture.title=tr("Approximate thumbnail");
  if(approximate&&editorPrefs.thumbnailNotice&&!compact){
   const badge=document.createElement("small");
   badge.textContent=picture.title;
   badge.className="ui-editor-image-badge";
   container.append(badge);
  }
 });
}
function rootContainer(components){
 return projectGui([{...makeNode(0,"Frame",null),radius:0},...components.map(node=>({...node,parent:0}))],
  id=>hiddenInEditor.has(id))[0];
}
const scrollState=new WeakMap();
function renderLayers(surface,w,h,items,preview,editing=false){
 const rootComponents=items.filter(node=>node.parent===null&&isComponent(node.kind));
 items=projectGui(componentDraft?items.map(node=>componentDraft.ids.has(node.id)?
  {...node,props:{...node.props,...componentDraft.props}}:node):items,id=>hiddenInEditor.has(id));
 const previousScroll=new Map([...surface.querySelectorAll("[data-scroll]")].map(el=>[el.dataset.scroll,scrollState.get(el)]));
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
 const rootLayout=rootContainer(rootComponents);
 const rootPadding=paddingInsets(rootLayout,safeWidth,safeHeight);
 for(const [id,point] of layoutBoxes(nodeLayout(rootLayout),children.get(null)??[],
  ...paddedSize(rootLayout,safeWidth,safeHeight),measure,pageIndex.get(null),id=>children.get(id)??[]))positions.set(id,point);
 const focused=editing&&interactivePreview&&surface.contains(document.activeElement)?document.activeElement:null;
 const focusId=focused?.closest("[data-node]")?.dataset.node;
 const selectionRange=focused instanceof HTMLInputElement?[focused.selectionStart,focused.selectionEnd]:null;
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
  if(preview&&node.visible&&node.selectable&&node.interactable){
   if(["ImageButton","TextButton"].includes(node.kind))element.setAttribute("role","button");
   element.tabIndex=0;
   element.addEventListener("keydown",event=>{
    const direction={ArrowUp:"Up",ArrowDown:"Down",ArrowLeft:"Left",ArrowRight:"Right"}[event.key];
    if(!direction||event.target!==element)return;
    const id=node["NextSelection"+direction];
    const target=id&&surface.querySelector(`.ui-editor-layer[data-node="${id}"][tabindex]`);
    if(target?.getClientRects().length){event.preventDefault();target.focus({preventScroll:true});}
   });
  }
  const [pw,ph]=sizes.get(node.parent)??[w,h];
  const assigned=positions.get(node.id),padding=insets.get(node.parent)??[safeX+rootPadding[0],w-safeX-safeWidth+rootPadding[1],safeY+rootPadding[2],h-safeY-safeHeight+rootPadding[3]];
  const innerWidth=Math.max(1,pw-padding[0]-padding[1]),innerHeight=Math.max(1,ph-padding[2]-padding[3]);
  const [nw,nh]=assigned?.dimensions??measure(node,innerWidth,innerHeight);
  const [rawX,rawY]=assigned?.position??[node.x+node.xScale*innerWidth-node.anchorX*nw,node.y+node.yScale*innerHeight-node.anchorY*nh];
  const x=rawX+padding[0],y=rawY+padding[2];
  const ancestorScale=scales.get(node.parent)??1;
  scales.set(node.id,ancestorScale*node.uiScale);
  renderedGeometry.set(element,{size:[nw,nh],parent:[innerWidth,innerHeight],outer:[pw,ph],padding,ancestorScale,ownScale:node.uiScale});
  const scrolling=node.kind==="ScrollingFrame";
  let canvasWidth=scrolling?Math.max(nw,nw*node.canvasScaleX+node.canvasWidth):nw;
  let canvasHeight=scrolling?Math.max(nh,nh*node.canvasScaleY+node.canvasHeight):nh;
  if(scrolling&&node.automaticCanvasSize!=="None"){
   const childrenBounds=measureAutomaticSize({...node,automaticSize:node.automaticCanvasSize},pw,ph,children,measure);
   if(node.automaticCanvasSize.includes("X"))canvasWidth=Math.max(canvasWidth,childrenBounds[0]);
   if(node.automaticCanvasSize.includes("Y"))canvasHeight=Math.max(canvasHeight,childrenBounds[1]);
  }
  const childSize=[canvasWidth,canvasHeight];
  renderedGeometry.get(element).childSize=childSize;
  sizes.set(node.id,childSize);
  insets.set(node.id,paddingInsets(node,canvasWidth,canvasHeight));
  for(const [id,point] of layoutBoxes(nodeLayout(node),children.get(node.id)??[],...paddedSize(node,canvasWidth,canvasHeight),measure,pageIndex.get(node.id),id=>children.get(id)??[]))positions.set(id,point);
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
  const radius=Math.max(0,Math.min(node.radius+(node.cornerScale??0)*Math.min(nw,nh),nw/2,nh/2));
  Object.assign(element.style,{left:x/pw*100+"%",top:y/ph*100+"%",width:nw/pw*100+"%",height:nh/ph*100+"%",
   background:objectGradient(node)?gradientPaint(node,node.color,node.transparency,node.gradientRotation,gradientGeometry):
    `color-mix(in srgb, ${node.color} ${(1-node.transparency)*100}%, transparent)`,
   borderRadius:radius/w*100+"cqw",zIndex:node.zIndex,
   transform:`rotate(${node.rotation}deg) scale(${node.uiScale})`,transformOrigin:node.uiScale===1?"":`${node.anchorX*100}% ${node.anchorY*100}%`,overflow:"visible",
   boxShadow:[
    node.borderSize?`inset 0 0 0 ${node.borderSize/w*100}cqw ${node.borderColor}`:null,
    !node.strokes&&node.strokeEnabled&&node.stroke&&!strokeGradient(node)?`0 0 0 ${node.stroke/w*100}cqw color-mix(in srgb, ${node.strokeColor} ${(1-node.strokeTransparency)*100}%, transparent)`:null
   ].filter(Boolean).join(", ")||"none"});
  if(isText(node.kind)||isImage(node.kind)||["ViewportFrame","VideoFrame"].includes(node.kind)){
   const content=document.createElement("span"),align={Left:"start",Center:"center",Right:"end",Top:"start",Bottom:"end"};
   content.className="ui-editor-layer-content";
   if(isText(node.kind)){
    content.dir={Auto:"auto",LeftToRight:"ltr",RightToLeft:"rtl"}[node.textDirection];
    content.classList.toggle("is-truncated",node.textTruncate==="AtEnd"&&!node.textScaled);
    if(node.textTruncate==="SplitWord")content.style.overflowWrap="anywhere";
   }
   const appearance=isText(node.kind)?textAppearance(node):{family:"system-ui",weight:400,style:"normal"};
   const displayText=node.text||(node.kind==="TextBox"?node.placeholder:"");
   const [tw,th]=paddedSize(node,nw,nh);
   const runs=isText(node.kind)&&node.richText&&node.text?richTextRuns(displayText):null;
   const metrics=isText(node.kind)&&textMetrics?layoutText(node,runs?runs.map(run=>run.text).join(""):displayText,tw,th,appearance):null;
   const textSize=metrics?.size??node.textSize;
   if(metrics){
    const [left,right,top,bottom]=paddingInsets(node,nw,nh);
    Object.assign(content.style,{inset:`${top/w*100}cqw ${right/w*100}cqw ${bottom/w*100}cqw ${left/w*100}cqw`,
     lineHeight:String(metrics.lineHeight/textSize)});
    renderedGeometry.get(element).text={...metrics,available:[tw,th]};
   }
   Object.assign(content.style,{fontSize:textSize/w*100+"cqw",color:node.textColor,
    opacity:1-(isImage(node.kind)?node.imageTransparency:node.textTransparency),
    justifyItems:align[node.horizontal],alignItems:align[node.vertical],textAlign:node.horizontal.toLowerCase(),
    whiteSpace:node.wrapped||node.textScaled?"pre-wrap":"pre",overflowWrap:node.wrapped||node.textScaled||node.textTruncate==="SplitWord"?"anywhere":"normal",fontWeight:appearance.weight,
    fontStyle:appearance.style,fontFamily:appearance.family});
   if(objectGradient(node)&&isText(node.kind))Object.assign(content.style,{
    backgroundImage:gradientPaint(node,node.textColor,0,node.gradientRotation,gradientGeometry),
    backgroundClip:"text",color:"transparent"
   });
   const visibleText=node.maxVisibleGraphemes<0?displayText:
    Array.from(textClusters.segment(displayText),part=>part.segment).slice(0,node.maxVisibleGraphemes).join("");
   content.textContent=isImage(node.kind)?(node.image?"#"+node.image:(preview?"":tr("Image placeholder"))):visibleText;
   if(runs)paintRichText(content,runs,node.maxVisibleGraphemes);
   if(["ViewportFrame","VideoFrame"].includes(node.kind))content.textContent=tr("Preview unavailable")+" · "+node.kind;
   if(node.kind==="TextBox"&&!node.text)content.style.color=node.placeholderColor;
   if(isImage(node.kind)&&editorPrefs.thumbnails)showImageThumbnail(content,node,preview);
   if(isText(node.kind)&&node.textStrokeTransparency<1){
    const outline=content.cloneNode(true);
    outline.classList.add("ui-editor-text-outline");outline.setAttribute("aria-hidden","true");
    const strength=(1-node.textStrokeTransparency**4)*100;
    Object.assign(outline.style,{color:"transparent",backgroundImage:"none",opacity:"1",
     webkitTextStroke:100/w+"cqw color-mix(in srgb, "+node.textStrokeColor+" "+strength+"%, transparent)"});
    for(const run of outline.querySelectorAll("span"))run.style.removeProperty("color");
    element.append(outline);
   }
   if(editing&&interactivePreview&&node.kind==="TextBox"&&node.interactable){
    const editor=document.createElement("input");editor.type="text";editor.value=node.text;
    editor.placeholder=node.placeholder;editor.readOnly=!node.textEditable;editor.maxLength=120;
    editor.setAttribute("aria-label",node.name);editor.className="ui-preview-textbox";
    content.replaceChildren(editor);
   }
   element.append(content);
   if(preview&&node.kind==="ImageButton"&&node.interactable&&editorPrefs.thumbnails){
    for(const [state,id] of [["hover",node.hoverImage],["pressed",node.pressedImage]]){
     if(!id)continue;
     const imageState=content.cloneNode(false);
     imageState.dataset.imageState=state;imageState.setAttribute("aria-hidden","true");
     element.append(imageState);
     showImageThumbnail(imageState,{...node,image:id},true);
    }
   }
  }
  if(preview&&node.active&&node.interactable&&node.autoButtonColor&&(node.kind==="TextButton"||node.kind==="ImageButton"&&!node.image&&!node.hoverImage&&!node.pressedImage))element.classList.add("is-preview-auto-button");
  if(node.strokes)for(const stroke of [...node.strokes].sort((a,b)=>a.ZIndex-b.ZIndex)){
   if(!stroke.Enabled||!stroke.Thickness)continue;
   const contextual=stroke.ApplyStrokeMode==="Contextual"&&isText(node.kind);
   const strokeBasis=contextual?renderedGeometry.get(element).text?.size??node.textSize:Math.min(nw,nh);
   const thickness=stroke.StrokeSizingMode==="ScaledSize"?stroke.Thickness*strokeBasis:stroke.Thickness;
   const color=`color-mix(in srgb, ${stroke.Color} ${(1-stroke.Transparency)*100}%, transparent)`;
   if(stroke.ApplyStrokeMode==="Contextual"&&isText(node.kind)&&!stroke.gradient){
    const content=element.querySelector(".ui-editor-layer-content:not(.ui-editor-text-outline)");
    if(content){
     const outline=content.cloneNode(true);
     outline.classList.add("ui-editor-text-outline");outline.setAttribute("aria-hidden","true");
     Object.assign(outline.style,{color:"transparent",backgroundImage:"none",opacity:"1",
      webkitTextStroke:thickness/w*100+"cqw "+color});
     for(const run of outline.querySelectorAll("span"))run.style.removeProperty("color");
     element.insertBefore(outline,content);
    }
    continue;
   }
   const ring=document.createElement("span");ring.className="ui-editor-gradient-ring";
   const width=thickness/w*100+"cqw";
   const border=radius?(radius+thickness)/w*100+"cqw":stroke.LineJoinMode==="Round"?width:"0";
   let paint=color;
   if(stroke.gradient){
    const gradient=stroke.gradient,radians=gradient.Rotation*Math.PI/180;
    const x=Math.cos(radians),y=Math.sin(radians);
    const length=Math.abs((nw+2*thickness)*x)+Math.abs((nh+2*thickness)*y);
    paint=gradientPaint({gradientColors:gradient.Color,gradientTransparency:gradient.Transparency},stroke.Color,
     stroke.Transparency,gradient.Rotation,{span:Math.min(nw/Math.abs(x),nh/Math.abs(y))/length,
      offset:(gradient.Offset[0]*nw*x+gradient.Offset[1]*nh*y)/length*100});
   }
   const [offsetScale,offsetPixels]=stroke.BorderOffset??[0,0];
   const outerFraction={Outer:1,Center:.5,Inner:0}[stroke.BorderStrokePosition]??1;
   const inset=-(thickness*outerFraction+offsetScale*Math.min(nw,nh)+offsetPixels)/w*100;
   Object.assign(ring.style,{inset:inset+"cqw",padding:width,borderRadius:border,background:paint});
   if(!radius&&stroke.LineJoinMode==="Bevel"){
    const cut="calc("+width+" * .6)";
    ring.style.clipPath=`polygon(${cut} 0,calc(100% - ${cut}) 0,100% ${cut},100% calc(100% - ${cut}),calc(100% - ${cut}) 100%,${cut} 100%,0 calc(100% - ${cut}),0 ${cut})`;
   }
   element.append(ring);
  }
  if(!node.strokes&&strokeGradient(node)){
   const ring=document.createElement("span");ring.className="ui-editor-gradient-ring";
   const width=node.stroke/w*100+"cqw";
   const originalFraction=gradientLength/(gradientLength+2*node.stroke*(Math.abs(direction[0])+Math.abs(direction[1])));
   const ringGeometry={span:gradientGeometry.span*originalFraction,offset:gradientGeometry.offset*originalFraction};
   Object.assign(ring.style,{inset:`calc(-1 * ${width})`,padding:width,
    borderRadius:radius?(radius+node.stroke)/w*100+"cqw":"0",
    backgroundImage:gradientPaint(node.strokePaint??node,node.strokeColor,node.strokeTransparency,node.strokePaint?.gradientRotation??node.gradientRotation,ringGeometry)});

   element.append(ring);
  }
  (layers.get(node.parent)??root).append(element);
  if(scrolling){
   const scroll=document.createElement("div"),canvas=document.createElement("div");
   scroll.className="ui-editor-scroll";scroll.dataset.scroll=String(node.id);
   canvas.style.width=canvasWidth/Math.max(1,nw)*100+"%";
   canvas.style.height=canvasHeight/Math.max(1,nh)*100+"%";canvas.style.position="relative";
   const horizontal=node.scrollDirection.includes("X"),vertical=node.scrollDirection.includes("Y");
   scroll.style.overflowX=node.scrollingEnabled&&horizontal?"auto":"hidden";
   scroll.style.overflowY=node.scrollingEnabled&&vertical?"auto":"hidden";
   scroll.style.overscrollBehavior=node.elasticBehavior==="Never"?"none":"contain";
   if(node.verticalScrollBarInset==="Always"&&vertical)scroll.style.scrollbarGutter="stable";
   scroll.style.setProperty("--editor-scrollbar",node.scrollBarThickness/w*100+"cqw");
   scroll.style.setProperty("--editor-scrollbar-color",`color-mix(in srgb, ${node.scrollBarColor} ${100*(1-node.scrollBarTransparency)}%, transparent)`);
   const initial=[node.canvasPositionX,node.canvasPositionY];
   const previous=previousScroll.get(scroll.dataset.scroll);
   const state={initial,position:initial};
   scrollState.set(scroll,state);
   if(node.scrollingEnabled&&previous){
    state.position=initial.map((value,i)=>value===previous.initial[i]?previous.position[i]:value);
   }
   requestAnimationFrame(()=>{
    if(!scroll.isConnected)return;
    const unit=scroll.offsetWidth/Math.max(1,nw);
    scroll.scrollTo(horizontal?state.position[0]*unit:0,vertical?state.position[1]*unit:0);
    if(node.scrollingEnabled&&unit)scroll.addEventListener("scroll",()=>{
     state.position=[scroll.scrollLeft/unit,scroll.scrollTop/unit];
    });
   });
   scroll.append(canvas);element.prepend(scroll);layers.set(node.id,canvas);
  }else if(node.clip&&!node.rotation){
   // Clip descendants independently so this GuiObject's own stroke stays visible.
   const clip=document.createElement("div");clip.className="ui-editor-child-clip";
   element.append(clip);layers.set(node.id,clip);
  }else layers.set(node.id,element);
 });
 if(focusId){
  const layer=layers.get(Number(focusId)),next=selectionRange?layer?.querySelector("input"):layer;
  if(next?.getClientRects().length){
   restoringPreviewFocus=true;
   try{next.focus({preventScroll:true});if(selectionRange)next.setSelectionRange(...selectionRange);}
   finally{restoringPreviewFocus=false;}
  }
 }
}
function responsiveIssues(surface,width,height,items){
 const byId=new Map(items.map(node=>[node.id,node]));
 const viewport=surface.getBoundingClientRect();
 const [x,y,w,h]=screenPreviewRegions(width,height,currentScreen().ScreenInsets).layout;
 const safe={left:viewport.left+x/width*viewport.width,top:viewport.top+y/height*viewport.height,
  right:viewport.left+(x+w)/width*viewport.width,bottom:viewport.top+(y+h)/height*viewport.height};
 const issues=[],siblings=new Map();
 for(const layer of surface.querySelectorAll("[data-node]")){
  if(layer.closest("[hidden]"))continue;
  const node=byId.get(Number(layer.dataset.node));
  const geometry=renderedGeometry.get(layer);
  const scale=geometry.ancestorScale*geometry.ownScale;
  const [w,h]=geometry.size.map(value=>value*scale);
  const bounds=layer.getBoundingClientRect();
  if(!layer.closest("[data-scroll]")&&(bounds.left<viewport.left-.5||bounds.top<viewport.top-.5||
   bounds.right>viewport.right+.5||bounds.bottom>viewport.bottom+.5))issues.push([node,"Outside the viewport"]);
  else if(!layer.closest("[data-scroll]")&&(bounds.left<safe.left-.5||bounds.top<safe.top-.5||
   bounds.right>safe.right+.5||bounds.bottom>safe.bottom+.5))issues.push([node,"Outside the estimated safe area"]);
  const interactive=["TextButton","ImageButton","TextBox"].includes(node.kind)&&node.interactable;
  if(interactive&&Math.min(w,h)<44)
   issues.push([node,"Touch target below 44 px"]);
  const text=layer.querySelector(":scope > .ui-editor-layer-content:not(.ui-editor-text-outline)");
  if(isText(node.kind)&&text?.textContent){
   const metrics=geometry.text;
   const size=(metrics?.size??node.textSize)*scale;
   if(size<12)issues.push([node,"Text below 12 px"]);
   if((metrics&&(metrics.width>metrics.available[0]+.5||metrics.height>metrics.available[1]+.5))||
     text.scrollHeight>text.clientHeight+1||text.scrollWidth>text.clientWidth+1)
    issues.push([node,"Text may be clipped"]);
   else if(metrics&&metrics.available[1]-metrics.height<2)
    issues.push([node,"Limited vertical space for text"]);
  }
  if(interactive||isText(node.kind)&&text?.textContent){
   const group=siblings.get(node.parent)??[];
   for(const other of group){
    const overlapX=Math.min(bounds.right,other.bounds.right)-Math.max(bounds.left,other.bounds.left);
    const overlapY=Math.min(bounds.bottom,other.bounds.bottom)-Math.max(bounds.top,other.bounds.top);
    if(overlapX>1&&overlapY>1)issues.push([node,"Possible overlap with sibling text or control",other.node.name]);
   }
   group.push({node,bounds});siblings.set(node.parent,group);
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
const gradientDialog=document.createElement("dialog"),gradientDialogTitle=document.createElement("h2"),gradientDialogBody=document.createElement("div");
gradientDialog.className="rp-color-dialog ui-editor-gradient-dialog";
gradientDialogTitle.textContent=tr("Gradient editor");
gradientDialog.setAttribute("aria-label",gradientDialogTitle.textContent);
gradientDialog.append(gradientDialogTitle,gradientDialogBody);workbench.append(gradientDialog);
const gradientPresets=[
 ["Ocean",["#22d3ee","#2563eb"],0],["Sunset",["#fcd34d","#f97316","#be185d"],25],
 ["Aurora",["#22c55e","#14b8a6","#7c3aed"],35],["Fade",["#ffffff","#ffffff"],0]
];
const palettes=new Map();
let colorSession=null,colorDraft=null;
function setDraft(node,values){
 colorDraft=values&&node?{id:node.id,values}:null;
 for(const [key,value] of Object.entries(values??{})){
  const field=form.elements[key];if(field&&document.activeElement!==field){field.value=value;palettes.get(field)?.();}
 }
 if(!values&&node)for(const [field,update] of palettes){field.value=node[field.name];update();}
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
 form.parentElement.style.setProperty("--property-name-width",columnWidth+"%");
 columnDivider.setAttribute("aria-valuenow",columnWidth);
 if(persist)try{localStorage.setItem(widthKey+(workspaceMode==="design"?"":"."+workspaceMode),String(columnWidth));}catch{}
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
const componentInspector=document.createElement("div");
componentInspector.className="ui-editor-component-inspector";
componentInspector.hidden=true;
const propertyScroll=document.createElement("div");
propertyScroll.className="ui-editor-property-scroll";
form.before(propertyScroll);
propertyScroll.append(form,componentInspector,remove);
let componentDraft=null;
const inspectorOpenKey="roprofile.editor.inspector-open.v1";
const inspectorOpen=new Map();
try{for(const [id,open] of JSON.parse(localStorage.getItem(inspectorOpenKey)??"[]"))inspectorOpen.set(id,Boolean(open));}catch{}
const computedProperties=document.createElement("details");
const computedSummary=document.createElement("summary");
computedSummary.textContent=tr("Read-only properties");
const computedValues=document.createElement("dl");
computedProperties.append(computedSummary,computedValues);
computedProperties.hidden=true;form.append(computedProperties);
function restoreInspectorCategory(section,id){
 if(section.dataset.inspectorCategory)return;
 section.dataset.inspectorCategory=id;
 if(editorPrefs.propertyRememberOpen&&inspectorOpen.has(id))section.open=inspectorOpen.get(id);
}
function updateComputedProperties(){
 const node=selected();
 const layer=stage.querySelector(`[data-node="${active}"]`);
 const geometry=layer&&renderedGeometry.get(layer);
 computedProperties.hidden=!editorPrefs.propertyReadOnly||!node||!geometry;
 if(computedProperties.hidden)return;
 const values=[["ClassName",node.kind],["AbsoluteSize",geometry.size.map(value=>Math.round(value*geometry.ancestorScale*geometry.ownScale)).join(" × ")]];
 if(geometry.text)values.push(["TextBounds",[geometry.text.width,geometry.text.height].map(Math.round).join(" × ")]);
 if(node.kind==="ScrollingFrame"){
  const scroll=layer.querySelector(":scope>.ui-editor-scroll"),canvas=scroll?.firstElementChild;
  if(canvas&&scroll.offsetWidth&&scroll.offsetHeight){
   const format=(width,height)=>[width*geometry.size[0]/scroll.offsetWidth,height*geometry.size[1]/scroll.offsetHeight]
    .map(Math.round).join(" × ");
   values.push(["AbsoluteCanvasSize",format(canvas.offsetWidth,canvas.offsetHeight)],
    ["AbsoluteWindowSize",format(scroll.clientWidth,scroll.clientHeight)]);
  }
 }
 computedValues.replaceChildren();
 for(const [key,value] of values){
  const dt=document.createElement("dt"),dd=document.createElement("dd");
  dt.textContent=key;dd.textContent=value;
  computedValues.append(dt,dd);
 }
}
function installInspectorInputNavigation(){
 propertyScroll.addEventListener("click",event=>{
  const summary=event.target.closest("summary");
  const section=summary?.parentElement,id=section?.dataset.inspectorCategory;
  if(!id||event.defaultPrevented||!editorPrefs.propertyRememberOpen)return;
  setTimeout(()=>{
   inspectorOpen.set(id,section.open);
   try{localStorage.setItem(inspectorOpenKey,JSON.stringify([...inspectorOpen]));}catch{}
  });
 });
 propertyScroll.addEventListener("keydown",event=>{
  if(!event.altKey||!["ArrowUp","ArrowDown"].includes(event.key)||!event.target.matches("input,select,button,summary"))return;
  const fields=[...propertyScroll.querySelectorAll("input,select,button,summary")].filter(field=>!field.disabled&&field.getClientRects().length);
  const next=fields[fields.indexOf(event.target)+(event.key==="ArrowUp"?-1:1)];
  if(next){event.preventDefault();next.focus();}
 });
 let drag=null;
 propertyScroll.addEventListener("pointerdown",event=>{
  const caption=event.target.closest("label>span"),input=caption?.parentElement.querySelector('input[type="number"]');
  if(!editorPrefs.propertyScrub||event.button!==0||!input||input.disabled||!Number.isFinite(input.valueAsNumber))return;
  drag={input,caption,id:event.pointerId,x:event.clientX,start:input.valueAsNumber};caption.setPointerCapture(event.pointerId);event.preventDefault();
 });
 propertyScroll.addEventListener("pointermove",event=>{
  if(drag?.id!==event.pointerId)return;
  const {input,start,x}=drag,delta=Math.trunc((event.clientX-x)/5);
  input.value=String(Number((start+delta*(Number(input.step)||1)).toFixed(6)));
 });
 for(const type of ["pointerup","pointercancel"])propertyScroll.addEventListener(type,event=>{
  if(drag?.id!==event.pointerId)return;
  const {input,start}=drag;drag=null;
  if(type==="pointercancel"){input.value=String(start);return;}
  if(input.valueAsNumber===start)return;
  input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));
 });
}
function showComponentProperties(node){
 componentInspector.replaceChildren();
 const group=document.createElement("section"),title=document.createElement("h3");
 title.textContent=node.kind;addIcon(title,classIcon(node.kind));group.append(title);
 if(isScript(node.kind)){
  group.append(action("Open Script Editor","Code",()=>openScriptEditor(node.id)));
  if(node.kind==="LocalScript"){
   const [disabledLabel,disabled]=control("script-disabled","Disabled","checkbox");
   disabled.checked=node.props.Disabled;
   disabled.onchange=()=>{node.props.Disabled=disabled.checked;save();};
   group.append(disabledLabel);
  }
  componentInspector.append(group);return;
 }
 const targets=nodes.filter(item=>item.kind===node.kind&&(item===node||selection.has(item.id)));
 const ids=new Set(targets.map(item=>item.id));
 const posed=animationEditor.autoKey?new Map(posedNodes().map(item=>[item.id,item])):null;
 const shown=item=>posed?.get(item.id)??item;
 const animated=new Set(animationOptions(node));
 function appendComponentKey(container,key){
  if(!animationEditor.activeClip||!animated.has(key))return;
  const button=propertyKeyButton(key,()=>{
   const pose=posedNodes().find(item=>item.id===node.id);
   if(pose)animationEditor.recordEdits([{node,key,values:animationValues(pose,key)}]);
  });
  button.dataset.keyState=animationEditor.keyState(node.id,key);
  container.append(button);container.classList.add("ui-component-key-row");
 }
 const multi=selection.size>1;
 propertyClass.textContent=targets.length>1?targets.length+" · "+tr("Selected objects")+" · "+node.kind:node.name+" · "+node.kind;
 const mixed=read=>targets.some(item=>JSON.stringify(read(item))!==JSON.stringify(read(node)));
 function showMixed(row,value){
  row.classList.toggle("is-mixed-property",value);
  if(value)row.dataset.mixed=tr("Mixed values");else delete row.dataset.mixed;
 }
 function previewProperties(props){
  componentDraft=props?{ids,props}:null;renderStage();
 }
 const changeProperties=values=>{
  componentDraft=null;
  if(selected()!==node||targets.some(item=>!nodes.includes(item)))return false;
  const before=targets.map(shown);
  const changes=before.map(item=>typeof values==="function"?values(item):values);
  if(posed&&changes.every(props=>Object.keys(props).every(key=>animated.has(key)))){
   return animationEditor.captureChanges(before,before.map((item,index)=>({...item,props:{...item.props,...changes[index]}})));
  }
  const updates=targets.map((item,index)=>normalizeComponent({...item,props:{...item.props,...changes[index]}}));
  if(updates.some(item=>!item)){renderStage();return false;}
  targets.forEach((item,i)=>{item.props=updates[i].props;});
  renderStage();renderOutput();save();return true;
 };
 const changeProperty=(key,value)=>changeProperties({[key]:value});
 const [nameLabel,input]=control("component-name","Name","text");
 input.value=multi&&mixed(item=>item.name)?"":node.name;input.maxLength=80;input.disabled=multi;
 showMixed(nameLabel,mixed(item=>item.name));
 input.onchange=()=>{
  const value=input.value.trim();
  if(value){node.name=value;propertyClass.textContent=node.name+" · "+node.kind;renderTree();renderOutput();save();}
  input.value=node.name;
 };
 const [parentLabel,parent]=control("component-parent","Parent","select");
 if(canParent(node.kind,null))parent.add(new Option("ScreenGui",""));
 for(const host of removeNode(nodes,node.id))if(canParent(node.kind,host.kind))parent.add(new Option(host.name,host.id));
 parent.value=node.parent??"";parent.disabled=multi;
 showMixed(parentLabel,mixed(item=>item.parent));
 parent.onchange=()=>{nodes=moveInto(nodes,node.id,parent.value?Number(parent.value):null);select(node.id);save();};
 nameLabel.dataset.componentProperty="Name";parentLabel.dataset.componentProperty="Parent";
 group.append(nameLabel,parentLabel);
 const gradientEditors=[];
 const refreshProperties=[];
 let refreshGradient=()=>{};
 for(const [key,spec] of Object.entries(componentSchemas[node.kind])){
  const value=shown(node).props[key];
  if(spec.type==="ColorSequence"||spec.type==="NumberSequence"){
   const sequence=createSequenceEditor({label:key,type:spec.type==="ColorSequence"?"color":"number",tr,
    preview(points){
     previewProperties(points?{[key]:points}:null);
     refreshGradient(points?{...node.props,[key]:points}:node.props);
    },
    commit(points){changeProperty(key,points);refreshProperties.forEach(reset=>reset());refreshGradient(node.props);},pick:openSequenceColor,
    menu(event,commands){
     if(!editorPrefs.menus||event.shiftKey||!contextMenu.showPopover)return;
     event.preventDefault();openEditorContext(commands,event.clientX,event.clientY,event.target);
    }
   });
   const refresh=()=>showMixed(sequence.element,mixed(item=>item.props[key]));
   refreshProperties.push(refresh);refresh();
   sequence.set(value);gradientEditors.push([key,sequence]);continue;
  }
  if(spec.type==="Color3"){
   const button=action(value,"Edit",()=>openPicker(shown(node).props[key],{
    preview(color){previewProperties(color?{[key]:color}:null);},
    commit(color){changeProperty(key,color);updateModified();}
   }));
   const label=document.createElement("div");label.className="ui-editor-component-value";
   button.style.setProperty("--swatch",value);button.setAttribute("aria-label",key);
   label.dataset.componentProperty=key;
   label.dataset.propertyType=spec.type;
   label.dataset.propertyHint=key;
   label.title=editorPrefs.propertyTips?key:"";
   const caption=document.createElement("span");caption.textContent=key;
   const updateModified=()=>{
    const varies=mixed(item=>item.props[key]);
    showMixed(label,varies);
    label.classList.toggle("is-modified-property",targets.some(item=>item.props[key]!==spec.default));
    button.lastChild.textContent=varies?"—":shown(node).props[key];
    button.style.setProperty("--swatch",varies?"transparent":shown(node).props[key]);
   };
   refreshProperties.push(updateModified);updateModified();
   label.append(caption,button);appendComponentKey(label,key);group.append(label);continue;
  }
  const parts=spec.type==="UDim"?["Scale","Offset"]:spec.type==="UDim2"?["X Scale","X Offset","Y Scale","Y Offset"]:
   spec.type==="Vector2"?["X","Y"]:[null];
  const controls=document.createElement(parts[0]?"fieldset":"div");
  if(parts[0]){
   const legend=document.createElement("legend");legend.textContent=key;controls.append(legend);
  }
  for(const [index,part] of parts.entries()){
   const [label,field]=control("component-"+key+(part?"-"+index:""),part??key,
    spec.values?"select":spec.type==="bool"?"checkbox":"number",spec.values?.filter(Boolean));
   label.dataset.propertyType=part?"number":spec.type;
   label.dataset.propertyHint=key;
   label.title=editorPrefs.propertyTips?key:"";
   if(part)field.setAttribute("aria-label",key+" "+part);
   function reset(){
    const stored=shown(node).props[key];
    const varies=mixed(item=>part?item.props[key][index]:item.props[key]);
    showMixed(label,varies);
    controls.classList.toggle("is-modified-property",targets.some(item=>JSON.stringify(item.props[key])!==JSON.stringify(spec.default)));
    if(field.type==="checkbox"){field.checked=stored;field.indeterminate=varies;}
    else if(varies&&field.tagName==="SELECT"){
     if(!field.querySelector('option[value=""]'))field.prepend(new Option(tr("Mixed values"),""));
     field.value="";
    }else{
     field.querySelector('option[value=""]')?.remove();
     field.value=varies?"":part?stored[index]:stored;
    }
   }
   reset();refreshProperties.push(reset);if(field.type==="number")field.step=spec.type==="int"||part?.endsWith("Offset")?1:"any";
   field.onchange=()=>{
    const next=field.type==="checkbox"?field.checked:field.type==="number"?field.valueAsNumber:field.value;
    if(part)changeProperties(item=>({[key]:item.props[key].map((value,i)=>i===index?next:value)}));
    else changeProperty(key,next);
    refreshProperties.forEach(reset=>reset());refreshGradient(node.props);
   };
   if(index===0)appendComponentKey(label,key);
   controls.append(label);
  }
  controls.dataset.componentProperty=key;group.append(controls);
 }
 if(node.kind==="UIGradient"){
  const thumbnail=document.createElement("div");thumbnail.className="ui-gradient-preview";
  const preview=document.createElement("div");preview.className="ui-gradient-preview ui-gradient-live";
  preview.setAttribute("role","img");preview.setAttribute("aria-label",tr("Gradient preview"));
  group.append(thumbnail);
  const presets=document.createElement("div");presets.className="ui-gradient-presets";
  const tools=document.createElement("div");tools.className="ui-gradient-actions";
  const geometry=document.createElement("div");geometry.className="ui-gradient-geometry";
  function paint(target,props){
   const ratio=target.clientWidth/Math.max(1,target.clientHeight)||1;
   const angle=props.Rotation*Math.PI/180,x=Math.cos(angle),y=Math.sin(angle);
   const length=Math.abs(ratio*x)+Math.abs(y);
   const offset=(props.Offset[0]*ratio*x+props.Offset[1]*y)/length*100;
   target.style.setProperty("--editor-gradient",gradientPaint({
    gradientColors:props.Color,gradientTransparency:props.Transparency
   },"#ffffff",0,props.Rotation,{offset,span:Math.min(ratio/Math.abs(x),1/Math.abs(y))/length}));
  }
  refreshGradient=props=>{paint(thumbnail,props);paint(preview,props);};
  const geometryRefresh=[];
  function apply(values){
   if(!changeProperties(values))return;
   for(const [key,editor] of gradientEditors)editor.set(node.props[key]);
   refreshProperties.forEach(reset=>reset());geometryRefresh.forEach(reset=>reset());refreshGradient(node.props);
  }
  for(const [label,key,index] of [["Rotation","Rotation"],["Gradient X offset","Offset",0],["Gradient Y offset","Offset",1]]){
   const [row,input]=control("gradient-"+key+(index??""),label,"number");
   const getValue=item=>index===undefined?item.props[key]:item.props[key][index];
   const reset=()=>{
    const varies=mixed(getValue);
    showMixed(row,varies);
    input.value=varies?"":getValue(node);
   };
   input.step=index===undefined?1:.01;
   input.onchange=()=>{
    if(Number.isFinite(input.valueAsNumber)){
     const next=input.valueAsNumber;
     apply(item=>({[key]:index===undefined?next:item.props[key].map((value,i)=>i===index?next:value)}));
    }
    reset();
   };
   geometryRefresh.push(reset);geometry.append(row);reset();
  }
  for(const [name,colors,rotation] of gradientPresets){
   const values={Color:colors.map((color,i)=>[i/(colors.length-1),color]),Transparency:[[0,0],[1,name==="Fade"?1:0]],Rotation:rotation,Offset:[0,0]};
   const card=action(name,"Image",()=>apply(values));
   card.setAttribute("aria-label",tr("Gradient preset "+name));
   const swatch=document.createElement("span");swatch.className="ui-gradient-preview";
   card.prepend(swatch);presets.append(card);paint(swatch,values);
  }
  tools.append(action("Reverse gradient","Refresh",()=>apply(item=>({
   Color:reverseSequence(item.props.Color),Transparency:reverseSequence(item.props.Transparency)
  }))),action("Reset gradient","Refresh",()=>apply(makeComponent(node.id,node.kind,node.parent).props)));
  refreshGradient(node.props);
  const launchGradient=action("Gradient editor","Image",()=>{
   gradientDialogBody.replaceChildren(preview,presets,geometry,...gradientEditors.map(([,editor])=>editor.element),tools);
   showPanel(gradientDialog,"gradient");refreshGradient(node.props);
  });
  launchGradient.dataset.componentProperty="Gradient editor";group.append(launchGradient);
 }
 if(node.kind==="UIPageLayout"){
  const [label,field]=control("previewPage","Preview page","number");
  const count=nodes.filter(item=>item.parent===node.parent&&item.visible).length;
  Object.assign(field,{min:1,max:Math.max(1,count),step:1,value:(pageIndex.get(node.parent)??0)+1,disabled:multi||!count});
  field.onchange=()=>{pageIndex.set(node.parent,Math.max(0,Math.min(count-1,Math.floor(field.valueAsNumber||1)-1)));renderStage();};
  label.dataset.componentProperty="Preview page";group.append(label);
 }
 applyComponentPropertyLayout(group,node.kind);
 componentInspector.append(group);
 function openSequenceColor(value,preview,commit){openPicker(value,{preview,commit});}
}
const commonProperties=new Set(["visible","active","clip","color","transparency","rotation","zIndex","borderColor","borderSize"]);
const simpleProperties=new Set(["name","x","y","width","height","color","radius","text","textSize","textColor","visible","image"]);
const inspectorProperties=fields.map(field=>{
 const label=field.closest("label"),row=label.closest(".ui-editor-color-field")??label;
 const api=apiNames[field.name]??field.name;
 label.title=api;
 return {field,row,label,api,searchText:`${label.textContent.trim()} ${api}`.toLocaleLowerCase()};
});
const propertyVisibilityKey="roprofile.editor.property-visibility.v1";
let propertyLayout=[];
const propertyHosts=new Map();
const originalPropertyRows=inspectorProperties.map(({field,row})=>{
 const parent=row.parentElement;
 const section=parent.closest("details");
 const id=section?section.querySelector("[name]")?.name??field.name:"primary";
 if(!propertyHosts.has(id))propertyHosts.set(id,{parent,section,label:section?.querySelector("summary").textContent.trim()??"Properties"});
 return {id:field.name,row,section,parent,group:id};
});
const originalPropertyById=new Map(originalPropertyRows.map(entry=>[entry.id,entry]));
const customPropertySections=new Map();
const restrictedPropertySections=new Map();
const textPropertyNames=new Set(["text","textSize","textColor"]);
function propertyKeyButton(name,handler){
 const button=action("Record keyframe","Plus",handler);
 button.classList.add("ui-property-keyframe");button.replaceChildren();button.title=tr("Record keyframe");
 button.setAttribute("aria-label",tr("Record keyframe")+" · "+name);
 return button;
}
const keyframeButtons=new Map();
const animatedFields=new Set(Object.values(animationProperties).flat());
for(const field of fields){
 if(!animatedFields.has(field.name))continue;
 const label=field.closest("label"),caption=label.querySelector("span");
 caption.id="ui-editor-property-label-"+field.name;
 field.setAttribute("aria-labelledby",caption.id);
 const insert=propertyKeyButton(field.name,()=>{
  const original=selected(),value=posedNodes().find(item=>item.id===original?.id);
  const key=animationOptions(value).find(key=>animationFields(value,key).includes(field.name));
  if(key)animationEditor.recordEdits([{node:original,key,values:animationValues(value,key)}]);
 });
 insert.hidden=true;label.append(insert);
 keyframeButtons.set(field,insert);
}
const sharedTextProperties=new Set([...textPropertyNames,...Array.from(typography.querySelectorAll("[name]"),field=>field.name)]);
function propertyApplies(node,field){
 if(!node||modifierFields.has(field.name))return false;
 if(textPropertyNames.has(field.name)&&!isText(node.kind))return false;
 if(["hoverImage","pressedImage"].includes(field.name)&&node.kind!=="ImageButton")return false;
 if(field.name.startsWith("slice")&&node.scaleType!=="Slice")return false;
 if(field.name.startsWith("tile")&&node.scaleType!=="Tile")return false;
 return !restrictedPropertySections.get(originalPropertyById.get(field.name)?.section);
}
function componentLayoutKey(kind){return "roprofile.editor.component-layout.v1."+kind;}
function applyComponentPropertyLayout(group,kind){
 const layout=readLayout(componentLayoutKey(kind));
 const rows=new Map([...group.querySelectorAll(":scope>[data-component-property]")].map(row=>[row.dataset.componentProperty,row]));
 const primary=document.createElement("div");
 primary.className="ui-editor-component-properties";
 const hosts=new Map([["component",primary]]);
 for(const row of rows.values())primary.append(row);
 for(const entry of layout){
  if(entry.id==="$group:component"){group.append(primary);continue;}
  if(!entry.id.startsWith("$group:custom-"))continue;
  const id=entry.id.slice(7),section=document.createElement("details"),heading=document.createElement("summary");
  heading.textContent=entry.name;section.append(heading);group.append(section);
  restoreInspectorCategory(section,kind+":"+id);hosts.set(id,section);
 }
 if(!primary.parentElement)group.append(primary);
 for(const {id,group:target,hidden} of layout){
  const row=rows.get(id);
  if(row){row.hidden=hidden;(hosts.get(target)??primary).append(row);}
 }
}
function customizeProperties(){
 const node=selected();
 if(node&&isComponent(node.kind)){
  const key=componentLayoutKey(node.kind);
  const items=[...componentInspector.querySelectorAll("[data-component-property]")].map(row=>({
   id:row.dataset.componentProperty,group:"component",label:row.dataset.componentProperty
  }));
  openLayoutSettings({host:workbench,title:"Customize Properties",tr,action,control,groups:[["component",node.kind]],items,
   current:readLayout(key),groupControls:true,customGroups:true,apply(layout){
    try{localStorage.setItem(key,JSON.stringify(layout));}catch{}
    syncFields();
   }});
  return;
 }
 const groups=[...propertyHosts].map(([id,host])=>[id,host.label]);
 const items=inspectorProperties.map(({field,label})=>({id:field.name,group:originalPropertyById.get(field.name).group,label:label.querySelector("span")?.textContent??field.name}));
 openLayoutSettings({host:workbench,title:"Customize Properties",tr,action,control,groups,items,current:propertyLayout,groupControls:true,customGroups:true,apply(layout){
  propertyLayout=layout;
  try{localStorage.setItem(propertyVisibilityKey,JSON.stringify(layout));}catch{}
  applyPropertyOrder();syncFields();
 }});
}
function applyPropertyOrder(){
 if(!propertyLayout.length)return;
 const entries=new Map(propertyLayout.map(entry=>[entry.id,entry]));
 for(const [id,section] of customPropertySections){
  if(entries.has("$group:"+id))continue;
  section.remove();customPropertySections.delete(id);
 }
 const groups=new Map(propertyHosts);
 for(const [entryId,entry] of entries){
  if(!entryId.startsWith("$group:"))continue;
  const id=entryId.slice(7);
  if(id.startsWith("custom-")&&entry.name){
   let section=customPropertySections.get(id);
   if(!section){
    section=document.createElement("details");
    section.append(document.createElement("summary"),document.createElement("div"));
    section.lastElementChild.className="ui-editor-fields";
    customPropertySections.set(id,section);
   }
   section.firstElementChild.textContent=entry.name;
   restoreInspectorCategory(section,id);
   groups.set(id,{parent:section.lastElementChild,section});
  }
  const section=groups.get(id)?.section;
  if(section)form.append(section);
 }
 const rows=[...propertyLayout.map(({id})=>originalPropertyById.get(id)).filter(Boolean),...originalPropertyRows.filter(({id})=>!entries.has(id))];
 for(const original of rows){
  const target=groups.get(entries.get(original.id)?.group);
  // Keep original fields in the form and preserve each field's source applicability.
  (target&&target!==propertyHosts.get(original.group)?target.parent:original.parent).append(original.row);
 }
}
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
  const applicable=propertyApplies(node,field);
  const shown=applicable&&(query||!propertyLayout.some(item=>item.id===field.name&&item.hidden))&&(!basic||query||simpleProperties.has(field.name))&&(!query||searchText.includes(query))&&(!favorites||favoriteProperties.has(field.name))&&(!modified||node?.[field.name]!==defaults?.[field.name]);
  row.classList.toggle("is-filtered-property",!shown||(!editorPrefs.propertyAdvanced&&!query&&!simpleProperties.has(field.name)));
  row.classList.toggle("is-modified-property",node?.[field.name]!==defaults?.[field.name]);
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
  details.classList.toggle("is-filtered-property",Boolean(children.length&&children.every(({row})=>row.classList.contains("is-filtered-property"))));
 }
 propertyFeedback.textContent=(query||modified||favorites)&&!count?tr("No matching properties."):"";
}
propertySearch.oninput=inspectSearch;propertyMode.onchange=inspectSearch;
function propertyTargets(node,field){
 if(selection.size<2)return [node];
 const supports=commonProperties.has(field.name)?item=>!isComponent(item.kind):
  sharedTextProperties.has(field.name)&&isText(node.kind)?item=>isText(item.kind):null;
 return supports?nodes.filter(item=>selection.has(item.id)&&supports(item)):[node];
}
const propertyMenu=document.createElement("div");propertyMenu.className="ui-editor-context";propertyMenu.setAttribute("popover","auto");workbench.append(propertyMenu);
let propertyClipboard=null;
form.addEventListener("contextmenu",event=>{
 const metadata=inspectorProperties.find(({row})=>row.contains(event.target));
 const node=selected();
 if(!metadata||!propertyApplies(node,metadata.field)||!propertyMenu.showPopover||!editorPrefs.menus||event.shiftKey||event.target.closest("input,textarea,select"))return;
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
 const node=animationEditor.autoKey?posedNodes().find(item=>item.id===active):selected();
 const component=isComponent(node?.kind);
 form.hidden=propertyControls.hidden=!node||component;
 componentInspector.hidden=!component;
 remove.disabled=branchLua.disabled=!node;
 nest.disabled=!canContain(node?.kind);
 if(nest.disabled)nest.checked=false;
 if(!node)return;
 if(component){showComponentProperties(selected());return;}
 propertyClass.textContent=selection.size>1?selection.size+" · "+tr("Selected objects"):node.name+" · "+node.kind;
 typography.hidden=fontFaceSection.hidden=!isText(node.kind);
 textBoxSettings.hidden=node.kind!=="TextBox";
 buttonSettings.hidden=!["TextButton","ImageButton"].includes(node.kind);
 imageSettings.hidden=!isImage(node.kind);
 for(const [mode,prefixes] of [["Slice",["slice"]],["Tile",["tile"]]]){
  for(const field of fields.filter(field=>prefixes.some(prefix=>field.name.startsWith(prefix))))
   field.closest("label").hidden=node.scaleType!==mode;
 }
 for(const key of ["hoverImage","pressedImage"])form.elements[key].closest("label").hidden=node.kind!=="ImageButton";
 groupSettings.hidden=node.kind!=="CanvasGroup";
 listNotice.hidden=!layoutManaged(node);
 for(const key of ["x","y","xScale","yScale"])form.elements[key].disabled=!listNotice.hidden;
 branchLua.disabled=false;
 scrollSettings.hidden=node.kind!=="ScrollingFrame";
 videoSettings.hidden=node.kind!=="VideoFrame";
 for(const section of [typography,fontFaceSection,textBoxSettings,buttonSettings,imageSettings,groupSettings,scrollSettings,videoSettings]){
  restrictedPropertySections.set(section,section.hidden);
  if(section.hidden&&originalPropertyRows.some(item=>item.section!==section&&section.contains(item.row)))section.hidden=false;
 }
 for(const field of fields){
  if(navigationLinks.includes(field.name)){
   field.replaceChildren(new Option(tr("None"),""),...nodes.filter(candidate=>candidate.id!==node.id&&!isComponent(candidate.kind))
    .map(candidate=>new Option(candidate.name+" · #"+candidate.id,candidate.id)));
  }
  const key=animationEditor.activeClip&&animationOptions(node).find(key=>animationFields(node,key).includes(field.name));
  const keyButton=keyframeButtons.get(field);
  if(keyButton){
   keyButton.hidden=!key;
   keyButton.dataset.keyState=key?animationEditor.keyState(node.id,key):"";
  }
  const mixed=propertyTargets(node,field).some(item=>item[field.name]!==node[field.name]);
  if(field.type==="checkbox"){field.checked=node[field.name];field.indeterminate=mixed;}
  else field.value=mixed&&field.type==="number"?"":node[field.name]??"";
  const row=field.closest("label").closest(".ui-editor-color-field")??field.closest("label");
  row.classList.toggle("is-mixed-property",mixed);
  if(mixed)row.dataset.mixed=tr("Mixed values");else delete row.dataset.mixed;
  palettes.get(field)?.();
 }
 parentChoice.replaceChildren(new Option("ScreenGui",""),...removeNode(nodes,node.id).filter(item=>canParent(node.kind,item.kind)).map(item=>new Option(item.name,item.id)));
 parentChoice.value=node.parent??"";
 inspectSearch();
}
function renderOutput(){output.value=projectLuau(nodes,projects[current].screen,animationClips(),logicProcedures());renderStatus();}
function sync(){renderTree();syncFields();renderStage();renderOutput();if(animationEditor.dialog.open)animationEditor.refresh();}
let pendingPropertyPaint=0;
function change(){
 diagnostics.replaceChildren();
 if(nodes.length<100)renderStage();
 else if(!pendingPropertyPaint)pendingPropertyPaint=requestAnimationFrame(()=>{
  pendingPropertyPaint=0;renderStage();
 });
 renderOutput();save();
}
function updateSelection(){
 renderTree();syncFields();
 for(const layer of stage.querySelectorAll(".ui-editor-layer[data-node]")){
  const id=Number(layer.dataset.node);
  layer.classList.toggle("is-selected",!previewMode&&(id===active||selection.has(id)));
 }
 placeGizmo();
}
function select(id,keep=false,selectionOnly=false){
 if(id!==active){
  if(gradientDialog.open)gradientDialog.close();
  propertyScroll.scrollTop=0;
 }
 if(!keep){selection.clear();selectionAnchor=id;}
 active=id;animationEditor.reveal(id);
 for(let node=selected();node?.parent!=null;node=nodes.find(item=>item.id===node.parent))collapsed.delete(node.parent);
 if(selectionOnly)updateSelection();else sync();
}
function toggleSelection(id){
 if(active!==null&&!selection.size)selection.add(active);
 if(!selection.delete(id))selection.add(id);
 selectionAnchor=id;
 select(selection.has(id)?id:[...selection].at(-1)??null,true,true);
}
const imageAssetFields=new Set(["image","hoverImage","pressedImage","video",...scrollImages.map(([,key])=>key)]);
for(const field of fields){
 if(bounds[field.name]){const [min,max,step=1]=bounds[field.name];Object.assign(field,{min,max,step});}
 field.addEventListener("input",()=>{
  const node=selected();
  if(field.type==="number"&&!Number.isFinite(field.valueAsNumber))return;
  if(!node||isComponent(node.kind)||(field===name&&!field.value.trim())||imageAssetFields.has(field.name))return;
  const value=navigationLinks.includes(field.name)?Number(field.value)||null:field.type==="number"?clamp(field.name,field.valueAsNumber):field.type==="checkbox"?field.checked:field.value;
  const atMost={sliceLeft:"sliceRight",sliceTop:"sliceBottom",minWidth:"maxWidth",minHeight:"maxHeight",minText:"maxText"}[field.name];
  const atLeast={sliceRight:"sliceLeft",sliceBottom:"sliceTop",maxWidth:"minWidth",maxHeight:"minHeight",maxText:"minText"}[field.name];
  if((atMost&&value>node[atMost])||(atLeast&&value<node[atLeast]))return;
  const targets=propertyTargets(node,field);
  const key=animationEditor.autoKey&&animationOptions(node).find(key=>animationFields(node,key).includes(field.name));
  if(key){
   const posed=posedNodes();
   const before=targets.map(item=>posed.find(source=>source.id===item.id));
   animationEditor.captureChanges(before,before.map(item=>({...item,[field.name]:value})));
   return;
  }
  for(const item of targets)item[field.name]=value;
  palettes.get(field)?.();
  if(field===name)renderTree();
  if(selection.size>1&&field.type!=="number")syncFields();
  change();
 });
 if(imageAssetFields.has(field.name))field.addEventListener("change",()=>{
  const node=selected(),asset=parseImageAsset(field.value);
  const allowed=field===image?isImage(node?.kind):field.name==="video"?node?.kind==="VideoFrame":
   scrollImages.some(([,key])=>key===field.name)?node?.kind==="ScrollingFrame":node?.kind==="ImageButton";
  if(!allowed)return;
  if(field.value.trim()&&(!asset||asset.store)){
   projectStatus.textContent=tr(field.name==="video"?"Enter a Roblox video asset ID.":asset?.store?"Use the verified Image ID for export.":"Enter a Roblox Image ID or asset URI.");
   return;
  }
  node[field.name]=asset?.id??"";field.value=node[field.name];projectStatus.textContent="";change();
 });
 if(!imageAssetFields.has(field.name))field.addEventListener("change",syncFields);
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
 if(event.target.closest(".ui-editor-row-insert"))return;
 const id=Number(button.dataset.node),ordered=[...tree.querySelectorAll("[data-node]")].map(row=>Number(row.dataset.node));
 if(event.shiftKey&&ordered.includes(selectionAnchor)){
  const [start,end]=[ordered.indexOf(selectionAnchor),ordered.indexOf(id)].sort((a,b)=>a-b);
  selection.clear();for(const key of ordered.slice(start,end+1))selection.add(key);
  select(id,true,true);
 }else if(event.ctrlKey||event.metaKey){
  toggleSelection(id);
 }else select(id,false,true);
 tree.querySelector(`[data-node="${active}"]`)?.focus();
});
tree.addEventListener("keydown",event=>{
 if(event.target.dataset.node===String(active)){
  if(event.key==="F2"){event.preventDefault();renameObject();return;}
  if((event.ctrlKey||event.metaKey)&&(event.code==="KeyD"||event.key.toLowerCase()==="d")){event.preventDefault();duplicateObject();return;}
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
 const distance=snapping.checked?step()*(event.shiftKey?5:1):event.shiftKey?10:1;
 const before=animationEditor.autoKey?posedNodes().find(item=>item.id===active):null,node=before?{...before}:selected();
 for(const [key,delta] of [["x",direction[0]],["y",direction[1]]]){
  if(!delta)continue;
  const origin=snapping.checked?Math.round(node[key]/step())*step():node[key];
  node[key]=clamp(key,origin+delta*distance);
 }
 if(before)animationEditor.captureChanges([before],[node]);else{syncFields();change();}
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
 const desktop=dialog.matches(".is-docked,.is-workspace-pane")||editorPrefs.floatPanels&&matchMedia("(min-width: 900px) and (pointer:fine)").matches;
 const heading=dialog.querySelector("h2,h3");
 const key=()=> "roprofile.ui-editor.panel."+title+(workspaceMode==="design"?"":"."+workspaceMode);
 if(!floatingPanels.has(dialog)){
  floatingPanels.add(dialog);
  const existingHeader=heading.parentElement.tagName==="HEADER"?heading.parentElement:null;
  const header=existingHeader??document.createElement("header");
  header.classList.add("ui-editor-panel-header");
  const tools=document.createElement("details");
  tools.className="ui-editor-panel-options";
  const options=document.createElement("summary");
  options.textContent="…";options.setAttribute("aria-label",tr("Panel options"));
  let restoreBox;
  const resetPosition=()=>{
   try{localStorage.removeItem(key());}catch{}
   resetGeometry();
   tools.open=false;
  };
  const reset=action("Reset panel position","Refresh",resetPosition);
  function resetGeometry(){
   restoreBox=null;
   dialog.classList.remove("is-window-maximized");
   maximize.setAttribute("aria-pressed","false");
   setMaximizeLabel(false);
   dialog.style.removeProperty("width");dialog.style.removeProperty("height");
   if(dialog.open&&!dialog.matches(":modal"))place();
  }
  const maximize=action("Maximize window","Maximize",()=>{
   if(dialog.matches(":modal"))return;
   if(restoreBox){
    const {left,top,width,height}=restoreBox;restoreBox=null;
    dialog.style.width=width+"px";dialog.style.height=height+"px";place(left,top);
   }else{
    restoreBox=dialog.getBoundingClientRect();
    dialog.style.width=workbench.clientWidth-16+"px";
    dialog.style.height="var(--floating-max-height)";
    place(0,0);
   }
   dialog.classList.toggle("is-window-maximized",Boolean(restoreBox));
   maximize.setAttribute("aria-pressed",String(Boolean(restoreBox)));
   setMaximizeLabel(Boolean(restoreBox));
   tools.open=false;
  });
  function setMaximizeLabel(maximized){
   const label=tr(maximized?"Restore window":"Maximize window");
   maximize.lastChild.textContent=label;
   maximize.setAttribute("aria-label",label);
  }
  dialog.addEventListener("close",()=>{if(restoreBox)resetGeometry();});
  const commands=document.createElement("div");
  commands.className="ui-editor-panel-commands";
  commands.append(maximize,reset);
  tools.append(options,commands);
  const close=action("Close","Close",()=>{
   const dismiss=dialog.querySelector("button[data-panel-dismiss]");
   if(dismiss)dismiss.click();else dialog.close();
  });
  compactAction(close);
  const iconName={"image-toolbox":"Image",templates:"EditorTemplates",insert:"Plus",grid:"Grid",color:"Edit",fonts:"Message",
   gradient:"Image",responsive:"EditorResponsive",devices:"Monitor",shortcuts:"Help",screen:"Monitor","editor-settings":"Settings"}[title]??"Layers";
  if(!heading.querySelector(".rp-tool-icon"))addIcon(heading,iconName);
  if(!existingHeader)heading.before(header);
  header.append(heading,tools,close);
  for(const button of dialog.querySelectorAll("button")){
   if(button!==close&&!button.closest(".ui-logic-procedures")&&button.textContent.trim()===tr("Close")){button.dataset.panelDismiss="true";button.hidden=true;}
  }
  dialog.dataset.panelKey=key();dialog.classList.add("ui-editor-floating");
  dialog.addEventListener("editor-reset-panel",resetPosition);
  dialog.addEventListener("close",()=>{tools.open=false;});
  const raise=()=>{dialog.style.zIndex=String(++panelLayer);};
  dialog.addEventListener("pointerdown",raise);
  dialog.addEventListener("focusin",raise);
  let drag;
  heading.addEventListener("pointerdown",event=>{
   if(event.button!==0||restoreBox||dialog.matches(":modal,.is-docked,.is-workspace-pane"))return;
   event.preventDefault();
   const box=dialog.getBoundingClientRect();
   drag=[event.clientX-box.left,event.clientY-box.top];heading.setPointerCapture(event.pointerId);
  });
  heading.addEventListener("pointermove",event=>{if(drag)place(event.clientX-drag[0],event.clientY-drag[1]);});
  heading.addEventListener("lostpointercapture",()=>{
   if(!drag)return;drag=null;
   const {left,top}=dialog.getBoundingClientRect();
   if(editorPrefs.rememberPanels)try{localStorage.setItem(key(),JSON.stringify([left,top,dialog.offsetWidth,dialog.offsetHeight]));}catch{}
  });
  dialog.addEventListener("keydown",event=>{
   if(event.key==="Escape"&&tools.open){event.preventDefault();event.stopPropagation();tools.open=false;options.focus();return;}
   if(event.key==="Escape"&&!event.defaultPrevented){event.preventDefault();event.stopPropagation();close.click();}
  });
  const keepPanelVisible=()=>{
   if(!dialog.open||dialog.matches(":modal"))return;
   const {left,top}=dialog.getBoundingClientRect();
   place(left,top);
  };
  dialog.classList.add("ui-editor-panel-resizable");
  dialog.style.setProperty("--panel-min-width",(["asset-library","devices","editor-settings"].includes(title)?360:260)+"px");
  const resizeFrame=document.createElement("div");
  resizeFrame.className="ui-editor-window-resize-frame";resizeFrame.setAttribute("aria-hidden","true");
  dialog.append(resizeFrame);
  new ResizeObserver(([entry])=>{
   const {inlineSize,blockSize}=entry.borderBoxSize[0];
   resizeFrame.style.width=inlineSize+"px";
   resizeFrame.style.height=blockSize+"px";
  }).observe(dialog,{box:"border-box"});
  for(const edge of ["n","ne","e","se","s","sw","w","nw"]){
   const handle=document.createElement("span");
   handle.className="ui-editor-window-grip";handle.dataset.edge=edge;handle.setAttribute("aria-hidden","true");
   resizeFrame.append(handle);
   let resize;
   handle.onpointerdown=event=>{
    if(event.button!==0||restoreBox)return;
    event.preventDefault();handle.setPointerCapture(event.pointerId);
    resize={box:dialog.getBoundingClientRect(),x:event.clientX,y:event.clientY};
   };
   handle.onpointermove=event=>{
    if(!resize)return;
    const {box,x,y}=resize,dx=event.clientX-x,dy=event.clientY-y;
    if(/[ew]/.test(edge))dialog.style.width=box.width+(edge.includes("w")?-dx:dx)+"px";
    if(/[ns]/.test(edge))dialog.style.height=box.height+(edge.includes("n")?-dy:dy)+"px";
    place(edge.includes("w")?box.right-dialog.offsetWidth:box.left,edge.includes("n")?box.bottom-dialog.offsetHeight:box.top);
   };
   handle.onlostpointercapture=()=>{
    if(!resize)return;
    resize=null;
    const {left,top,width,height}=dialog.getBoundingClientRect();
    if(editorPrefs.rememberPanels)try{localStorage.setItem(key(),JSON.stringify([left,top,width,height]));}catch{}
   };
  }
  window.addEventListener("resize",keepPanelVisible);
  document.addEventListener("fullscreenchange",keepPanelVisible);
 }
 if(!desktop){
  dialog.style.removeProperty("width");dialog.style.removeProperty("height");
  dialog.showModal();focus?.focus({preventScroll:true});return;
 }
 if(dialog.dataset.panelKey!==key()){
  dialog.style.removeProperty("width");dialog.style.removeProperty("height");
  dialog.dataset.panelKey=key();
 }
 dialog.show();dialog.style.zIndex=String(++panelLayer);
 let saved;
 if(editorPrefs.rememberPanels)try{saved=JSON.parse(localStorage.getItem(key()));}catch{}
 const [x,y,width,height]=Array.isArray(saved)?saved:[];
 if(Number.isFinite(width)&&width>=260)dialog.style.width=width+"px";
 if(Number.isFinite(height)&&height>=170)dialog.style.height=height+"px";
 place(x,y);focus?.focus({preventScroll:true});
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
function storeImageReference(asset,textureId){
 // Roblox Image accepts uploaded Decal and Image asset IDs.
 return asset?.store?parseImageAsset(textureId||asset.id):asset;
}
function toolboxImage(){
 const asset=parseImageAsset(toolboxId.value);
 if(!asset?.store)return asset;
 const id=toolboxListing?.storeId===asset.id?toolboxListing.imageId:"";
 return storeImageReference(asset,id);
}
function previewToolbox(){
 const asset=parseImageAsset(toolboxId.value);
 toolboxPreview.replaceChildren();storeLink.hidden=!asset;
 const image=toolboxImage();
 if(asset){
  storeLink.href="https://create.roblox.com/store/asset/"+asset.id;
  rememberToolbox("Recent",image.id);
  const result=document.createElement("div");result.style.height="100%";
  toolboxPreview.append(result);showImageThumbnail(result,{image:image.id,scaleType:"Fit"},true);
 }
 toolboxStatus.textContent=!asset?tr("Enter a Roblox Image ID or asset URI."):tr("Image asset ID")+" · "+image.id;
}
function applyToolbox(kind,position,asset=toolboxImage()){
 if(!asset||asset.store){previewToolbox();return;}
 if(!kind){
  const node=selected();
  if(!node||!isImage(node.kind)){toolboxStatus.textContent=tr("Select an ImageLabel or ImageButton.");return;}
  node.image=asset.id;sync();save();
 }else{
  const failure=capacityError(nodes,[{kind}]);
  if(failure){toolboxStatus.textContent=usageMessage(failure);return;}
  const used=new Set(nodes.map(node=>node.id));let id=1;
  while(used.has(id))id++;
  const parent=position?position.parent??null:nest.checked?selected()?.id??null:null;
  const host=nodes.find(node=>node.id===parent);
  if(!canParent(kind,parent===null?null:host?.kind))return;
  nodes=[...nodes,{...makeNode(id,kind,parent),...position,radius:0,image:asset.id}];
  select(id);save();
 }
 rememberToolbox("Recent",asset.id);
 imageToolbox.close();return true;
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
let storeItems=[],nextStorePage="",storeGeneration=0,storeRequest;
const stopStoreSearch=()=>{
 storeRequest?.abort();
 storeRequest=null;
 storeGeneration++;
};
const storeNext=action("Next page","ChevronRight",()=>{if(nextStorePage)void loadStore(nextStorePage);});
const storeSearch=action("Search","Search",()=>void loadStore());
async function loadStore(token=""){
 const query=toolboxFilter.value.trim();
 if(toolboxSource.value!=="Creator Store"||query.length<2||storeRequest)return;
 const generation=++storeGeneration;
 storeSearchStatus.textContent=tr("Searching Creator Store…");
 storeRequest=new AbortController();
 storeSearch.disabled=storeNext.disabled=true;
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
  imageToolbox.scrollTop=0;
  storeSearchStatus.textContent="";
  showToolboxResults();
 }catch(error){
  if(generation!==storeGeneration)return;
  storeSearchStatus.textContent=tr(error.message==="429"?"Creator Store rate limit reached.":"Creator Store search unavailable.");
 }finally{
  if(generation===storeGeneration){
   storeRequest=null;storeSearch.disabled=false;storeNext.disabled=!nextStorePage;
  }
 }
}
function refreshToolboxSearch(){
 stopStoreSearch();
 storeItems=[];nextStorePage="";storeNext.disabled=true;
 storeSearch.disabled=toolboxFilter.value.trim().length<2;
 storeSearchStatus.textContent=toolboxSource.value==="Creator Store"?tr(storeSearch.disabled?"Enter at least 2 characters.":"Press Enter or Search to find assets."):"";
 showToolboxResults();
}
function showToolboxResults(){
 const source=toolboxSource.value,query=toolboxFilter.value.trim().toLowerCase();
 toolboxManual.hidden=source!=="Insert by ID";
 toolboxFilterLabel.hidden=toolboxResults.hidden=!toolboxManual.hidden;
 const store=source==="Creator Store";
 for(const control of [storeSortLabel,storeVerifiedLabel,storeSearch,storeSearchStatus])control.hidden=!store;
 storeNext.hidden=!store||!nextStorePage;
 toolboxResults.classList.toggle("ui-library-results",store);
 const items=store?storeItems:source==="RoProfile Assets"?assetCatalog.map(item=>({...item,value:"https://create.roblox.com/store/asset/"+item.storeId})):
  (toolboxHistory[source]??[]).map(value=>({value}));
 toolboxResults.replaceChildren();
 for(const item of items.filter(item=>store||[item.value,item.name,item.author,item.category,item.description,...(item.tags??[])].join(" ").toLowerCase().includes(query)).slice(0,40)){
  const asset=parseImageAsset(item.value);
  const image=asset.store?parseImageAsset(typeof item.imageId==="string"?item.imageId:""):asset;
  const usable=storeImageReference(asset,image&&!image.store?image.id:"");
  const creatorHref=/^[1-9]\d{0,17}$/.test(item.creatorId??"")?
   item.creatorType==="user"?"https://www.roblox.com/users/"+item.creatorId+"/profile":
   item.creatorType==="group"?"https://www.roblox.com/communities/"+item.creatorId:"":"";
  const listingHref="https://create.roblox.com/store/asset/"+asset.id;
  const thumb=document.createElement("span");thumb.className="ui-editor-toolbox-thumb";
  thumb.setAttribute("aria-hidden","true");
  showImageThumbnail(thumb,{image:usable?.id||asset.id,scaleType:"Fit"},true);
  const selectResult=()=>{
   toolboxListing=asset.store?{storeId:asset.id,imageId:usable?.id??""}:null;
   toolboxId.value=item.value;previewToolbox();
   for(const card of toolboxResults.querySelectorAll(".ui-library-card"))card.setAttribute("aria-pressed",String(card===button));
  };
  const button=action("", "Image",selectResult);
  const name=item.name||"#"+asset.id,caption=name+(item.author?" · "+item.author:"");
  const row=document.createElement("div");
  if(store){
   const title=document.createElement("span");
   title.textContent=name;
   button.classList.add("ui-library-card");
   button.setAttribute("aria-label",caption);button.title=caption;
   button.setAttribute("aria-pressed",String(toolboxId.value===item.value));
   button.replaceChildren(thumb,title);
   row.className="ui-editor-toolbox-store-card";
   row.dataset.imageStatus="ready";
   row.dataset.listingId=asset.id;
   row.append(button);
   const author=document.createElement(creatorHref?"a":"small");
   author.textContent=item.author??"";
   author.title=author.textContent;
   if(creatorHref){
    author.href=creatorHref;author.target="_blank";author.rel="noopener noreferrer";
    author.addEventListener("dragstart",event=>{event.preventDefault();event.stopPropagation();});
   }
   row.append(author);

  }else{
   button.append(caption);
   row.append(thumb,button);
  }
  bindAssetDrag(row,imageDragType,usable.id,()=>thumb,event=>event.target.closest("a"));
  const showContext=(x,y)=>{
   const favoriteValue=usable?.id??item.value;
   openEditorContext([
    ["Apply to selected object","Check",()=>applyToolbox(undefined,undefined,usable),!usable||!isImage(selected()?.kind)],
    ["Insert ImageLabel","Plus",()=>applyToolbox("ImageLabel",undefined,usable),!usable],
    ["Insert ImageButton","Plus",()=>applyToolbox("ImageButton",undefined,usable),!usable],
    ["Copy Asset ID","Copy",()=>copyToolboxId(usable??asset)],
    [toolboxHistory.Favorites.includes(favoriteValue)?"Remove from Favorites":"Add to Favorites","Star",()=>{
     rememberToolbox("Favorites",favoriteValue,true);
     if(source==="Favorites")showToolboxResults();
    }],
    ["Open in Creator Store","Link",()=>window.open(listingHref,"_blank","noopener,noreferrer"),!asset.store],
    ["Open Creator Profile","UserID",()=>window.open(creatorHref,"_blank","noopener,noreferrer"),!creatorHref]
   ],x,y,button,imageToolbox);
  };
  row.addEventListener("contextmenu",event=>{
   if(!editorPrefs.menus||event.shiftKey)return;
   event.preventDefault();showContext(event.clientX,event.clientY);
  });
  row.addEventListener("keydown",event=>{
   if(!editorPrefs.menus||!(event.key==="ContextMenu"||event.shiftKey&&event.key==="F10"))return;
   event.preventDefault();
   const box=button.getBoundingClientRect();showContext(box.left,box.bottom);
  });
  toolboxResults.append(row);
 }
 if(!toolboxResults.childElementCount&&(!store||!storeSearchStatus.textContent))toolboxResults.textContent=tr("No matching assets.");
}
toolboxSource.onchange=refreshToolboxSearch;toolboxFilter.oninput=refreshToolboxSearch;
storeSort.onchange=refreshToolboxSearch;storeVerified.onchange=refreshToolboxSearch;
toolboxFilter.addEventListener("keydown",event=>{
 if(event.key!=="Enter"||event.isComposing||event.repeat||toolboxSource.value!=="Creator Store")return;
 event.preventDefault();event.stopPropagation();void loadStore();
});
imageToolbox.addEventListener("close",stopStoreSearch);
toolboxId.addEventListener("input",()=>{toolboxListing=null;});
toolboxId.addEventListener("keydown",event=>{
 if(event.key!=="Enter")return;
 event.preventDefault();event.stopPropagation();previewToolbox();
});
toolboxControls.append(toolboxSourceLabel,toolboxFilterLabel,storeSearch,storeSortLabel,storeVerifiedLabel);
toolboxControls.after(storeSearchStatus,toolboxResults,storeNext);
async function copyToolboxId(asset){
 if(!asset)return;
 try{await navigator.clipboard.writeText(asset.id);toolboxStatus.textContent=tr("Copied!");}
 catch{toolboxStatus.textContent=tr("Asset ID")+": "+asset.id;}
}
toolboxActions.prepend(action("Copy Asset ID","Copy",()=>copyToolboxId(toolboxImage())),action("Toggle favorite","Image",()=>{
 const asset=toolboxImage();
 if(!asset)return;
 rememberToolbox("Favorites",asset.store?"https://create.roblox.com/store/asset/"+asset.id:asset.id,true);
 showToolboxResults();
}));
async function openImageToolbox(){
 showPanel(imageToolbox,"image-toolbox",toolboxSource);
 if(!imageToolbox.open)return;
 imageToolbox.scrollTop=0;
 if(toolboxSource.value==="Creator Store"&&storeItems.length){
  storeSearch.disabled=false;storeNext.disabled=!nextStorePage;storeSearchStatus.textContent="";showToolboxResults();
 }else refreshToolboxSearch();
 try{
  const response=await fetch("/assets/roprofile-assets.json",{signal:AbortSignal.timeout(3000)});
  if(response.ok)assetCatalog=readAssetCatalog(await response.json());
 }catch{}
 if(imageToolbox.open&&toolboxSource.value==="RoProfile Assets")showToolboxResults();
}
const imageDragType="application/x-roprofile-image-id";
const libraryDragType="application/x-roprofile-library-image";
function guiDropTarget(event,kind){
 const ratio=stage.getBoundingClientRect().width/dimensions()[0];
 const guis=new Map(projectGui(nodes).map(node=>[node.id,node]));
 for(let layer=event.target.closest(".ui-editor-layer");layer;layer=layer.parentElement.closest(".ui-editor-layer")){
  const id=Number(layer.dataset.node),host=guis.get(id),geometry=renderedGeometry.get(layer);
  if(!host||!geometry||!canParent(kind,host.kind)||isLocked(id))continue;
  const box=layer.getBoundingClientRect(),scale=ratio*geometry.ownScale*geometry.ancestorScale;
  if(!scale)continue;
  const [w,h]=geometry.size;
  const [x,y]=rotateVector([(event.clientX-box.left-box.width/2)/scale,(event.clientY-box.top-box.height/2)/scale],
   -parentRotation(host)-host.rotation);
  const [left,,top]=paddingInsets(host,...geometry.childSize);
  const scroll=layer.querySelector(":scope>.ui-editor-scroll");
  const unit=scroll?.offsetWidth/Math.max(1,w);
  const [sx,sy]=unit?[scroll.scrollLeft/unit,scroll.scrollTop/unit]:[0,0];
  return {layer,position:{parent:id,x:clamp("x",x+w/2-left+sx),y:clamp("y",y+h/2-top+sy)}};
 }
 return null;
}
function clearLibraryDrop(){stage.querySelector(".is-library-drop-target")?.classList.remove("is-library-drop-target");}
stage.addEventListener("dragover",event=>{
 const types=event.dataTransfer.types;
 if(previewMode||![libraryDragType,imageDragType].some(type=>types.includes(type)))return;
 event.preventDefault();
 clearLibraryDrop();guiDropTarget(event,"ImageLabel")?.layer.classList.add("is-library-drop-target");
});
stage.addEventListener("dragleave",event=>{if(!stage.contains(event.relatedTarget))clearLibraryDrop();});
workbench.addEventListener("dragend",clearLibraryDrop);
stage.addEventListener("drop",event=>{
 const transfer=event.dataTransfer,types=transfer.types;
 const type=[libraryDragType,imageDragType].find(kind=>types.includes(kind));
 if(previewMode||!type)return;
 event.preventDefault();
 clearLibraryDrop();
 const asset=parseImageAsset(transfer.getData(type));
 if(!asset||asset.store||type===libraryDragType&&!packagedImage(asset.id))return;
 const target=guiDropTarget(event,"ImageLabel");
 const rect=stage.getBoundingClientRect(),[width,height]=dimensions();
 const [left,top]=screenPreviewRegions(width,height,currentScreen().ScreenInsets).layout;
 const position=target?.position??{
  x:clamp("x",(event.clientX-rect.left)/rect.width*width-left),
  y:clamp("y",(event.clientY-rect.top)/rect.height*height-top)
 };
 if(applyToolbox("ImageLabel",position,asset)&&type===libraryDragType)assetLibrary.dropped(asset.id);
});
let insertTarget;
const canInsertChild=kind=>[...kinds,...Object.keys(componentSchemas)].some(child=>canParent(child,kind));
function openInsert(parent){
 insertTarget=Number.isInteger(parent)?parent:undefined;
 insertQuery.value="";filterInsertCards();
 showPanel(insertDialog,"insert",insertQuery);
}
const insertQuick=action("Insert object","Plus",openInsert);
insertQuick.classList.add("ui-editor-insert-quick");
explorerTools.append(insertQuick);


function appendObject(kind,parent,props){
 const failure=capacityError(nodes,[{kind}]);
 if(failure){status.textContent=usageMessage(failure);return;}
 const used=new Set(nodes.map(item=>item.id));
 let id=1;while(used.has(id))id++;
 const host=nodes.find(node=>node.id===parent);
 if(!canParent(kind,parent===null?null:host?.kind))return;
 const next=isComponent(kind)?makeComponent(id,kind,parent,props):{...makeNode(id,kind,parent),radius:0};
 collapsed.delete(parent);nodes=[...nodes,next];status.textContent="";select(id);save();
}
function insertionParent(kind){
 if(insertTarget!==undefined)return insertTarget;
 const node=selected();
 return node&&(nest.checked||isComponent(kind))?node.id:null;
}
const [insertQueryLabel,insertQuery]=control("insert-query","Search classes","search");
insertQuery.placeholder=tr("Search classes");
const insertCatalogue=document.createElement("div");insertCatalogue.className="ui-editor-insert-catalogue";
const classHelp={Frame:"Group interface elements",ScrollingFrame:"Scroll through content",CanvasGroup:"Compose a group with shared opacity",
 TextLabel:"Display text",TextButton:"Trigger an action with text",TextBox:"Accept text input",ImageLabel:"Display an image",
 ImageButton:"Trigger an action with an image",ViewportFrame:"Preview 3D content in Roblox",VideoFrame:"Play video in Roblox"};
const insertGroups=[["Containers",["Frame","ScrollingFrame","CanvasGroup"]],
 ["Text and controls",["TextLabel","TextButton","TextBox"]],
 ["Images and media",["ImageLabel","ImageButton","ViewportFrame","VideoFrame"]],
 ["Appearance modifiers",["UICorner","UIStroke","UIGradient"]],
 ["Layouts",Object.keys(layoutSchemas)],
 ["Constraints",["UIAspectRatioConstraint","UISizeConstraint","UITextSizeConstraint"]],
 ["Sizing and spacing",["UIScale","UIPadding","UIFlexItem"]],["Scripts",["LocalScript","ModuleScript"]]];
for(const [label,group] of insertGroups){
 const section=document.createElement("section"),title=document.createElement("h3");
 title.textContent=tr(label);section.append(title);insertCatalogue.append(section);
 for(const kind of group){
  const button=action(kind,classIcon(kind),()=>{
   appendObject(kind,insertionParent(kind));insertDialog.close();
  });
  const description=document.createElement("small");
  description.className="ui-editor-class-description";
  description.textContent=tr(classHelp[kind]??"");
  button.setAttribute("aria-label",kind);
  button.append(description);
  button.dataset.kind=kind;section.append(button);
 }
}
const insertNoResults=document.createElement("p");insertNoResults.textContent=tr("No matching objects.");
insertNoResults.hidden=true;insertCatalogue.append(insertNoResults);
function filterInsertCards(){
 const query=insertQuery.value.trim().toLowerCase();
 let matches=0;
 for(const section of insertCatalogue.querySelectorAll("section")){
  let count=0;
  for(const button of section.querySelectorAll("[data-kind]")){
   const kind=button.dataset.kind,parent=insertionParent(kind);
   button.hidden=!canParent(kind,nodes.find(node=>node.id===parent)?.kind??null)||
    !kind.toLowerCase().includes(query);
   if(!button.hidden)count++;
  }
  matches+=count;section.hidden=!count;
 }
 insertNoResults.hidden=matches!==0;
}
insertQuery.addEventListener("input",filterInsertCards);
nest.addEventListener("change",filterInsertCards);
insertDialog.insertBefore(insertQueryLabel,add);insertDialog.insertBefore(insertCatalogue,add);
add.hidden=true;

const templates=document.createElement("div"),templatesTitle=document.createElement("h2");
templatesTitle.textContent=tr("Object templates");addIcon(templatesTitle,"EditorTemplates");
const [templateSearchLabel,templateSearch]=control("template-search","Search templates","search");
const [templateLabel,templateChoice]=control("template-choice","Template","select");
const [categoryLabel,categoryChoice]=control("template-category","Template category","select",["All categories","Controls","Feedback","Panels","Commerce","Navigation","Local templates"]);
const thumbnail=document.createElement("div");thumbnail.className="ui-template-thumbnail";thumbnail.setAttribute("aria-hidden","true");
function showThumbnail(template,thumbnail){
 thumbnail.replaceChildren();thumbnail.hidden=!template;
 if(!template)return;
 const root=template.nodes[0],layers=new Map(),boxes=new Map();
 const [rootWidth,rootHeight]=logicalNodeSize(root,...dimensions());
 const preview=document.createElement("div");preview.className="ui-template-preview";
 preview.style.aspectRatio=rootWidth+" / "+rootHeight;
 preview.style.width=Math.min(100,rootWidth/rootHeight*31)+"%";
 thumbnail.append(preview);
 for(const node of projectGui(template.nodes)){
  const box=layers.get(node.parent),[pw,ph]=boxes.get(node.parent)??[rootWidth,rootHeight];
  const [width,height]=box?logicalNodeSize(node,pw,ph):[pw,ph];
  const layer=document.createElement("span");layer.className="ui-template-layer";
  const x=node.x+node.xScale*pw-width*node.anchorX,y=node.y+node.yScale*ph-height*node.anchorY;
  Object.assign(layer.style,{left:(box?100*x/pw:0)+"%",top:(box?100*y/ph:0)+"%",
   width:100*width/pw+"%",height:100*height/ph+"%",background:objectGradient(node)?
    gradientPaint(node,node.color,node.transparency,node.gradientRotation):`color-mix(in srgb, ${node.color} ${(1-node.transparency)*100}%, transparent)`,
   color:node.textColor,fontSize:(node.textSize/rootWidth*100)+"cqw",borderRadius:Math.min(6,node.radius/2)+"px",textAlign:isText(node.kind)?node.horizontal.toLowerCase():"",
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
const templateCards=document.createElement("div");templateCards.className="ui-editor-template-cards";
const templateDragType="application/x-roprofile-template";
let draggedTemplate;
let matches=[];
function showTemplate(){
 const template=matches[Number(templateChoice.value)];
 showThumbnail(template,thumbnail);
 [...templateCards.children].forEach((card,index)=>card.setAttribute("aria-pressed",String(matches[index]===template)));
 templateSummary.textContent=template?template.nodes.map(node=>node.name+" · "+node.kind).join(" / "):tr("No matching templates.");
 insertTemplate.disabled=exportTemplate.disabled=!template;removeTemplate.disabled=!localTemplates.includes(template);
}
function renderTemplates(){
 const query=templateSearch.value.trim().toLocaleLowerCase();
 const category=categoryChoice.value;
 matches=[...builtinTemplates.map(item=>({...item,name:tr(item.name)})),...localTemplates]
  .filter(item=>(category==="All categories"||category===(item.category??"Local templates"))&&item.name.toLocaleLowerCase().includes(query));
 templateChoice.replaceChildren(...matches.map((item,i)=>new Option(item.name,String(i))));
 templateCards.replaceChildren(...matches.map((item,index)=>{
  const card=action(item.name,"EditorTemplates",()=>{templateChoice.value=String(index);showTemplate();});
  const artwork=document.createElement("span");artwork.className="ui-template-thumbnail";artwork.setAttribute("aria-hidden","true");
  showThumbnail(item,artwork);card.prepend(artwork);
  card.draggable=true;
  card.addEventListener("dblclick",()=>insertTemplate.click());
  card.addEventListener("dragstart",event=>{
   draggedTemplate=item;event.dataTransfer.effectAllowed="copy";event.dataTransfer.setData(templateDragType,"template");
  });
  card.addEventListener("dragend",()=>{draggedTemplate=null;});
  return card;
 }));
 showTemplate();
}
function insertSelectedTemplate(template,position){
 if(!template)return;
 const node=selected(),parent=nest.checked&&canContain(node?.kind)?node.id:null;
 const {parent:dropParent=null,...point}=position??{};
 const content=position?template.nodes.map((item,index)=>index===0?{...item,...point}:item):template.nodes;
 const branch=migrateComponents(content);
 const result=insertBranch(nodes,branch,position?dropParent:parent);
 if(!result){projectStatus.textContent=usageMessage(capacityError(nodes,branch)??["Cannot insert branch here"]);return;}
 nodes=result.nodes;select(result.id);save();
}
const insertTemplate=action("Insert template","Plus",()=>insertSelectedTemplate(matches[Number(templateChoice.value)]));
stage.addEventListener("dragover",event=>{
 if(!previewMode&&draggedTemplate&&event.dataTransfer.types.includes(templateDragType))event.preventDefault();
});
stage.addEventListener("drop",event=>{
 if(previewMode||!draggedTemplate||!event.dataTransfer.types.includes(templateDragType))return;
 event.preventDefault();
 const box=stage.getBoundingClientRect(),[width,height]=dimensions();
 const [left,top]=screenPreviewRegions(width,height,currentScreen().ScreenInsets).layout;
 const target=guiDropTarget(event,draggedTemplate.nodes[0].kind);
 insertSelectedTemplate(draggedTemplate,{...(target?.position??{x:clamp("x",(event.clientX-box.left)/box.width*width-left),
  y:clamp("y",(event.clientY-box.top)/box.height*height-top)}),xScale:0,yScale:0});
 draggedTemplate=null;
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
 let data,failure;
 if(file.size>fileLimit)failure=["File size limit exceeded (bytes)",file.size,fileLimit];
 else try{if(file.name.toLowerCase().endsWith(".rpui"))data=decodeProject(await file.text(),error=>{failure=error;});}catch{}
 if(data?.kind!=="branch"){templateSummary.textContent=usageMessage(failure??["Choose a valid RoProfile branch file."]);return;}
 if(storeTemplates([...localTemplates,data])){
  templateSearch.value="";categoryChoice.value="Local templates";renderTemplates();
  templateChoice.value=String(matches.length-1);showTemplate();
 }
};
templateLabel.hidden=true;
thumbnail.classList.add("ui-template-selected-preview");
const templateTools=document.createElement("div");templateTools.className="ui-editor-template-tools";
templateTools.append(insertTemplate,saveTemplate,exportTemplate,importTemplate,removeTemplate);
templates.append(templateSearchLabel,categoryLabel,templateLabel,templateCards,thumbnail,templateSummary,templateTools,templateFile);
templates.className="ui-editor-templates";
const templatesDialog=document.createElement("dialog");
templatesDialog.className="rp-color-dialog ui-editor-templates-dialog";
templatesDialog.setAttribute("aria-label",tr("Object templates"));
templatesDialog.append(templatesTitle,templates,action("Close","Close",()=>templatesDialog.close()));
workbench.append(templatesDialog);
function openTemplates(){showPanel(templatesDialog,"templates",templateSearch);}
renderTemplates();
remove.addEventListener("click",deleteObject);
function deleteObject(){
 if(!selected())return;
 const parent=selected().parent;
 const removed=new Set(selection.size?selection:[active]);
 nodes=nodes.filter(node=>{
  if(removed.has(node.parent))removed.add(node.id);
  return !removed.has(node.id);
 });
 const remaining=new Set(nodes.map(node=>node.id));
 nodes=nodes.map(node=>remapNavigation(node,id=>remaining.has(id)?id:null));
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
 const candidates=selection.size?selection:new Set([active]),byId=new Map(nodes.map(node=>[node.id,node]));
 branchClipboard=nodes.filter(node=>{
  if(!candidates.has(node.id))return false;
  for(let id=node.parent;id!==null;id=byId.get(id)?.parent??null)if(candidates.has(id))return false;
  return true;
 }).map(node=>structuredClone(branchNodes(nodes,node.id)));
 branchClipboardLinks=structuredClone(linkedEditorData());branchClipboardProject=projects[current];
}
function pasteBranches(){
 if(!branchClipboard.length)return;
 const node=selected();
 let next=nodes,last;const ids=new Map();
 for(const branch of branchClipboard){
  const root=branch[0],parent=node&&canParent(root.kind,node.kind)?node.id:node?.parent??null;
  const added=insertBranch(next,branch,parent);
  if(!added){projectStatus.textContent=usageMessage(capacityError(next,branch)??["Cannot insert branch here"]);return;}
  next=added.nodes;last=added.id;for(const [oldId,newId] of added.ids)ids.set(oldId,newId);
 }
 const links=applyLinkedCopy({nodes:next,ids},branchClipboardLinks,branchClipboardProject===projects[current]);
 if(!links)return;
 select(last);save();
 if(links.omitted)projectStatus.textContent=tr("Some copied procedures reference objects outside this project.");
}
const contextMenu=document.createElement("div");
let contextMenuReturnFocus;
contextMenu.className="ui-editor-context";contextMenu.setAttribute("popover","manual");
workbench.append(contextMenu);
document.addEventListener("pointerdown",event=>{
 if(contextMenu.matches(":popover-open")&&!contextMenu.contains(event.target))contextMenu.hidePopover();
});
document.addEventListener("keydown",event=>{
 if(event.key!=="Escape"||!contextMenu.matches(":popover-open"))return;
 event.preventDefault();event.stopPropagation();contextMenu.hidePopover();
 (contextMenuReturnFocus??tree.querySelector(`[data-node="${active}"]`))?.focus();
},{capture:true});
function openTreeMenu(id,x,y,canvas=false){
 if(id!==active)select(id);
 const commands=[
  ["Insert object","Plus",()=>openInsert(id)],["Rename object","Edit",renameObject],["Copy branch","Copy",copyBranches],
  ["Paste branch","Package",pasteBranches],["Duplicate branch","Copy",duplicateObject],
  ...(!isComponent(selected()?.kind)?[["Object events","Code",()=>openLogicEditor(undefined,id)]]:[]),
  [hiddenInEditor.has(id)?"Show in editor":"Hide in editor","Eye",()=>togglePreviewFlag(hiddenInEditor)],
  [lockedInEditor.has(id)?"Unlock in editor":"Lock in editor","Lock",()=>togglePreviewFlag(lockedInEditor)],
  ["Delete selected element","Trash",deleteObject]
 ];
 if(canvas)commands.splice(1,0,["Center in parent","EditorMove",centerSelected],["Fit view","Monitor",fitView]);
 openEditorContext(commands,x,y);
 function togglePreviewFlag(flags){if(!flags.delete(id))flags.add(id);sync();}
}
contextMenu.addEventListener("keydown",event=>{
 if(!["ArrowDown","ArrowUp","Home","End"].includes(event.key))return;
 const items=[...contextMenu.querySelectorAll("button:not(:disabled)")];
 const current=items.indexOf(document.activeElement);
 const index=event.key==="Home"?0:event.key==="End"?items.length-1:
  (current+(event.key==="ArrowDown"?1:-1)+items.length)%items.length;
 items[index]?.focus();event.preventDefault();
});
function openEditorContext(commands,x,y,returnFocus,host=workbench){
 if(contextMenu.parentElement!==host){
  if(contextMenu.matches(":popover-open"))contextMenu.hidePopover();
  host.append(contextMenu);
 }
 contextMenuReturnFocus=returnFocus;
 contextMenu.replaceChildren(...commands.map(([label,image,run,disabled=false])=>{
  const button=action(label,image,()=>{
   contextMenu.hidePopover();run();
   if(returnFocus){if(document.activeElement===document.body)returnFocus.focus();}
   else if(!form.contains(document.activeElement))tree.querySelector(`[data-node="${active}"]`)?.focus();
  });
  button.disabled=disabled||(run===pasteBranches&&!branchClipboard.length);
  return button;
 }));
 if(!contextMenu.matches(":popover-open"))contextMenu.showPopover();
 const bounds=contextMenu.getBoundingClientRect();
 contextMenu.style.left=Math.max(4,Math.min(x,window.innerWidth-bounds.width-4))+"px";
 contextMenu.style.top=Math.max(4,Math.min(y,window.innerHeight-bounds.height-4))+"px";
 contextMenu.querySelector("button:not(:disabled)")?.focus();
}
tree.addEventListener("contextmenu",event=>{
 const row=event.target.closest("[data-node]");
 if(!row||!contextMenu.showPopover||!editorPrefs.menus||event.shiftKey||event.target.closest("input"))return;
 event.preventDefault();openTreeMenu(Number(row.dataset.node),event.clientX,event.clientY);
});
tree.addEventListener("keydown",event=>{
 const row=event.target.closest("[data-node]");
 if(!row||!contextMenu.showPopover||!editorPrefs.menus||!(event.key==="ContextMenu"||(event.shiftKey&&event.key==="F10")))return;
 event.preventDefault();
 const box=row.getBoundingClientRect();openTreeMenu(Number(row.dataset.node),box.left,box.bottom);
});
let dragNode=null,dropMarker=null,dragIds=[],expandTimer,scrollFrame,scrollDelta=0,dragGhost;
function clearDrop(){dropMarker?.removeAttribute("data-drop");dropMarker=null;}
function targetDrop(event){
 const button=event.target.closest(".ui-editor-tree-row")?.querySelector("[data-node]");
 if(!button)return event.target.closest(".ui-editor-modifier")?null:
  {id:null,where:"inside",marker:tree};
 const rect=button.closest(".ui-editor-tree-row").getBoundingClientRect(),fraction=(event.clientY-rect.top)/rect.height;
 const id=Number(button.dataset.node),item=nodes.find(node=>node.id===id);
 const where=dragIds.some(source=>canParent(nodes.find(node=>node.id===source)?.kind,item.kind))&&fraction>=.17&&fraction<=.83?"inside":fraction<.5?"before":"after";
 return {id,where,marker:button};
}
tree.addEventListener("dragstart",event=>{
 const item=event.target.closest("[data-node]");
 if(event.target.closest(".ui-editor-row-insert")||!item||search.value.trim()||isLocked(Number(item.dataset.node))){event.preventDefault();return;}
 dragNode=Number(item.dataset.node);
 dragIds=selection.has(dragNode)?[...selection].filter(id=>!isLocked(id)):[dragNode];
 event.dataTransfer.effectAllowed="move";event.dataTransfer.setData("text/plain",String(dragNode));
 dragGhost=document.createElement("div");dragGhost.className="ui-editor-drag-ghost";
 dragGhost.textContent=dragIds.length===1?nodes.find(node=>node.id===dragNode).name:item.textContent+" +"+(dragIds.length-1);
 workbench.append(dragGhost);event.dataTransfer.setDragImage(dragGhost,12,12);
 item.dataset.dragging="true";
});
tree.addEventListener("dragover",event=>{
 if(dragNode===null)return;
 const target=targetDrop(event);
 if(!target){clearTimeout(expandTimer);clearDrop();return;}
 const {id,where,marker}=target;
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
 const target=targetDrop(event),moved=dragNode;
 if(!target){stopDrag();return;}
 const {id,where}=target,before=nodes;
 nodes=dropBranch(nodes,dragIds,id,where,(node,parent)=>{
  const next=nodes.find(item=>item.id===parent);
  if(isComponent(node.kind)||next&&nodeLayout(projectGui(nodes).find(item=>item.id===next.id)??next)||!canPreserveDrop(node,parent))return node;
  const coordinate=id=>id===null?stage:stage.querySelector(`[data-node="${id}"]`);
  const old=coordinate(node.id)?.getBoundingClientRect(),box=coordinate(parent)?.getBoundingClientRect();
  if(!old?.width||!box?.width)return node;
  const zoom=stage.getBoundingClientRect().width/dimensions()[0];
  const [w,h]=logicalNodeSize(node,box.width/zoom,box.height/zoom);
  return {...node,x:clamp("x",(old.left-box.left)/zoom+node.anchorX*w-node.xScale*box.width/zoom),
   y:clamp("y",(old.top-box.top)/zoom+node.anchorY*h-node.yScale*box.height/zoom)};
 });
 stopDrag();if(nodes!==before){select(moved,true);save();}
});
function canPreserveDrop(node,parent){
 const projected=projectGui(nodes);
 for(const start of [node.id,parent])for(let id=start;id!==null;){
  const item=projected.find(candidate=>candidate.id===id);
  if(!item||item.rotation||item.uiScale!==1||item.kind==="ScrollingFrame"||paddingSides.some(side=>item["padding"+side]||item["padding"+side+"Scale"]))return false;
  id=item.parent;
 }
 return true;
}
function stopDrag(){
 dragNode=null;dragIds=[];scrollDelta=0;clearTimeout(expandTimer);clearDrop();
 dragGhost?.remove();dragGhost=null;tree.querySelector("[data-dragging]")?.removeAttribute("data-dragging");
}
document.addEventListener("dragend",stopDrag);
tree.addEventListener("dblclick",event=>{
 const row=event.target.closest("[data-node]");
 if(!row)return;
 select(Number(row.dataset.node));
 if(isScript(selected()?.kind))openScriptEditor(active);else renameObject();
});
function editText(){
 if(!isText(selected()?.kind))return;
 const field=form.elements.text;field.focus();field.select();
}
workbench.addEventListener("keydown",event=>{
 if(event.defaultPrevented||event.isComposing||event.keyCode===229||event.target.closest("dialog,input,textarea,select,[contenteditable],.ui-editor-context,.ui-editor-toolbar-overflow"))return;
 const key=/^Key[A-Z]$/.test(event.code)?event.code.slice(3).toLowerCase():event.key.toLowerCase(),mod=event.ctrlKey||event.metaKey;
 if(event.altKey)return;
 const toolKey={v:"select",g:"move",s:"resize",r:"rotate"}[key];
 const run=mod&&key==="0"?fitView:mod&&event.shiftKey&&key==="s"?()=>saveProject.click():
  mod&&key==="a"?()=>{
   const scope=tree.contains(event.target)?tree:stage;
   selection.clear();
   for(const {dataset} of scope.querySelectorAll("[data-node]"))if(!editorHidden(Number(dataset.node))&&!isLocked(Number(dataset.node)))selection.add(Number(dataset.node));
   select([...selection].at(-1)??null,true);
  }:
  mod&&key==="x"&&selected()?()=>{copyBranches();deleteObject();}:
  !mod&&toolKey?()=>toolButtons.find(button=>button.dataset.tool===toolKey)?.click():
  !mod&&key==="escape"?()=>{if(drag)finishDrag(false);else if(marquee)finishMarquee(false);else select(null);}:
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
const canvasHelp=document.createElement("p");
canvasHelp.textContent=tr("Ctrl + wheel zooms the canvas. Hold the middle mouse button to pan.")+" "+
 tr("V selects, G moves, S resizes, R rotates, and Space + drag pans. Shift adds to a marquee selection and Alt removes. Shift + right-click opens the browser menu.");
const selectedDragHelp=document.createElement("p");
selectedDragHelp.textContent=tr("In Move mode, hold Shift and drag within the selected object to move it through overlapping layers.");
keys.append(keysTitle,keysHelp,textHelp,viewHelp,treeHelp,clipboardHelp,canvasHelp,selectedDragHelp,action("Close","Close",()=>keys.close()));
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
 if(!node||isComponent(node.kind))return true;
 const guis=projectGui(nodes);
 const parent=guis.find(item=>item.id===node.parent);
 return node.parent===null?Boolean(nodeLayout(rootContainer(nodes.filter(item=>item.parent===null&&isComponent(item.kind))))):
  Boolean(parent&&(nodeLayout(parent)||guis.some(item=>item.id===parent.parent&&nodeLayout(item)?.kind==="UITableLayout")));
}
function dragSelection(node,handle){
 const ids=selection.size&&!handle?selection:new Set([node.id]);
 return nodes.filter(item=>{
  if(!ids.has(item.id)||isComponent(item.kind)||isLocked(item.id)||layoutManaged(item)||editorHidden(item.id))return false;
  for(let parent=item.parent;parent!==null;parent=nodes.find(candidate=>candidate.id===parent)?.parent??null)if(ids.has(parent))return false;
  return true;
 });
}
function groupTargets(node){
 if(!selection.has(node.id)||parentRotation(node))return [];
 const roots=dragSelection(node,false);
 return roots.length>1&&roots.every(item=>item.parent===node.parent)?roots:[];
}
function canResizeGroup(items,guis){
 return items.every(item=>{
  const effective=guis.find(gui=>gui.id===item.id);
  return !item.rotation&&!effective.aspectConstraint&&!effective.sizeConstraint&&item.automaticSize==="None";
 });
}
function groupBounds(items){
 if(items.length<2)return null;
 const boxes=items.map(item=>stage.querySelector(`[data-node="${item.id}"]`)?.getBoundingClientRect()).filter(Boolean);
 if(boxes.length!==items.length)return null;
 const left=Math.min(...boxes.map(box=>box.left)),top=Math.min(...boxes.map(box=>box.top));
 const right=Math.max(...boxes.map(box=>box.right)),bottom=Math.max(...boxes.map(box=>box.bottom));
 return {left,top,right,bottom,width:right-left,height:bottom-top};
}
function updateGroupTransform(target,delta,degrees){
 const {item,before,geometry,box}=target,{group,resize,center,scale}=drag;
 const pixelToLocal=scale/geometry.ancestorScale;
 const itemCenter=[box.left+box.width/2,box.top+box.height/2];
 if(drag.rotation){
  const [x,y]=rotateVector(itemCenter.map((value,index)=>value-center[index]),degrees);
  item.x=clamp("x",before.x+(center[0]+x-itemCenter[0])*pixelToLocal);
  item.y=clamp("y",before.y+(center[1]+y-itemCenter[1])*pixelToLocal);
  item.rotation=wrappedRotation(before.rotation+degrees);
  return;
 }
 const factors=[group.width,group.height].map((size,index)=>Math.max(.05,1+resize[index]*delta[index]/scale/size));
 const origin=[resize[0]<0?group.right:group.left,resize[1]<0?group.bottom:group.top];
 const beforeSize=geometry.size;
 const offsets=["width","height"],positions=["x","y"],anchors=["anchorX","anchorY"];
 for(const index of [0,1]){
  const sizeKey=offsets[index],positionKey=positions[index];
  const change=beforeSize[index]*(factors[index]-1);
  item[sizeKey]=clamp(sizeKey,before[sizeKey]+change);
  item[positionKey]=clamp(positionKey,before[positionKey]+(itemCenter[index]-origin[index])*(factors[index]-1)*pixelToLocal+
   (before[anchors[index]]-.5)*(item[sizeKey]-before[sizeKey]));
 }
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
 if(showRulers)for(const {axis,fraction} of customGuides){
  ranges[axis==="x"?0:1].push(fraction*(axis==="x"?frame.width:frame.height));
 }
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
let marquee=null,marqueeFrame=0,marqueePoint;
const marqueeBox=document.createElement("span");marqueeBox.className="ui-editor-marquee";
function marqueeBounds(x,y){
 const {host}=marquee,rect=host.getBoundingClientRect();
 const originX=rect.left+marquee.x-host.scrollLeft,originY=rect.top+marquee.y-host.scrollTop;
 return [Math.min(originX,x),Math.min(originY,y),Math.max(originX,x),Math.max(originY,y)];
}
function marqueeCandidates(x,y){
 const [left,top,right,bottom]=marqueeBounds(x,y);
 if(right-left<3&&bottom-top<3)return [];
 return marquee.candidates.filter(({element})=>{
  const box=(marquee.intersect?element.closest(".ui-editor-tree-row"):element).getBoundingClientRect();
  return marquee.intersect?box.right>left&&box.left<right&&box.bottom>top&&box.top<bottom:
   box.left>=left&&box.top>=top&&box.right<=right&&box.bottom<=bottom;
 });
}
function updateMarquee(x,y){
 const box=marquee.host.getBoundingClientRect(),[left,top,right,bottom]=marqueeBounds(x,y);
 Object.assign(marqueeBox.style,{left:left-box.left+marquee.host.scrollLeft+"px",
  top:top-box.top+marquee.host.scrollTop+"px",width:right-left+"px",height:bottom-top+"px"});
 const matches=new Set(marqueeCandidates(x,y));
 for(const entry of marquee.candidates)entry.element.classList.toggle("is-marquee-match",matches.has(entry));
 marqueeBox.textContent=matches.size+" · "+tr("Selected objects");
 if(!marqueeBox.isConnected)marquee.host.append(marqueeBox);
}
function finishMarquee(commit,x,y){
 const operation=marquee,candidates=commit?marqueeCandidates(x,y):[];
 marquee=null;marqueeBox.remove();
 cancelAnimationFrame(marqueeFrame);marqueeFrame=0;
 for(const {element} of operation.candidates)element.classList.remove("is-marquee-match");
 if(operation.host.hasPointerCapture(operation.id))operation.host.releasePointerCapture(operation.id);
 if(!commit)return;
 selection.clear();
 if(operation.mode!=="replace")for(const id of operation.selection)selection.add(id);
 for(const {id} of candidates)if(operation.mode==="remove")selection.delete(id);else selection.add(id);
 select([...selection].at(-1)??null,true);
}
function bindMarquee(host,selector,canStart,intersect=false){
 host.addEventListener("pointerdown",event=>{
  if(event.button!==0||!event.isPrimary||event.pointerType!=="mouse"||!canStart(event))return;
  event.preventDefault();
  const candidates=[...host.querySelectorAll(selector)].flatMap(element=>{
   const id=Number(element.dataset.node);
   return element.getClientRects().length&&!element.closest("[hidden]")&&!isLocked(id)&&!editorHidden(id)?
    [{id,element}]:[];
  });
  const rect=host.getBoundingClientRect();
  marqueePoint=[event.clientX,event.clientY];
  marquee={id:event.pointerId,host,intersect,x:event.clientX-rect.left+host.scrollLeft,y:event.clientY-rect.top+host.scrollTop,mode:event.altKey?"remove":event.shiftKey?"add":"replace",
   selection:new Set([...selection,...(active===null?[]:[active])]),candidates};
  host.setPointerCapture(event.pointerId);host.focus({preventScroll:true});
 });
 host.addEventListener("pointermove",event=>{
  if(marquee?.id!==event.pointerId)return;
  marqueePoint=[event.clientX,event.clientY];
  if(!marqueeFrame)marqueeFrame=requestAnimationFrame(()=>{marqueeFrame=0;if(marquee)updateMarquee(...marqueePoint);});
 });
 host.addEventListener("scroll",()=>{if(marquee?.host===host)updateMarquee(...marqueePoint);},{passive:true});
 for(const type of ["pointerup","pointercancel","lostpointercapture"])host.addEventListener(type,event=>{
  if(marquee?.id===event.pointerId)finishMarquee(type==="pointerup",event.clientX,event.clientY);
 });
}
function editorHidden(id){
 for(let node=nodes.find(item=>item.id===id);node;node=nodes.find(item=>item.id===node.parent)){
  if(hiddenInEditor.has(node.id)||node.visible===false)return true;
 }
 return false;
}
bindMarquee(stage,".ui-editor-layer[data-node]",event=>editorTool==="select"&&!spacePan&&!previewMode&&
 !event.target.closest("[data-node],[data-control-for]"));
bindMarquee(tree,"[data-node]",event=>!event.target.closest("button"),true);
stage.addEventListener("contextmenu",event=>{
 if(!editorPrefs.menus||previewMode||!contextMenu.showPopover||event.shiftKey)return;
 event.preventDefault();
 const layer=event.target.closest(".ui-editor-layer[data-node]");
 if(layer&&!isLocked(Number(layer.dataset.node))){
  openTreeMenu(Number(layer.dataset.node),event.clientX,event.clientY,true);
  return;
 }
 openEditorContext([
  ["Insert object","Plus",openInsert],["Object templates","EditorTemplates",openTemplates],
  ["Roblox Toolbox","Image",openImageToolbox],["Fit view","Monitor",fitView]
 ],event.clientX,event.clientY);
});
stage.addEventListener("pointerdown",event=>{
 const gizmo=event.target.closest("[data-control-for]");
 let layer=gizmo?stage.querySelector(`[data-node="${gizmo.dataset.controlFor}"]`):event.target.closest("[data-node]");
 const toggle=event.ctrlKey||event.metaKey;
 let moveSelected=false;
 if(!toggle&&!gizmo&&editorTool==="move"&&event.shiftKey&&active!==null){
  const chosen=stage.querySelector(`.ui-editor-layer[data-node="${active}"]`);
  if(chosen&&!editorHidden(active)&&!isLocked(active)&&!layoutManaged(selected())&&
   document.elementsFromPoint(event.clientX,event.clientY).includes(chosen)){layer=chosen;moveSelected=true;}
 }
 if(spacePan||editorTool==="pan"||previewMode||!layer||!event.isPrimary||event.button!==0||isLocked(Number(layer.dataset.node)))return;
 event.preventDefault();
 const id=Number(layer.dataset.node);
 if(toggle&&!gizmo){
  toggleSelection(id);stage.focus({preventScroll:true});return;
 }
 const handle=event.target.closest(".ui-editor-resize");
 const resize=editorTool==="rotate"?null:handle;
 const rotation=editorTool==="rotate"||Boolean(event.target.closest(".ui-editor-rotate"));
 select(id,selection.has(id));stage.focus({preventScroll:true});
 if(editorTool==="select"||editorTool==="resize"&&!resize||layoutManaged(selected()))return;
 const recording=animationEditor.autoKey;
 const pose=recording?posedNodes():nodes;
 const node=pose.find(item=>item.id===id),guis=projectGui(pose);
 const possibleGroup=resize||rotation?groupTargets(node):[];
 const group=rotation||canResizeGroup(possibleGroup,guis)?groupBounds(possibleGroup):null;
 const targets=moveSelected?[node]:group?possibleGroup:dragSelection(node,resize||rotation);
 const box=group??layer.getBoundingClientRect(),center=[box.left+box.width/2,box.top+box.height/2];
 const effective=guis.find(item=>item.id===id);
 const canSnapResize=!node.rotation&&!parentRotation(node)&&!effective.aspectConstraint&&!effective.sizeConstraint&&node.automaticSize==="None";
 drag={recording,nodeId:id,mouse:event.pointerType==="mouse",moved:false,id:event.pointerId,x:event.clientX,y:event.clientY,
  resize:resize?.dataset.axes.split(",").map(Number),rotation:!!rotation,center,group,
  guides:!group&&!rotation&&(!resize||canSnapResize)?snapTargets(stage.querySelector(`[data-node="${id}"]`),targets):null,
  startAngle:Math.atan2(event.clientY-center[1],event.clientX-center[0]),
  targets:targets.map(source=>{
   const item=recording?{...pose.find(node=>node.id===source.id)}:source;
   const layer=stage.querySelector(`[data-node="${item.id}"]`),geometry=renderedGeometry.get(layer);
   return {item,before:{...item},layer,geometry,box:layer?.getBoundingClientRect(),angle:parentRotation(item),effective:guis.find(node=>node.id===item.id)};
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
 const radians=Math.atan2(event.clientY-drag.center[1],event.clientX-drag.center[0])-drag.startAngle;
 const degrees=event.shiftKey?Math.round(radians*12/Math.PI)*15:radians*180/Math.PI;
 for(const target of drag.targets){
  if(drag.group){updateGroupTransform(target,delta,degrees);continue;}
  const {item,before,layer,geometry,angle,effective}=target;
  const {parent,outer,padding,ancestorScale}=geometry;
  const [px,py]=rotateVector(delta.map(value=>value/ancestorScale),-angle);
  if(drag.rotation){
   const next=before.rotation+radians*180/Math.PI;
   item.rotation=wrappedRotation(event.shiftKey?Math.round(next/15)*15:next);
  }else if(drag.resize)Object.assign(item,resizeGeometry(effective,parent,drag.resize,[px/effective.uiScale,py/effective.uiScale],(value,axis)=>aligned[axis]?value:snap(value)));
  else {
   item.x=clamp("x",aligned[0]?before.x+px:snap(before.x+px));item.y=clamp("y",aligned[1]?before.y+py:snap(before.y+py));
   if(layer){
    const [width,height]=geometry.size;
    layer.style.left=(padding[0]+item.x+item.xScale*parent[0]-width*item.anchorX)/outer[0]*100+"%";
    layer.style.top=(padding[2]+item.y+item.yScale*parent[1]-height*item.anchorY)/outer[1]*100+"%";
   }
  }
 }
 const node=drag.recording?drag.targets.find(target=>target.item.id===active)?.item:selected();
 if(node){
  const [width,height]=logicalNodeSize(node,...parentSize(projectGui(nodes),node.id,rootSize()));
  canvasInfo.textContent=`X ${node.x} · Y ${node.y} · ${Math.round(width)} × ${Math.round(height)} · ${node.rotation}°`;
  canvasInfo.style.visibility="visible";
 }
 if(drag.resize||drag.rotation){
  renderStage();
  guides.forEach((guide,index)=>{if(aligned[index])stage.append(guide);});
 }else placeGizmo();
 if(!livePropertiesFrame)livePropertiesFrame=requestAnimationFrame(()=>{
  livePropertiesFrame=0;
  const node=drag?.recording?drag.targets.find(target=>target.item.id===active)?.item:selected();if(!drag||!node)return;
  for(const key of ["x","y","xScale","yScale","width","height","rotation"]){
   const field=form.elements[key];
   if(document.activeElement!==field)field.value=node[key];
  }
 });
});
let livePropertiesFrame=0;
function finishDrag(commit){
 const operation=drag;drag=null;
 if(stage.hasPointerCapture(operation.id))stage.releasePointerCapture(operation.id);
 if(operation.recording){
  if(commit&&operation.moved)animationEditor.captureChanges(operation.targets.map(target=>target.before),operation.targets.map(target=>target.item));
  renderStage();
 }else if(!commit){for(const {item,before} of operation.targets)Object.assign(item,before);renderStage();}
 guides.forEach(guide=>{guide.hidden=true;});canvasInfo.style.visibility="hidden";syncFields();renderOutput();
 if(commit&&!operation.recording)save();
}
for(const eventName of ["pointerup","pointercancel","lostpointercapture"]){
 stage.addEventListener(eventName,event=>{
  if(drag?.id!==event.pointerId)return;
  const click=event.type==="pointerup"&&drag.mouse&&!drag.moved&&!drag.resize&&!drag.rotation,id=drag.nodeId;
  finishDrag(event.type==="pointerup");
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
let arrangement=readArrangement("design");
function readArrangement(mode){
 const arrangement={...defaults,hideProperties:mode==="logic"||mode==="code"};
try{
 const data=JSON.parse(localStorage.getItem(preference+(mode==="design"?"":"."+mode)));
 for(const side of ["left","right"])if(Number.isFinite(data?.[side]))arrangement[side]=Math.max(170,Math.min(420,data[side]));
 for(const flag of ["hideExplorer","hideProperties"])if(typeof data?.[flag]==="boolean")arrangement[flag]=data[flag];
}catch{}
 return arrangement;
}
function placePanels(save=true){
 explorer.hidden=arrangement.hideExplorer;inspector.hidden=arrangement.hideProperties;
 leftDivider.hidden=explorer.hidden;rightDivider.hidden=inspector.hidden;
 layout.style.setProperty("--editor-left",explorer.hidden?"0px":arrangement.left+"px");
 layout.style.setProperty("--editor-right",inspector.hidden?"0px":arrangement.right+"px");
 layout.dataset.explorer=String(!explorer.hidden);layout.dataset.properties=String(!inspector.hidden);
 for(const [divider,side] of [[leftDivider,"left"],[rightDivider,"right"]])divider.setAttribute("aria-valuenow",arrangement[side]);
 if(save)try{localStorage.setItem(preference+(workspaceMode==="design"?"":"."+workspaceMode),JSON.stringify(arrangement));}catch{}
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
const rulerOverlay=document.createElement("div");rulerOverlay.className="ui-editor-rulers";
const customGuideKey="roprofile.ui-editor.guides.v1";
const customGuideOverlay=document.createElement("div");
customGuideOverlay.className="ui-editor-custom-guides";
let customGuides=[];
try{
 const stored=JSON.parse(localStorage.getItem(customGuideKey));
 if(Array.isArray(stored))customGuides=stored.filter(guide=>guide&&["x","y"].includes(guide.axis)&&
  Number.isFinite(guide.fraction)&&guide.fraction>=0&&guide.fraction<=1).slice(0,32);
}catch{}
function saveCustomGuides(){
 try{localStorage.setItem(customGuideKey,JSON.stringify(customGuides));}catch{}
}
function addGuideControl(guide){
 const marker=document.createElement("button");
 marker.type="button";marker.className="ui-editor-custom-guide";marker.dataset.axis=guide.axis;
 marker.setAttribute("aria-label",tr(guide.axis==="x"?"Vertical guide":"Horizontal guide"));
 marker.title=tr("Drag to move. Press Delete to remove.");
 const position=()=>marker.style[guide.axis==="x"?"left":"top"]=guide.fraction*100+"%";
 position();customGuideOverlay.append(marker);
 marker.addEventListener("pointerdown",event=>dragGuide(event,guide,marker,position));
 marker.addEventListener("keydown",event=>{
  const arrows=guide.axis==="x"?["ArrowLeft","ArrowRight"]:["ArrowUp","ArrowDown"];
  if(!arrows.includes(event.key)&&event.key!=="Delete")return;
  event.preventDefault();event.stopPropagation();
  if(event.key==="Delete"){
   customGuides.splice(customGuides.indexOf(guide),1);
   marker.remove();stage.focus({preventScroll:true});
  }else{
   const length=dimensions()[guide.axis==="x"?0:1];
   guide.fraction=Math.max(0,Math.min(1,guide.fraction+(event.key===arrows[0]?-1:1)*(event.shiftKey?10:1)/length));
   position();
  }
  saveCustomGuides();
 });
 return {marker,position};
}
function guideFraction(event,axis){
 const canvas=stage.getBoundingClientRect();
 return axis==="x"?(event.clientX-canvas.left)/canvas.width:(event.clientY-canvas.top)/canvas.height;
}
function dragGuide(event,guide,handle,position){
 if(event.button!==0)return;
 event.preventDefault();event.stopPropagation();
 const initial=guide.fraction,id=event.pointerId;
 handle.setPointerCapture(id);
 const move=event=>{
  if(event.pointerId!==id)return;
  guide.fraction=Math.max(0,Math.min(1,guideFraction(event,guide.axis)));position();
 };
 function finish(event){
  if(event.pointerId!==id)return;
  handle.removeEventListener("pointermove",move);
  handle.removeEventListener("pointercancel",finish);
  if(event.type==="pointercancel"){guide.fraction=initial;position();}
  saveCustomGuides();
 }
 handle.addEventListener("pointermove",move);
 handle.addEventListener("pointercancel",finish);
 handle.addEventListener("lostpointercapture",finish,{once:true});
}
for(const guide of customGuides)addGuideControl(guide);
let rulerKey="";
function updateRulers(width,height,zoom){
 if(previewMode||!showRulers){rulerOverlay.remove();customGuideOverlay.remove();return;}
 if(!customGuideOverlay.isConnected)stage.append(customGuideOverlay);
 if(!rulerOverlay.isConnected)stage.append(rulerOverlay);
 const interval=[10,20,25,50,100,200,500,1000].find(value=>value*zoom>=45)??2000;
 const key=[width,height,interval].join("x");
 if(rulerKey===key)return;
 rulerKey=key;rulerOverlay.replaceChildren();
 for(const [axis,length] of [["x",width],["y",height]]){
  const ruler=document.createElement("div");ruler.dataset.axis=axis;
  ruler.title=tr("Drag from the ruler to add a guide.");
  ruler.tabIndex=0;
  ruler.setAttribute("role","button");
  ruler.setAttribute("aria-label",tr(axis==="x"?"Add vertical guide":"Add horizontal guide"));
  ruler.addEventListener("keydown",event=>{
   if(!["Enter"," "].includes(event.key)||customGuides.length>=32)return;
   event.preventDefault();event.stopPropagation();
   const guide={axis,fraction:.5};
   customGuides.push(guide);
   addGuideControl(guide).marker.focus({preventScroll:true});
   saveCustomGuides();
  });
  ruler.addEventListener("pointerdown",event=>{
   if(event.button!==0||customGuides.length>=32)return;
   const guide={axis,fraction:Math.max(0,Math.min(1,guideFraction(event,axis)))};
   customGuides.push(guide);
   const {marker,position}=addGuideControl(guide);
   dragGuide(event,guide,marker,position);
  });
  for(let value=0;value<length;value+=interval){
   const mark=document.createElement("span");
   mark.textContent=value;
   mark.style[axis==="x"?"left":"top"]=100*value/length+"%";ruler.append(mark);
  }
  rulerOverlay.append(ruler);
 }
}
function toggleRulers(){
 showRulers=!showRulers;updateZoom();
}
function alignSelection(axis,edge){
 const chosen=nodes.filter(node=>!isComponent(node.kind)&&selection.has(node.id)&&!isLocked(node.id));
 if(chosen.length<2||chosen.some(node=>node.parent!==chosen[0].parent||node.rotation!==0)){
  projectStatus.textContent=tr("Select two or more unrotated siblings to align.");
  return;
 }
 const parent=parentSize(projectGui(nodes),chosen[0].id,rootSize());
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
 const chosen=nodes.filter(node=>!isComponent(node.kind)&&selection.has(node.id)&&!isLocked(node.id));
 if(chosen.length<3||chosen.some(node=>node.parent!==chosen[0].parent||node.rotation)){
  projectStatus.textContent=tr("Select three or more unrotated siblings to distribute.");return;
 }
 const parent=parentSize(projectGui(nodes),chosen[0].id,rootSize()),key=axis?"y":"x";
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
let viewX=0,viewY=0;
function offsetCanvas(x,y){
 viewX=x;viewY=y;stage.style.translate=x+"px "+y+"px";
}
function zoomBy(delta,point){
 const before=stage.getBoundingClientRect();
 const current=Number(zoomBadge.textContent.replace("%",""))/100||1;
 const next=Math.min(2,Math.max(.1,Math.round((current+delta)*100)/100));
 if(zoom===next)return;
 zoom=next;updateZoom();
 if(point&&before.width&&before.height){
  const after=stage.getBoundingClientRect();
  offsetCanvas(viewX+point.x-after.left-(point.x-before.left)/before.width*after.width,
   viewY+point.y-after.top-(point.y-before.top)/before.height*after.height);
 }
 placeGizmo();
}
canvasViewport.addEventListener("wheel",event=>{
 if(!(event.ctrlKey||event.metaKey)||event.deltaY===0)return;
 event.preventDefault();
 zoomBy((event.deltaY<0?1:-1)*editorPrefs.zoomSpeed/100,{x:event.clientX,y:event.clientY});
},{passive:false});
let pan,spacePan=false;
workbench.addEventListener("keydown",event=>{
 if(event.code!=="Space"||event.target!==stage)return;
 event.preventDefault();spacePan=true;
});
window.addEventListener("keyup",event=>{if(event.code==="Space")spacePan=false;});
window.addEventListener("blur",()=>{
 spacePan=false;
 if(pan&&canvasViewport.hasPointerCapture(pan.id))canvasViewport.releasePointerCapture(pan.id);
});
canvasViewport.addEventListener("pointerdown",event=>{
 if(pan||event.button!==1&&!(event.button===0&&(spacePan||editorTool==="pan")))return;
 event.preventDefault();
 pan={id:event.pointerId,x:event.clientX,y:event.clientY,left:viewX,top:viewY};
 canvasViewport.setPointerCapture(event.pointerId);
 canvasViewport.classList.add("is-panning");
});
canvasViewport.addEventListener("pointermove",event=>{
 if(!pan||!canvasViewport.hasPointerCapture(event.pointerId))return;
 offsetCanvas(pan.left+event.clientX-pan.x,pan.top+event.clientY-pan.y);
});
for(const type of ["pointerup","pointercancel","lostpointercapture"])canvasViewport.addEventListener(type,event=>{
 if(pan?.id!==event.pointerId)return;
 pan=null;canvasViewport.classList.remove("is-panning");
});
canvasViewport.addEventListener("auxclick",event=>{if(event.button===1)event.preventDefault();});
function fitView(){zoom=null;offsetCanvas(0,0);canvasViewport.scrollTop=canvasViewport.scrollLeft=0;updateZoom();placeGizmo();}
function fitObjects(selectionOnly){
 const items=[...stage.querySelectorAll(".ui-editor-layer[data-node]")].filter(layer=>
  layer.getClientRects().length&&(!selectionOnly||layer.classList.contains("is-selected")));
 if(!items.length)return;
 const boxes=items.map(layer=>layer.getBoundingClientRect());
 const left=Math.min(...boxes.map(box=>box.left)),right=Math.max(...boxes.map(box=>box.right));
 const top=Math.min(...boxes.map(box=>box.top)),bottom=Math.max(...boxes.map(box=>box.bottom));
 const before=stage.getBoundingClientRect(),viewport=canvasViewport.getBoundingClientRect();
 const factor=Math.min((canvasViewport.clientWidth-32)/Math.max(1,right-left),(canvasViewport.clientHeight-32)/Math.max(1,bottom-top));
 zoom=Math.max(.1,Math.min(2,before.width/dimensions()[0]*factor));
 updateZoom();
 const after=stage.getBoundingClientRect();
 offsetCanvas(viewX+viewport.left+canvasViewport.clientWidth/2-after.left-((left+right)/2-before.left)*after.width/before.width,
  viewY+viewport.top+canvasViewport.clientHeight/2-after.top-((top+bottom)/2-before.top)*after.height/before.height);
 placeGizmo();
}
function focusLayer(){
 const item=stage.querySelector(`[data-node="${active}"]`);
 if(!item)return;
 item.scrollIntoView({block:"nearest",inline:"nearest"});stage.focus({preventScroll:true});
}
const previewButton=action("Preview mode","Eye",()=>{
 previewMode=!previewMode;previewButton.setAttribute("aria-pressed",String(previewMode));
 stage.classList.toggle("is-preview",previewMode);
 hoveredPreviewNode=undefined;
 if(previewMode)startInteractivePreview();
 else{interactivePreview?.dispose();interactivePreview=null;}
 renderStage();
});
previewButton.setAttribute("aria-pressed","false");
toolbar.append(previewButton);
const zoomOut=action("Zoom out","Minus",()=>zoomBy(-editorPrefs.zoomSpeed/100)),zoomIn=action("Zoom in","Plus",()=>zoomBy(editorPrefs.zoomSpeed/100)),fit=action("Fit view","Monitor",fitView);
toolbar.insertBefore(zoomOut,fullscreen);toolbar.insertBefore(zoomBadge,fullscreen);toolbar.insertBefore(zoomIn,fullscreen);toolbar.insertBefore(fit,fullscreen);
const titleBar=document.createElement("div");titleBar.className="ui-editor-titlebar";
const heading=document.createElement("strong");heading.textContent="RoProfile UI Editor";addIcon(heading,"Layers");
const betaBadge=document.createElement("span");betaBadge.className="rp-beta-label";betaBadge.textContent=tr("Beta");
heading.append(" 3.0 ",betaBadge);
titleBar.append(heading,projectLabel);workbench.prepend(titleBar);
const menus=document.createElement("nav");menus.className="ui-editor-menus";
toolbar.before(menus);
const workspaceTabs=document.createElement("nav");workspaceTabs.className="ui-workspace-tabs";
workspaceTabs.setAttribute("aria-label",tr("Workspace modes"));
const workspaceViews=new Map();
const canvasPanel=layout.querySelector(".ui-editor-canvas-head").closest(".ui-editor-panel");
const workspaceCodes=new Map([["logic",logicPanel.dialog],["code",scriptDialog]]);
function switchWorkspace(mode){
 if(mode===workspaceMode||!flushScript())return;
 const previous=workspaceMode;
 workspaceViews.set(previous,{zoom,viewX,viewY});
 workspaceMode=mode;workbench.dataset.workspaceMode=mode;
 for(const panel of [logicPanel.dialog,scriptDialog,animationEditor.dialog]){
  if(panel.open)panel.close();
  panel.classList.remove("is-workspace-pane");
  if(panel!==animationEditor.dialog)workbench.append(panel);
 }
 arrangement=readArrangement(mode);placePanels(false);
 try{setColumnWidth(Number(localStorage.getItem(widthKey+(mode==="design"?"":"."+mode)))||50);}catch{}
 const view=workspaceViews.get(mode);
 zoom=view?.zoom??null;offsetCanvas(view?.viewX??0,view?.viewY??0);
 for(const button of workspaceTabs.children)button.setAttribute("aria-pressed",String(button.dataset.mode===mode));
 const pane=workspaceCodes.get(mode);
 if(pane){
  canvasPanel.after(pane);pane.classList.add("is-workspace-pane");
  if(mode==="logic")openLogicEditor();
  else{
   const target=editedScript()??nodes.find(node=>isScript(node.kind));
   if(target)openScriptEditor(target.id);
   else{showSourceTab("generated");refreshScriptFiles();showPanel(scriptDialog,"script-editor");}
  }
 }else if(mode==="animation")openAnimationEditor();
 requestAnimationFrame(()=>{renderStage();syncFields();});
}
for(const [mode,label,image] of [["design","Design","EditorSelect"],["animation","Animation","EditorMove"],["logic","Visual Logic","Layers"],["code","Code","Code"]]){
 const button=action(label,image,()=>switchWorkspace(mode));
 button.dataset.mode=mode;button.setAttribute("aria-pressed",String(mode==="design"));
 workspaceTabs.append(button);
}
titleBar.insertBefore(workspaceTabs,projectLabel);
for(const [mode,panel] of workspaceCodes)panel.addEventListener("close",()=>{
 if(workspaceMode===mode&&!panel.open)switchWorkspace("design");
});

function menu(label,entries){
 const details=document.createElement("details"),summary=document.createElement("summary"),body=document.createElement("div");
 summary.textContent=tr("Editor "+label)===("Editor "+label)?label:tr("Editor "+label);body.className="ui-editor-menu";
 function appendEntries(container,commands){
  for(const entry of commands){
   if(entry instanceof HTMLButtonElement){container.append(entry);continue;}
   const [title,iconName,run]=entry;
   if(Array.isArray(run)){
    const group=document.createElement("details");group.className="ui-editor-submenu";
    const label=document.createElement("summary");label.textContent=tr(title);addIcon(label,iconName);
    group.append(label);appendEntries(group,run);container.append(group);
   }else container.append(action(title,iconName,()=>{details.open=false;run();}));
  }
 }
 appendEntries(body,entries);
 const keysByCommand={"Undo":"Ctrl+Z","Redo":"Ctrl+Y","Rename object":"F2","Duplicate branch":"Ctrl+D",
  "Delete selected element":"Del","Fit view":"Ctrl+0","Save project file":"Ctrl+Shift+S"};
 for(const button of body.querySelectorAll("button")){
  const label=button.textContent.trim();
  if(["Rename project","Download Roblox model","Delete project","Align left","Distribute horizontally","UI Explorer","Desktop shortcuts"].some(name=>tr(name)===label))button.dataset.divider="true";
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
  if(!details.open){for(const group of body.querySelectorAll(".ui-editor-submenu"))group.open=false;return;}
  for(const peer of menus.children)if(peer!==details)peer.open=false;
  positionMenu();
 });
 window.addEventListener("resize",positionMenu);
 body.addEventListener("click",event=>{if(event.target.closest("button"))details.open=false;});
 details.addEventListener("keydown",event=>{
  const subgroup=event.target.closest(".ui-editor-submenu");
  if(subgroup&&event.key==="ArrowRight"&&event.target===subgroup.firstElementChild){
   subgroup.open=true;subgroup.querySelector("button:not(:disabled)")?.focus();event.preventDefault();return;
  }
  if(subgroup?.open&&["ArrowLeft","Escape"].includes(event.key)){
   subgroup.open=false;subgroup.firstElementChild.focus();event.preventDefault();event.stopPropagation();return;
  }
  if(event.key==="Escape"&&details.open){
   event.preventDefault();event.stopPropagation();details.open=false;summary.focus();return;
  }
  if(!["ArrowDown","ArrowUp","Home","End"].includes(event.key))return;
  event.preventDefault();event.stopPropagation();details.open=true;
  const items=[...body.querySelectorAll("button:not(:disabled),.ui-editor-submenu summary")].filter(item=>item.getClientRects().length);
  const current=items.indexOf(document.activeElement);
  const index=event.key==="Home"?0:event.key==="End"?items.length-1:
   current<0?(event.key==="ArrowDown"?0:items.length-1):(current+(event.key==="ArrowDown"?1:-1)+items.length)%items.length;
  items[index]?.focus();
 });
}
document.addEventListener("pointerdown",event=>{
 if(!menus.contains(event.target))for(const menu of menus.children)menu.open=false;
});
const togglePanel=key=>{arrangement[key]=!arrangement[key];placePanels();};
menu("File",[newButton,["Interactive Logic Demo","Code",()=>{const demo=interactiveDemo(tr);addProject(demo.name,demo.nodes,[],undefined,demo.animations,demo.procedures);}],["Rename project","Edit",openProjectRename],importButton,saveProject,saveBranch,xmlModel,branchLua,["Export Luau","Code",()=>lua.click()],deleteButton]);
menu("Edit",[["Undo","ArrowLeft",()=>undo.click()],["Redo","ArrowRight",()=>redo.click()],["Rename object","Edit",renameObject],["Duplicate branch","Copy",duplicateObject],["Align and distribute","EditorMove",[["Align left","Grid",()=>alignSelection(0,0)],["Center horizontally","Grid",()=>alignSelection(0,.5)],["Align right","Grid",()=>alignSelection(0,1)],["Align top","Grid",()=>alignSelection(1,0)],["Center vertically","Grid",()=>alignSelection(1,.5)],["Align bottom","Grid",()=>alignSelection(1,1)],["Distribute horizontally","Grid",()=>distributeSelection(0)],["Distribute vertically","Grid",()=>distributeSelection(1)]]],["Delete selected element","Trash",deleteObject]]);
menu("Insert",[["RoProfile Assets Library","Layers",openAssetLibrary],["Object templates","EditorTemplates",openTemplates],["Insert object","Plus",openInsert],["Roblox Toolbox","Image",openImageToolbox]]);
menu("View",[["Visual Logic Editor","Code",()=>openLogicEditor()],["Animation Editor","EditorMove",openAnimationEditor],["Launch workspace","Maximize",()=>launchWorkspace(true)],["Fullscreen","Monitor",()=>fullscreen.click()],["Preview mode","Eye",()=>previewButton.click()],["Toggle rulers","Grid",toggleRulers],["Show grid","Grid",()=>toggleCheckbox(grid)],["Snap to grid","Grid",()=>toggleCheckbox(snapping)],
 ["Expand all","Layers",()=>{collapsed.clear();renderTree();}],
 ["Collapse all","Layers",()=>{nodes.forEach(node=>collapsed.add(node.id));renderTree();}],
 ["Expand selected branch","Layers",()=>{if(selected())for(const node of branchNodes(nodes,active))collapsed.delete(node.id);select(active,true);}],
 ["UI Explorer","Layers",()=>togglePanel("hideExplorer")],["Properties","Settings",()=>togglePanel("hideProperties")],
 ["Zoom in","Plus",()=>zoomBy(editorPrefs.zoomSpeed/100)],["Zoom out","Minus",()=>zoomBy(-editorPrefs.zoomSpeed/100)],["Fit view","Monitor",fitView],
 ["Reset canvas view","Refresh",fitView],["Zoom to selection","Monitor",()=>fitObjects(true)],["Fit all objects","Monitor",()=>fitObjects(false)],["Reset layout","Refresh",()=>resetWorkspace()],["Desktop shortcuts","Help",()=>showPanel(keys,"shortcuts")]]);
menu("Help",[["What's New","Help",()=>void notices.openNews()],["Desktop shortcuts","Help",()=>showPanel(keys,"shortcuts")],["Editor settings","Settings",()=>settingsButton.click()]]);
const footer=document.createElement("div"),state=document.createElement("span");footer.className="ui-editor-footer";state.setAttribute("role","status");
footer.append(state,action("Open project or branch","Package",()=>importButton.click()),action("Save project file","Download",()=>saveProject.click()),lua);
lua.classList.replace("button-outline","button-primary");
workbench.append(footer,projectStatus,keys);
footer.before(animationEditor.dialog);
const timelineResize=document.createElement("div");timelineResize.className="ui-timeline-dock-grip";
timelineResize.tabIndex=0;timelineResize.setAttribute("role","separator");timelineResize.setAttribute("aria-label",tr("Timeline height"));
timelineResize.setAttribute("aria-orientation","horizontal");
animationEditor.dialog.prepend(timelineResize);
function resizeTimeline(height){
 const next=Math.round(Math.max(160,Math.min(innerHeight*.55,height)));
 workbench.style.setProperty("--timeline-height",next+"px");
 try{localStorage.setItem("roprofile.timeline.height"+(workspaceMode==="animation"?".animation":""),String(next));}catch{}
}
function freezeTimelineCanvasZoom(){
 if(zoom===null)zoom=stage.getBoundingClientRect().width/dimensions()[0]||null;
}
timelineResize.onpointerdown=event=>{freezeTimelineCanvasZoom();timelineResize.setPointerCapture(event.pointerId);};
timelineResize.onpointermove=event=>{if(timelineResize.hasPointerCapture(event.pointerId))resizeTimeline(animationEditor.dialog.getBoundingClientRect().bottom-event.clientY);};
timelineResize.onkeydown=event=>{if(event.key==="ArrowUp"||event.key==="ArrowDown"){event.preventDefault();freezeTimelineCanvasZoom();resizeTimeline(animationEditor.dialog.offsetHeight+(event.key==="ArrowUp"?20:-20));}};

projectTools.hidden=true;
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
 button.dataset.tool=tool;button.setAttribute("aria-pressed",String(tool===editorTool));compactAction(button);return button;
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
const gridSettings=document.createElement("div");
gridSettings.className="ui-editor-grid-popover";
gridSettings.setAttribute("popover","auto");gridSettings.setAttribute("role","dialog");
gridSettings.setAttribute("aria-label",tr("Grid settings"));
const gridTitle=document.createElement("strong");gridTitle.textContent=tr("Grid settings");addIcon(gridTitle,"Grid");
const gridPresets=document.createElement("div");gridPresets.className="ui-editor-grid-presets";
for(const value of [4,8,16,20,32,64]){
 const button=action(String(value),"Grid",()=>{
  gridSize.value=value;gridSize.dispatchEvent(new Event("change",{bubbles:true}));
 });
 button.dataset.gridPreset=value;gridPresets.append(button);
}
function syncGridPresets(){
 for(const button of gridPresets.children)button.setAttribute("aria-pressed",String(Number(button.dataset.gridPreset)===step()));
}
gridSize.addEventListener("change",syncGridPresets);
gridSettings.append(gridTitle,sizeLabel,gridPresets);workbench.append(gridSettings);
const configureGrid=action("Grid settings","Settings",()=>{
 if(gridSettings.matches(":popover-open")){gridSettings.hidePopover();return;}
 const anchor=toolbarOverflow.contains(configureGrid)?moreTools:configureGrid;
 const box=anchor.getBoundingClientRect();
 gridSettings.style.left=Math.max(8,Math.min(box.left,innerWidth-248))+"px";
 gridSettings.style.top=Math.max(8,Math.min(box.bottom+6,innerHeight-150))+"px";
 syncGridPresets();gridSettings.showPopover();gridSize.focus({preventScroll:true});
});
compactAction(configureGrid);
gridSettings.addEventListener("toggle",()=>configureGrid.setAttribute("aria-expanded",String(gridSettings.matches(":popover-open"))));
function toolbarButton(button,caption,description,shortcut){
 if(!button.classList.contains("ui-editor-icon-action"))compactAction(button);
 button.querySelector(".ui-editor-action-label").textContent=tr(caption);
 button.dataset.toolbarDescription=tr(description);
 if(shortcut)button.dataset.toolbarShortcut=shortcut;
 button.setAttribute("aria-description",[button.dataset.toolbarDescription,shortcut].filter(Boolean).join(" "));
 return button;
}
const transformLabels=[
 ["Select","Select and marquee-select objects.","V"],["Move","Move selected objects.","G"],
 ["Resize","Resize selected objects.","S"],["Rotate","Rotate selected objects.","R"],
 ["Pan","Drag to pan around the canvas.",tr("Space and drag")]
];
toolButtons.forEach((button,index)=>toolbarButton(button,...transformLabels[index]));
const toolbarGroups=[
 toolbarGroup(...toolButtons),
 toolbarGroup(
  toolbarButton(toggleToolbar("Show grid","Grid",grid),"Grid","Show or hide the canvas grid."),
  toolbarButton(toggleToolbar("Snap to grid","Maximize",snapping),"Grid snap","Align objects to the grid while editing."),
  toolbarButton(toggleToolbar("Snap to objects","EditorSnap",objectSnap),"Object snap","Snap to nearby object guides."),
  toolbarButton(configureGrid,"Grid settings","Set grid spacing and presets.")
 ),
 toolbarGroup(
  toolbarButton(zoomOut,"Zoom out","Reduce canvas magnification."),zoomBadge,
  toolbarButton(zoomIn,"Zoom in","Increase canvas magnification."),
  toolbarButton(fit,"Fit view","Fit the canvas in the available area.","Ctrl / ⌘ + 0")
 ),
 toolbarGroup(
  toolbarButton(undo,"Undo","Undo the last project change.","Ctrl / ⌘ + Z"),
  toolbarButton(redo,"Redo","Redo the last undone change.","Ctrl / ⌘ + Shift + Z")
 ),
 toolbarGroup(
  toolbarButton(previewButton,"Preview","Preview the GUI without editing controls."),
  toolbarButton(action("Responsive UI Toolkit","EditorResponsive",()=>showPanel(toolkitDialog,"responsive")),"Responsive","Adjust layout and compare device previews.")
 ),
 toolbarGroup(
  toolbarButton(action("RoProfile Assets Library","Package",openAssetLibrary),"Asset Library","Browse packaged UI artwork."),
  toolbarButton(action("Roblox Toolbox","Image",openImageToolbox),"Roblox resources","Find Roblox images and insert them into the project."),
  toolbarButton(action("Object templates","EditorTemplates",openTemplates),"Templates","Browse and reuse object templates."),
  toolbarButton(action("UI Explorer","Layers",()=>togglePanel("hideExplorer")),"Explorer","Show or hide the object tree."),
  toolbarButton(action("Properties","List",()=>togglePanel("hideProperties")),"Properties","Show or hide selected object properties."),
  toolbarButton(fullscreen,"Fullscreen","Enter or leave fullscreen editing.")
 )
];
for(const [index,group] of toolbarGroups.entries()){
 group.setAttribute("role","group");
 group.setAttribute("aria-label",tr(["Transform","Grid and snapping","Canvas zoom","History","Preview tools","Panels and assets"][index]));
}
const toolbarOverflow=document.createElement("div");
toolbarOverflow.className="ui-editor-toolbar-overflow";
toolbarOverflow.id="ui-editor-toolbar-overflow";toolbarOverflow.popover="auto";
function positionToolbarOverflow(){
 const anchor=moreTools.getBoundingClientRect();
 const top=Math.max(8,Math.min(anchor.bottom+6,innerHeight-80));
 toolbarOverflow.style.insetBlockStart=top+"px";
 const panelWidth=Math.min(380,innerWidth-16);
 toolbarOverflow.style.insetInlineEnd=Math.max(8,Math.min(innerWidth-anchor.right,innerWidth-panelWidth-8))+"px";
 toolbarOverflow.style.maxHeight=Math.max(0,innerHeight-top-8)+"px";
}
const moreTools=toolbarButton(action("More tools","List",()=>{
 if(toolbarOverflow.matches(":popover-open")){toolbarOverflow.hidePopover();return;}
 positionToolbarOverflow();
 toolbarOverflow.showPopover();
 toolbarOverflow.querySelector("button:not(:disabled)")?.focus({preventScroll:true});
 hideToolbarTip();
}),"More tools","Open the remaining toolbar commands.");
moreTools.setAttribute("aria-controls",toolbarOverflow.id);
moreTools.setAttribute("aria-expanded","false");
toolbarOverflow.addEventListener("toggle",()=>moreTools.setAttribute("aria-expanded",String(toolbarOverflow.matches(":popover-open"))));
toolbarOverflow.addEventListener("click",event=>{
 if(!event.target.closest("button")||!toolbarOverflow.matches(":popover-open"))return;
 toolbarOverflow.hidePopover();
 if(document.activeElement===document.body)moreTools.focus({preventScroll:true});
});
toolbar.replaceChildren(...toolbarGroups,moreTools,toolbarOverflow);
let toolbarGroupOrder=[...toolbarGroups];
function arrangeToolbar(){
 const focused=toolbar.contains(document.activeElement)?document.activeElement:null;
 const open=toolbarOverflow.matches(":popover-open");
 toolbar.dataset.measuring="";
 moreTools.hidden=true;
 for(const group of toolbarGroupOrder)toolbar.insertBefore(group,moreTools);
 if(toolbar.scrollWidth>toolbar.clientWidth){
  moreTools.hidden=false;
  for(const group of [...toolbarGroupOrder].reverse()){
   if(toolbar.scrollWidth<=toolbar.clientWidth)break;
   toolbarOverflow.prepend(group);
  }
 }
 delete toolbar.dataset.measuring;
 if(open){
  if(moreTools.hidden)toolbarOverflow.hidePopover();
  else positionToolbarOverflow();
 }
 if(focused&&!focused.hidden){
  if(open||!toolbarOverflow.contains(focused))focused.focus({preventScroll:true});
  else moreTools.focus({preventScroll:true});
 }
}
const toolbarLayoutKey="roprofile.editor.toolbar-layout.v1";
const toolbarLayoutGroups=[["0","Editing"],["1","Snapping"],["2","Canvas"],["3","History"],["4","Preview mode"],["5","Workspace"]];
const toolbarLayoutNodes=new Map();
for(const [index,group] of toolbarGroups.entries()){
 const commands=[...group.querySelectorAll("button")];
 const ids=[
  ["select","move","resize","rotate","pan"],["grid","grid-snap","object-snap","grid-settings"],
  ["zoom-out","zoom-in","fit"],["undo","redo"],["preview","responsive"],["assets","toolbox","templates","explorer","properties","fullscreen"]
 ][index];
 commands.forEach((button,i)=>toolbarLayoutNodes.set(ids[i],{button,group:String(index),label:button.getAttribute("aria-label")}));
}
const toolbarLayoutItems=[...toolbarLayoutNodes].map(([id,{group,label}])=>({id,group,label}));
function readLayout(key){
 try{const value=JSON.parse(localStorage.getItem(key));if(Array.isArray(value))return value;}catch{}
 return [];
}
function applyToolbarLayout(layout){
 const configuredGroups=new Map(layout.filter(({id})=>id.startsWith("$group:")).map(entry=>[entry.id.slice(7),entry.separator]));
 const order=[...configuredGroups.keys(),...toolbarLayoutGroups.map(([id])=>id).filter(id=>!configuredGroups.has(id))];
 toolbarGroupOrder=order.map(id=>toolbarGroups[Number(id)]).filter(Boolean);
 for(const [id,group] of toolbarGroups.entries())group.classList.toggle("no-group-separator",configuredGroups.get(String(id))===false);
 for(const entry of [...layout,...toolbarLayoutItems.filter(item=>!layout.some(entry=>entry.id===item.id))]){
  const item=toolbarLayoutNodes.get(entry.id),group=toolbarGroups[Number(entry.group)];
  if(!item||!group)continue;
  item.button.hidden=Boolean(entry.hidden);group.append(item.button);
 }
 const zoomGroup=zoomOut.parentElement;
 zoomGroup.insertBefore(zoomBadge,zoomOut.nextSibling);
 arrangeToolbar();
}
function customizeToolbar(){
 openLayoutSettings({host:workbench,title:"Customize Toolbar",tr,action,control,groups:toolbarLayoutGroups,items:toolbarLayoutItems,
  current:readLayout(toolbarLayoutKey),groupControls:true,preview:applyToolbarLayout,apply(layout){
   try{localStorage.setItem(toolbarLayoutKey,JSON.stringify(layout));}catch{}
   applyToolbarLayout(layout);
  }});
}
const toolbarObserver=new ResizeObserver(arrangeToolbar);
toolbarObserver.observe(toolbar);
document.addEventListener("fullscreenchange",arrangeToolbar);
window.addEventListener("resize",()=>{if(toolbarOverflow.matches(":popover-open"))positionToolbarOverflow();});
const toolbarTip=document.createElement("div");
toolbarTip.className="ui-editor-dock-tooltip ui-editor-toolbar-tip";
toolbarTip.popover="manual";toolbarTip.setAttribute("aria-hidden","true");
workbench.append(toolbarTip);
let tooltipTimer;
function hideToolbarTip(){
 clearTimeout(tooltipTimer);
 if(toolbarTip.matches(":popover-open"))toolbarTip.hidePopover();
}
function showToolbarTip(event){
 const button=event.target.closest("[data-toolbar-description]");
 if(!button||button.contains(event.relatedTarget)||!editorPrefs.tips)return;
 hideToolbarTip();
 tooltipTimer=setTimeout(()=>{
  if(!button.getClientRects().length)return;
  const heading=document.createElement("strong"),detail=document.createElement("span"),key=document.createElement("kbd");
  heading.textContent=button.getAttribute("aria-label");detail.textContent=button.dataset.toolbarDescription;
  key.textContent=button.dataset.toolbarShortcut??"";
  toolbarTip.replaceChildren(heading,detail,...(key.textContent?[key]:[]));
  toolbarTip.showPopover();
  const box=button.getBoundingClientRect(),tip=toolbarTip.getBoundingClientRect();
  toolbarTip.style.left=Math.max(6,Math.min(box.left,innerWidth-tip.width-6))+"px";
  toolbarTip.style.top=(box.bottom+tip.height+6>innerHeight?Math.max(6,box.top-tip.height-6):box.bottom+6)+"px";
 },event.type==="focusin"?0:420);
}
for(const type of ["pointerover","focusin"])toolbar.addEventListener(type,showToolbarTip);
for(const type of ["pointerout","focusout","pointerdown"])toolbar.addEventListener(type,event=>{
 if(type==="pointerdown"||!event.target.closest("[data-toolbar-description]")?.contains(event.relatedTarget))hideToolbarTip();
});
toolbar.addEventListener("keydown",event=>{
 if(event.key!=="Escape"||!toolbarOverflow.matches(":popover-open"))return;
 event.preventDefault();event.stopPropagation();hideToolbarTip();toolbarOverflow.hidePopover();moreTools.focus();
});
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
const usageDialog=document.createElement("dialog"),usageTitle=document.createElement("h2"),usageBody=document.createElement("div");
usageDialog.className="rp-color-dialog";
usageTitle.textContent=tr("Project Usage");
usageDialog.setAttribute("aria-label",usageTitle.textContent);
usageDialog.append(usageTitle,usageBody,action("Close","Close",()=>usageDialog.close()));
workbench.append(usageDialog);
const usageButton=action("Project Usage","Layers",()=>{renderUsage();showPanel(usageDialog,"usage");});
usageButton.classList.add("ui-editor-usage-trigger");state.before(usageButton);usageButton.append(state);
usageBody.className="ui-editor-usage-body";
function renderUsage(){
 const gui=guiCount(nodes),images=new Set(nodes.flatMap(node=>[node.image,node.hoverImage,node.pressedImage]).filter(Boolean)).size;
 const bytes=new TextEncoder().encode(encodeProject("project",projects[current].name,nodes,projects[current].palette,projects[current].screen,2,animationClips(),logicProcedures())).length;
 const rows=[["GUI objects",gui,limit],["Instances",nodes.length,instanceLimit],["Modifiers",nodes.length-gui],["Used images",images],
  ["Project size (bytes)",bytes,fileLimit],["Local projects",projects.length,projectLimit]];
 usageBody.replaceChildren(...rows.map(([name,count,max])=>{
  const row=document.createElement("p"),label=document.createElement("span");
  label.textContent=tr(name)+" · "+[count,...(max?[max]:[])].map(value=>value.toLocaleString(editorLocale)).join(" / ");
  row.append(label);
  if(max){
   const meter=document.createElement("progress");meter.max=max;meter.value=count;meter.setAttribute("aria-label",tr(name));
   row.append(meter);
   const ratio=count/max;
   const level=ratio>=1?100:ratio>=.95?95:ratio>=.8?80:0;
   if(level){const warning=document.createElement("strong");warning.textContent=tr("Capacity warning")+" · "+level+"%";row.append(warning);}
  }
  return row;
 }));
}
function renderStatus(){
 const number=value=>value.toLocaleString(editorLocale);
 state.textContent=number(guiCount(nodes))+" / "+number(limit)+" "+tr("GUI objects")+" · "+
  number(nodes.length)+" / "+number(instanceLimit)+" "+tr("Instances")+" · "+tr(saved?"Project saved":"Project in memory");
 headerSave.textContent=tr(saved?"Saved":saveFailed||storageReadFailed?"Save failed":writing||queuedSnapshot?"Saving":"Unsaved");
 if(usageDialog.open)renderUsage();
}
function resetPropertyColumn(){setColumnWidth(50,true);}
const settingsKey="roprofile.ui-editor.workspace.v1";
const editorDefaults={scale:100,text:13,density:"Comfortable",icons:17,buttons:36,toolbarMode:"Classic",tips:true,
 animation:true,lines:true,branches:true,zoomSpeed:10,floatPanels:true,rememberPanels:true,restore:true,menus:true,thumbnails:true,thumbnailNotice:true,anchorIndicator:true,dimensionsOverlay:true,distanceIndicators:false,resizeHandles:true,rotationHandle:true,alignmentGuides:true,propertyDensity:"Comfortable",propertyTypes:false,propertyTips:true,propertyModified:false,propertyReadOnly:false,propertyRememberOpen:true,propertyScrub:true,propertyAdvanced:true};
const editorPrefs={...editorDefaults};
let launchSaved=false;
try{
 const saved=JSON.parse(localStorage.getItem(settingsKey));
 for(const [key,value] of Object.entries(editorDefaults)){
  if(typeof saved?.[key]===typeof value)editorPrefs[key]=saved[key];
 }
 if(!["Classic","Compact","Large"].includes(editorPrefs.toolbarMode))editorPrefs.toolbarMode="Classic";
 launchSaved=saved?.launched===true;
}catch{}
const persistWorkspace=()=>{try{
 localStorage.setItem(settingsKey,JSON.stringify({...editorPrefs,launched:workbench.classList.contains("is-launched")}));
}catch{}};
const inertOutside=new Set();
function launchWorkspace(open){
 workbench.classList.toggle("is-launched",open);
 document.body.classList.toggle("roprofile-workspace-open",open);
 if(open){
  for(let el=workbench;el.parentElement&&el!==document.body;el=el.parentElement){
   for(const sibling of el.parentElement.children)if(sibling!==el&&!sibling.inert){
    sibling.inert=true;inertOutside.add(sibling);
   }
  }
 }else{
  for(const el of inertOutside)el.inert=false;
  inertOutside.clear();
 }
 workspaceExit.hidden=!open;
 persistWorkspace();
 editorWorkspaceActivity(open);
 if(open){workspaceExit.focus({preventScroll:true});notices.enter();}
 else{notices.leave();workspaceLaunch.focus({preventScroll:true});}
}
function resetWorkspace(){
 arrangement={...defaults};placePanels();fitView();
 try{
  for(let i=localStorage.length-1;i>=0;i--){
   const key=localStorage.key(i);
   if(key.startsWith("roprofile.ui-editor.panel."))localStorage.removeItem(key);
  }
 }catch{}
 for(const dialog of workbench.querySelectorAll("dialog[data-panel-key]"))dialog.dispatchEvent(new Event("editor-reset-panel"));
}
const workspaceEntry=document.createElement("section");
workspaceEntry.className="ui-editor-workspace-entry";
const workspaceLaunch=action("Launch workspace","Maximize",()=>launchWorkspace(true));
workspaceLaunch.classList.replace("button-outline","button-primary");
const workspaceHint=document.createElement("p");
workspaceHint.textContent=tr("A desktop display offers more room for editing.");
workspaceEntry.append(workspaceLaunch,workspaceHint);workbench.before(workspaceEntry);
const workspaceExit=action("Exit workspace","ArrowLeft",async()=>{
 if(document.fullscreenElement===workbench)await document.exitFullscreen();
 launchWorkspace(false);
});
compactAction(workspaceExit);workspaceExit.classList.add("ui-editor-workspace-exit");
workspaceExit.hidden=true;
workspaceLaunch.setAttribute("aria-controls",workbench.id);
const editorSettings=document.createElement("dialog");
editorSettings.className="rp-color-dialog ui-editor-settings";
editorSettings.setAttribute("aria-label",tr("Editor settings"));
const editorSettingsTitle=document.createElement("h2");editorSettingsTitle.textContent=tr("Editor settings");
const settingNav=document.createElement("div");
settingNav.className="ui-editor-settings-nav";
const settingBody=document.createElement("div");
settingBody.className="ui-editor-settings-body";
const settingActions=document.createElement("div");settingActions.className="ui-editor-settings-actions";
const settingsButton=action("Editor settings","Settings",()=>showPanel(editorSettings,"editor-settings"));
const titleActions=document.createElement("div");titleActions.className="ui-editor-title-actions";
compactAction(settingsButton);
const feedbackLink=document.createElement("a");
feedbackLink.className="button button-outline ui-editor-feedback";
feedbackLink.href="https://github.com/KirillmDev/RoProfile/issues";
feedbackLink.target="_blank";feedbackLink.rel="noopener noreferrer";
feedbackLink.textContent=tr("Report a bug");feedbackLink.setAttribute("aria-label",feedbackLink.textContent);addIcon(feedbackLink,"Bug");
const projectHeader=document.createElement("div"),headerSave=document.createElement("output");
projectHeader.className="ui-editor-project-header";
headerSave.className="ui-editor-header-save";headerSave.setAttribute("role","status");
function openRenameDialog(caption,label,currentName,commit){
 const dialog=document.createElement("dialog");dialog.className="rp-color-dialog";
 const title=document.createElement("h2"),header=document.createElement("header");
 title.textContent=tr(caption);dialog.setAttribute("aria-label",title.textContent);
 header.className="ui-editor-panel-header";header.append(title);
 const form=document.createElement("form");
 const [row,input]=control("rename-value",label,"text");input.maxLength=80;input.value=currentName;
 const apply=action("Apply","Check",()=>{});apply.type="submit";apply.onclick=null;
 const actions=document.createElement("footer");
 actions.className="ui-editor-layout-actions";
 actions.append(action("Cancel","Close",()=>dialog.close()),apply);
 form.append(row,actions);
 form.onsubmit=event=>{event.preventDefault();commit(input.value);dialog.close();};
 dialog.append(header,form);workbench.append(dialog);
 dialog.addEventListener("close",()=>dialog.remove(),{once:true});
 dialog.showModal();input.select();
}
const renameProject=action("Rename project","Edit",openProjectRename);
function openProjectRename(){openRenameDialog("Rename project","Project name",projects[current].name,commitProjectName);}
compactAction(renameProject);renameProject.title=tr("Rename project");
projectHeader.append(projectLabel,renameProject,headerSave);
titleActions.append(feedbackLink,settingsButton,workspaceExit);titleBar.append(projectHeader,titleActions);
const settingFields=[];
function applyEditorPrefs(){
 const {scale,text,density,icons,buttons,toolbarMode,tips,animation,lines}=editorPrefs;
 const style=workbench.style;
 style.setProperty("--editor-ui-scale",scale/100);
 style.setProperty("--editor-text-size",text+"px");
 style.setProperty("--editor-icon-size",icons+"px");
 style.setProperty("--editor-button-size",buttons+"px");
 Object.assign(workbench.dataset,{density,toolbarMode,tips:String(tips),animation:String(animation),treeLines:String(lines)});
 Object.assign(workbench.dataset,{
  resizeHandles:String(editorPrefs.resizeHandles),rotationHandle:String(editorPrefs.rotationHandle),
  alignmentGuides:String(editorPrefs.alignmentGuides),dimensionsOverlay:String(editorPrefs.dimensionsOverlay),
  propertyScrub:String(editorPrefs.propertyScrub),propertyDensity:editorPrefs.propertyDensity,propertyTypes:String(editorPrefs.propertyTypes),propertyModified:String(editorPrefs.propertyModified)
 });
 for(const {field,label,api} of inspectorProperties){
  label.dataset.propertyType=field.type==="number"?"number":field.type==="checkbox"?"boolean":field.tagName==="SELECT"?"enum":"string";
  label.title=editorPrefs.propertyTips?api:"";
 }
 for(const label of componentInspector.querySelectorAll("[data-property-hint]"))label.title=editorPrefs.propertyTips?label.dataset.propertyHint:"";
 arrangeToolbar();
 inspectSearch();updateComputedProperties();placeGizmo();persistWorkspace();
}
function settingCategory(label,iconName){
 const section=document.createElement("section"),heading=document.createElement("h3");
 heading.textContent=tr(label);section.append(heading);
 const button=action(label,iconName,()=>{
  for(const item of settingBody.children)item.hidden=item!==section;
  for(const item of settingNav.children)item.setAttribute("aria-pressed",String(item===button));
 });
 const first=!settingBody.children.length;
 section.hidden=!first;button.setAttribute("aria-pressed",String(first));
 settingBody.append(section);settingNav.append(button);
 return section;
}
function setting(section,key,label,spec,read=()=>editorPrefs[key],write=value=>{editorPrefs[key]=value;}){
 const type=Array.isArray(spec)?typeof spec[0]==="number"?"number":"select":"checkbox";
 const [wrapper,input]=control("editor-setting-"+key,label,type,type==="select"?spec:[]);
 if(type==="number")Object.assign(input,{min:spec[0],max:spec[1],step:1});
 const refresh=()=>{if(type==="checkbox")input.checked=read();else input.value=read();};
 const update=()=>{
  const value=type==="number"?Math.round(Math.min(spec[1],Math.max(spec[0],input.valueAsNumber))):
   type==="checkbox"?input.checked:input.value;
  if(type!=="number"||Number.isFinite(value)){write(value);applyEditorPrefs();}
  refresh();
 };
 input.addEventListener("change",update);
 settingFields.push(refresh);refresh();section.append(wrapper);
}
const appearanceSettings=settingCategory("Appearance","Eye");
setting(appearanceSettings,"scale","Interface scale (%)",[80,125]);
setting(appearanceSettings,"text","Interface text size",[11,18]);
setting(appearanceSettings,"density","Density",["Compact","Comfortable","Spacious"]);
setting(appearanceSettings,"icons","Icon size",[14,24]);
setting(appearanceSettings,"animation","Interface animations");
const localePrefix=["ru","uk"].includes(editorLocale)?"/"+editorLocale:"";
const notices=createEditorNotices({workbench,locale:editorLocale,tr,action,control,addIcon,home:localePrefix+"/"});
const workspaceSettings=settingCategory("Workspace","Layers");
workspaceSettings.append(action("Show mobile notice next time","Refresh",event=>{
 notices.resetMobile();event.currentTarget.disabled=true;
}));
settingsButton.addEventListener("click",()=>workspaceSettings.querySelector("button").disabled=false);
setting(workspaceSettings,"left","Explorer width",[170,420],()=>arrangement.left,value=>{arrangement.left=value;placePanels();});
setting(workspaceSettings,"right","Properties width",[170,420],()=>arrangement.right,value=>{arrangement.right=value;placePanels();});
setting(workspaceSettings,"restore","Restore workspace on launch");
setting(workspaceSettings,"floatPanels","Floating panels");
setting(workspaceSettings,"rememberPanels","Remember panel positions");
setting(workspaceSettings,"thumbnailNotice","Show approximate thumbnail labels",undefined,()=>editorPrefs.thumbnailNotice,value=>{editorPrefs.thumbnailNotice=value;renderStage();});
const toolbarSettings=settingCategory("Toolbar","List");
toolbarSettings.append(action("Customize Toolbar","Settings",customizeToolbar));
setting(toolbarSettings,"buttons","Toolbar button size",[28,50]);
setting(toolbarSettings,"toolbarMode","Toolbar mode",["Classic","Compact","Large"]);
setting(toolbarSettings,"tips","Show tooltips");
const explorerSettings=settingCategory("UI Explorer","Layers");
setting(explorerSettings,"lines","Hierarchy guides");
setting(explorerSettings,"branches","Remember expanded branches",undefined,()=>editorPrefs.branches,value=>{editorPrefs.branches=value;storeTreeState();});
const propertiesSettings=settingCategory("Properties","Settings");
propertiesSettings.append(action("Customize Properties","Settings",customizeProperties));
setting(propertiesSettings,"propertyDensity","Property row density",["Compact","Comfortable","Spacious"]);
setting(propertiesSettings,"propertyColumn","Property label column (%)",[25,75],()=>columnWidth,value=>setColumnWidth(value,true));
setting(propertiesSettings,"propertyTypes","Show property types");
setting(propertiesSettings,"propertyTips","Show property tooltips");
setting(propertiesSettings,"propertyModified","Highlight modified properties");
setting(propertiesSettings,"propertyReadOnly","Show read-only properties");
setting(propertiesSettings,"propertyRememberOpen","Remember expanded property categories");
setting(propertiesSettings,"propertyScrub","Drag property labels to adjust numbers");
setting(propertiesSettings,"propertyAdvanced","Show advanced properties");
propertiesSettings.append(action("Reset property column","Refresh",()=>resetPropertyColumn()));
const canvasSettings=settingCategory("Canvas","Grid");
for(const [key,label,field,range] of [["grid","Show grid",grid],["snap","Snap to grid",snapping],["objectSnap","Snap to objects",objectSnap],["gridSize","Grid size (px)",gridSize,[4,128]]]){
 setting(canvasSettings,key,label,range,()=>range?step():field.checked,value=>{
  if(range)field.value=value;else field.checked=value;
  field.dispatchEvent(new Event("change",{bubbles:true}));
 });
}
for(const [key,label] of [["anchorIndicator","Show AnchorPoint Indicator"],["dimensionsOverlay","Show Object Dimensions"],
 ["resizeHandles","Show Resize Handles"],["rotationHandle","Show Rotation Handle"],["alignmentGuides","Show Alignment Guides"],["distanceIndicators","Show Distance Indicators"]])
 setting(canvasSettings,key,label);
setting(canvasSettings,"thumbnailNotice","Show Image Preview Labels",undefined,()=>editorPrefs.thumbnailNotice,value=>{editorPrefs.thumbnailNotice=value;renderStage();});
setting(canvasSettings,"zoomSpeed","Zoom step (%)",[2,30]);
const interactions=settingCategory("Interaction","EditorSelect");
setting(interactions,"menus","Editor context menus");
const keyboardSettings=settingCategory("Desktop shortcuts","Help");
const shortcutDescription=document.createElement("p");shortcutDescription.textContent=keysHelp.textContent;keyboardSettings.append(shortcutDescription);
const performanceSettings=settingCategory("Performance","EditorPan");
setting(performanceSettings,"thumbnails","Load canvas thumbnails",undefined,()=>editorPrefs.thumbnails,value=>{editorPrefs.thumbnails=value;renderStage();});
settingActions.append(action("Reset to defaults","Refresh",()=>{
 Object.assign(editorPrefs,editorDefaults);
 grid.checked=true;snapping.checked=objectSnap.checked=false;gridSize.value=20;
 for(const field of [grid,snapping,objectSnap,gridSize])field.dispatchEvent(new Event("change",{bubbles:true}));
 resetWorkspace();resetPropertyColumn();storeTreeState();applyEditorPrefs();settingFields.forEach(refresh=>refresh());renderStage();
}),action("Reset workspace layout","Layers",()=>{resetWorkspace();settingFields.forEach(refresh=>refresh());}));
const settingContent=document.createElement("div");settingContent.className="ui-editor-settings-content";settingContent.append(settingNav,settingBody);
editorSettings.append(editorSettingsTitle,settingContent,settingActions);workbench.append(editorSettings);
settingsButton.addEventListener("click",()=>settingFields.forEach(refresh=>refresh()));
applyEditorPrefs();
if(readLayout(toolbarLayoutKey).length)applyToolbarLayout(readLayout(toolbarLayoutKey));
propertyLayout=readLayout(propertyVisibilityKey);applyPropertyOrder();
for(const [id,host] of propertyHosts)if(host.section)restoreInspectorCategory(host.section,id);
for(const [id,section] of customPropertySections)restoreInspectorCategory(section,id);
restoreInspectorCategory(computedProperties,"computed");
installInspectorInputNavigation();
restoreTreeState();

placePanels(false);
const viewportObserver=new ResizeObserver(()=>{updateZoom();placeGizmo();});viewportObserver.observe(canvasViewport);
workbench.addEventListener("contextmenu",event=>{
 if(event.defaultPrevented||event.target.closest("textarea,select,[contenteditable]:not([contenteditable=false]),input:not([type]),input:is([type=text],[type=search],[type=number],[type=url],[type=email],[type=tel],[type=password])"))return;
 event.preventDefault();
 if(event.shiftKey||!editorPrefs.menus||!workbench.matches(".is-launched,.is-expanded,:fullscreen"))return;
 const panel=event.target.closest(".ui-editor-panel-header");
 const toolbar=event.target.closest(".ui-editor-toolbar");
 const explorer=event.target.closest("#ui-editor-tree");
 if(!panel&&!toolbar&&!explorer&&!event.target.closest("#ui-editor-viewport"))return;
 const commands=panel?[
  ["Reset panel position","Refresh",()=>panel.closest("dialog")?.dispatchEvent(new Event("editor-reset-panel"))],
  ["Close","Close",()=>panel.querySelector(":scope>button:last-child")?.click()]
 ]:toolbar?[
  ["Grid settings","Grid",()=>configureGrid.click()],["Editor settings","Settings",()=>settingsButton.click()]
 ]:explorer?[
  ["Insert object","Plus",()=>openInsert()],["Paste branch","Package",pasteBranches]
 ]:[
  ["Fit view","Monitor",fitView],["Insert object","Plus",()=>openInsert()],["Editor settings","Settings",()=>settingsButton.click()]
 ];
 openEditorContext(commands,event.clientX,event.clientY);
});
const dockTooltip=document.createElement("div");
dockTooltip.className="ui-editor-dock-tooltip";dockTooltip.setAttribute("popover","manual");
dockTooltip.setAttribute("aria-hidden","true");workbench.append(dockTooltip);
function showDockTooltip(event){
 const button=event.target.closest("[data-caption]");
 if(!editorPrefs.tips||!button?.closest(".ui-editor-layers"))return;
 dockTooltip.textContent=button.dataset.caption;
 if(!dockTooltip.matches(":popover-open"))dockTooltip.showPopover();
 const box=button.getBoundingClientRect(),tooltip=dockTooltip.getBoundingClientRect();
 dockTooltip.style.left=Math.max(6,Math.min(box.left,innerWidth-tooltip.width-6))+"px";
 dockTooltip.style.top=Math.max(6,Math.min(box.bottom+5,innerHeight-tooltip.height-6))+"px";
}
for(const type of ["pointerover","focusin"])explorer.addEventListener(type,showDockTooltip);
for(const type of ["pointerout","focusout","pointerdown"])explorer.addEventListener(type,()=>{
 if(dockTooltip.matches(":popover-open"))dockTooltip.hidePopover();
});
const assetLibrary=createAssetLibrary({tr,action,control,show:showPanel,dragType:libraryDragType,apply(kind,asset){
 if(kind){
  const failure=capacityError(nodes,[{kind}]);
  if(failure){projectStatus.textContent=usageMessage(failure);return false;}
 }else if(!isImage(selected()?.kind)){
  projectStatus.textContent=tr("Select an ImageLabel or ImageButton.");return false;
 }
 applyToolbox(kind,undefined,{id:asset.robloxAssetId});
 return true;
}});
function openAssetLibrary(){void assetLibrary.open();}
workbench.append(assetLibrary.dialog);
document.querySelector("[data-editor-initializing]")?.removeAttribute("data-editor-initializing");
renderProjects();sync();updateHistoryButtons();persist();
if(new URLSearchParams(location.search).get("workspace")==="1"||editorPrefs.restore&&launchSaved)launchWorkspace(true);
