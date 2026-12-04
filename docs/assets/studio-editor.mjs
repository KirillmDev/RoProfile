import {tr as translate} from "./locales.mjs?v=2.4.26";
import {bounds,clamp,exportLayout,limit,makeNode,removeNode,restoreNodes} from "./studio-editor-core.mjs?v=1";

const $=selector=>document.querySelector(selector);
const tr=label=>translate(document.documentElement.lang,label);
const key="roprofile.ui-editor.v1";
const stage=$("#ui-editor-stage"),tree=$("#ui-editor-tree"),form=$("#ui-editor-inspector");
const output=$("#ui-editor-code"),status=$("#ui-editor-status"),empty=$("#ui-editor-empty");
const remove=$("#ui-editor-delete"),viewport=$("#ui-editor-viewport"),nest=$("#ui-editor-nest");
const textFields=$("#ui-editor-text-fields"),fields=[...form.querySelectorAll("input")];
const sample=[
 makeNode(1,"Frame",null),
 {...makeNode(2,"TextLabel",1),x:20,y:20,width:280,text:"Hello Roblox",color:"#233557"},
 {...makeNode(3,"TextButton",1),x:20,y:84,text:"Play"},
];
let nodes;
try{nodes=restoreNodes(JSON.parse(localStorage.getItem(key)));}catch{}
nodes??=sample;
let active=nodes[0]?.id??null,drag=null;
const selected=()=>nodes.find(node=>node.id===active);
const dimensions=()=>viewport.value.split("x").map(Number);
function save(){
 try{localStorage.setItem(key,JSON.stringify(nodes));}catch{}
}
function renderTree(){
 const depth=new Map();
 tree.replaceChildren(...nodes.map(node=>{
  const level=node.parent===null?0:depth.get(node.parent)+1;
  depth.set(node.id,level);
  const button=document.createElement("button");
  button.type="button";
  button.className="button button-outline";
  button.dataset.node=String(node.id);
  button.style.paddingInlineStart=Math.min(7,level)*10+12+"px";
  button.setAttribute("aria-pressed",String(node.id===active));
  button.textContent=node.kind+" "+node.id;
  return button;
 }));
 empty.hidden=nodes.length>0;
}
function renderStage(){
 const [w,h]=dimensions();
 stage.style.aspectRatio=w+" / "+h;
 stage.style.width=`min(100%, ${460*w/h}px)`;
 const layers=new Map();
 stage.replaceChildren();
 nodes.forEach((node,index)=>{
  const element=document.createElement("div");
  const parent=nodes.find(item=>item.id===node.parent);
  const parentWidth=parent?.width??w,parentHeight=parent?.height??h;
  element.className="ui-editor-layer";
  element.dataset.node=String(node.id);
  element.classList.toggle("is-selected",node.id===active);
  Object.assign(element.style,{left:node.x/parentWidth*100+"%",top:node.y/parentHeight*100+"%",
   width:node.width/parentWidth*100+"%",height:node.height/parentHeight*100+"%",
   background:node.color,color:node.textColor,fontSize:node.textSize/w*100+"cqw",
   borderRadius:Math.min(node.radius,node.width/2,node.height/2)/w*100+"cqw",zIndex:index+1});
  element.textContent=node.text;
  if(node.id===active){
   const handle=document.createElement("span");
   handle.className="ui-editor-resize";
   handle.setAttribute("aria-hidden","true");
   element.append(handle);
  }
  (layers.get(node.parent)??stage).append(element);
  layers.set(node.id,element);
 });
}
function syncFields(){
 const node=selected();
 form.hidden=!node;
 remove.disabled=!node;
 nest.disabled=node?.kind!=="Frame";
 if(nest.disabled)nest.checked=false;
 if(!node)return;
 textFields.hidden=node.kind==="Frame";
 for(const field of fields)field.value=node[field.name];
}
function renderOutput(){output.value=exportLayout(nodes);}
function sync(){renderTree();syncFields();renderStage();renderOutput();}
function change(){renderStage();renderOutput();save();}
function select(id){active=id;sync();}
for(const field of fields){
 if(bounds[field.name])[field.min,field.max]=bounds[field.name];
 field.addEventListener("input",()=>{
  const node=selected();
  if(field.type==="number"&&!Number.isFinite(field.valueAsNumber))return;
  node[field.name]=field.type==="number"?clamp(field.name,field.valueAsNumber):field.value;
  change();
 });
 field.addEventListener("change",syncFields);
}
form.addEventListener("submit",event=>event.preventDefault());
tree.addEventListener("click",event=>{
 const button=event.target.closest("[data-node]");
 if(!button)return;
 select(Number(button.dataset.node));
 tree.querySelector(`[data-node="${active}"]`).focus();
});
tree.addEventListener("keydown",event=>{
 const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
 if(!direction||!selected()||event.target.dataset.node!==String(active))return;
 event.preventDefault();
 const step=event.shiftKey?10:1,node=selected();
 node.x=clamp("x",node.x+direction[0]*step);
 node.y=clamp("y",node.y+direction[1]*step);
 syncFields();change();
});
for(const button of document.querySelectorAll("[data-add-kind]")){
 button.addEventListener("click",()=>{
  if(nodes.length>=limit){status.textContent=tr("The layout can contain up to 40 elements.");return;}
  const id=Math.max(0,...nodes.map(item=>item.id))+1;
  const parent=nest.checked?selected().id:null;
  const next=makeNode(id,button.dataset.addKind,parent);
  nodes=[...nodes,next];
  status.textContent="";
  select(id);save();
 });
}
remove.addEventListener("click",()=>{
 const parent=selected().parent;
 nodes=removeNode(nodes,active);
 select(parent??nodes[0]?.id??null);save();
});
viewport.addEventListener("change",renderStage);
stage.addEventListener("pointerdown",event=>{
 const layer=event.target.closest("[data-node]");
 if(!layer||!event.isPrimary||event.button!==0)return;
 event.preventDefault();
 select(Number(layer.dataset.node));
 const node=selected();
 const resizing=event.target.closest(".ui-editor-resize");
 const [xKey,yKey]=resizing?["width","height"]:["x","y"];
 drag={id:event.pointerId,x:event.clientX,y:event.clientY,xKey,yKey,startX:node[xKey],startY:node[yKey],
  scale:dimensions()[0]/stage.getBoundingClientRect().width};
 stage.setPointerCapture(event.pointerId);
});
stage.addEventListener("pointermove",event=>{
 if(drag?.id!==event.pointerId)return;
 const node=selected();
 node[drag.xKey]=clamp(drag.xKey,drag.startX+(event.clientX-drag.x)*drag.scale);
 node[drag.yKey]=clamp(drag.yKey,drag.startY+(event.clientY-drag.y)*drag.scale);
 syncFields();renderStage();
});
for(const eventName of ["pointerup","pointercancel","lostpointercapture"]){
 stage.addEventListener(eventName,event=>{
  if(drag?.id!==event.pointerId)return;
  drag=null;renderOutput();save();
 });
}
$("#ui-editor-copy").addEventListener("click",async()=>{
 try{await navigator.clipboard.writeText(output.value);status.textContent=tr("Copied!");}
 catch{output.focus();output.select();status.textContent=tr("Select and copy the Luau code.");}
});
sync();
