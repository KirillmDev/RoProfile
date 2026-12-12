import {logicLuau} from "./studio-editor-logic-luau.mjs?v=1";
import {validateLogic} from "./studio-editor-logic.mjs?v=1";
import {animationLuau,interactiveAnimationLuau,normalizeAnimations} from "./studio-editor-animation.mjs?v=2";
import {remapNavigation,paddedSize,restoreScreenGui,isScript,bounds,clamp,capacityError,fileLimit,makeNode,restoreNodes,removeNode,exportLayout,logicalNodeSize,isComponent,canParent,kinds} from "./studio-editor-core.mjs?v=24";

export {projectLimit,fileLimit} from "./studio-editor-core.mjs?v=24";
const format="roprofile.ui-editor";
const version=12;
const addedInV8=new Set(["paddingLeftScale","paddingRightScale","paddingTopScale","paddingBottomScale","flexEnabled","flexMode","flexGrow","flexShrink","flexAlignment"]);
const addedInV5=new Set(["listLayout","listGap"]);
const addedInV4=new Set(["placeholderColor","clearText","multiLine","textEditable","groupColor","groupTransparency","imageColor","scaleType",
 "interactable","selectable","layoutOrder","selectionOrder","borderMode"]);
const addedInV3=new Set(["gradientColors","gradientTransparency","gradientOffsetX","gradientOffsetY","gradientTarget","aspectConstraint","ratio","sizeConstraint","minWidth","minHeight","maxWidth","maxHeight","textConstraint","minText","maxText"]);
const addedInV2=new Set(["fontFamily","fontWeight","fontStyle","placeholder","active","textScaled","strokeTransparency","borderSize","borderColor",
 "gradient","gradientStart","gradientMid","gradientEnd","gradientRotation","gradientMiddle","gradientTime",
 "gradientStartTransparency","gradientMidTransparency","gradientEndTransparency"]);
export const paletteLimit=24;
export function normalizePalette(raw){
 if(!Array.isArray(raw)||raw.length>paletteLimit||raw.some(value=>typeof value!=="string"||!/^#[0-9a-f]{6}$/i.test(value)))return null;
 return [...new Set(raw.map(value=>value.toLowerCase()))];
}
export function encodeProject(kind,name,nodes,palette,screen,indent=2,animations=[],procedures=[]){
 return JSON.stringify({format,version:kind==="project"&&(procedures.length||animations.some(clip=>clip.timing))?version:(kind==="project"&&animations.length||nodes.some(node=>isScript(node.kind)))?11:nodes.some(node=>isComponent(node.kind))?10:9,kind,name,nodes,...(kind==="project"&&animations.length?{animations}:{}),...(kind==="project"&&procedures.length?{procedures}:{}),...(kind==="project"&&palette?.length?{palette}:{}),...(kind==="project"&&screen?{screen}:{})},null,indent);
}
export function decodeProject(text,report=()=>{}){
 if(typeof text!=="string"||text.length>fileLimit)return null;
 try{
  const {format:tag,version:v,kind,name,nodes:data,palette:rawPalette,screen:rawScreen,animations,procedures}=JSON.parse(text);
  if(tag===format&&Number.isInteger(v)&&(v<1||v>version)){report(["Unsupported project format version",v]);return null;}
  if(tag===format&&Array.isArray(data)&&data.every(node=>node&&typeof node.kind==="string")){
   const failure=capacityError(data);
   if(failure){report(failure);return null;}
   if(data.some(node=>!isComponent(node.kind)&&!kinds.includes(node.kind))){report(["Unsupported Roblox object classes"]);return null;}
  }
  if(tag!==format||![1,2,3,4,5,6,7,8,9,10,11,version].includes(v)||!["project","branch"].includes(kind)||typeof name!=="string"||!name.trim()||name.length>80)return null;
  const fields=Object.keys(makeNode(1,"Frame",null)).filter(key=>(v!==1||!addedInV2.has(key))&&(v>=3||!addedInV3.has(key))&&(v>=4||!addedInV4.has(key))&&(v>=5||!addedInV5.has(key))&&(v>=6||key!=="layout")&&(v>=9||!["automaticSize","strokeEnabled"].includes(key))&&(v>=8||!addedInV8.has(key))&&(v>=7||!["uiScale","paddingLeft","paddingRight","paddingTop","paddingBottom"].includes(key)));
  if(!Array.isArray(data)||data.some(node=>!node||(isComponent(node.kind)?v<(isScript(node.kind)?11:10):fields.some(key=>!Object.hasOwn(node,key)))))return null;
  const nodes=restoreNodes(data,{detached:kind==="branch"});
  if(!nodes||(kind==="branch"&&nodes.filter(node=>node.parent===null).length!==1))return null;
  const result={kind,name,nodes};
  if(rawPalette!==undefined){const palette=normalizePalette(rawPalette);if(!palette||kind!=="project")return null;result.palette=palette;}
  if(rawScreen!==undefined){const screen=restoreScreenGui(rawScreen);if(!screen||kind!=="project")return null;result.screen=screen;}
  if(animations!==undefined){
   if(kind!=="project"||v<11)return null;
   result.animations=normalizeAnimations(animations,nodes);
   if(!result.animations)return null;
  }
  if(procedures!==undefined){
   if(kind!=="project"||v<12||!validateLogic(procedures,nodes,result.animations??[]))return null;
   result.procedures=procedures;
  }
  return result;
 }catch{return null;}
}
export function branchNodes(nodes,id){
 const rest=new Set(removeNode(nodes,id).map(node=>node.id));
 return nodes.filter(node=>!rest.has(node.id)).map(node=>node.id===id?{...node,parent:null}:node);
}
export function insertBranch(nodes,branch,parent){
 if(!branch.length||capacityError(nodes,branch))return null;
 const destination=nodes.find(node=>node.id===parent);
 if((parent!==null&&!destination)||!branch.filter(node=>node.parent===null).every(node=>canParent(node.kind,destination?.kind??null)))return null;
 const used=new Set(nodes.map(node=>node.id)),ids=new Map();
 let next=1;
 const copies=branch.map(node=>{
  while(used.has(next))next++;
  const id=next++;ids.set(node.id,id);
  return {...node,id,parent:node.parent===null?parent:ids.get(node.parent)};
 });
 return {nodes:[...nodes,...copies.map(node=>remapNavigation(node,id=>ids.get(id)))],id:copies[0].id,ids};
}
export function dropBranch(nodes,id,target,placement,reposition){
 const selected=new Set(Array.isArray(id)?id:[id]),byId=new Map(nodes.map(node=>[node.id,node]));
 const roots=nodes.filter(node=>{
  if(!selected.has(node.id))return false;
  for(let parent=node.parent;parent!==null;parent=byId.get(parent).parent)if(selected.has(parent))return false;
  return true;
 });
 const destination=byId.get(target);
 if(!roots.length||(!destination&&target!==null)||!["before","after","inside"].includes(placement))return nodes;
 if(placement!=="inside"&&!destination)return nodes;
 const parent=placement==="inside"?target:destination.parent;
 const moving=new Set(roots.map(node=>node.id));
 for(let ancestor=target;ancestor!==null;ancestor=byId.get(ancestor).parent)if(moving.has(ancestor))return nodes;
 if(roots.some(node=>!canParent(node.kind,parent===null?null:byId.get(parent)?.kind)))return nodes;
 const children=new Map();
 for(const node of nodes){
  if(moving.has(node.id))continue;
  if(!children.has(node.parent))children.set(node.parent,[]);
  children.get(node.parent).push(node);
 }
 const siblings=children.get(parent)??[];
 const index=placement==="inside"?siblings.length:siblings.findIndex(node=>node.id===target)+(placement==="after"?1:0);
 siblings.splice(index,0,...roots.map(node=>node.parent===parent?node:{...(reposition?.(node,parent)??node),parent}));
 children.set(parent,siblings);
 const result=[];
 function visit(key){
  for(const node of children.get(key)??[]){result.push(node);visit(node.id);}
 }
 visit(null);
 return result.every((node,i)=>node===nodes[i])?nodes:result;
}
export function parentSize(nodes,id,viewport){
 const byId=new Map(nodes.map(node=>[node.id,node]));
 const chain=[];
 let node=byId.get(id);
 while(node?.parent!=null){node=byId.get(node.parent);if(!node)break;chain.push(node);}
 return chain.reverse().reduce(([pw,ph],item)=>{
  const [width,height]=logicalNodeSize(item,pw,ph);
  return paddedSize(item,width,item.kind==="ScrollingFrame"?Math.max(height,item.canvasHeight):height);
 },viewport);
}
export function scaleNode(node,[width,height],scope="both",unit="scale"){
 const converted={...node};
 const position=[["x","xScale",width],["y","yScale",height]];
 const size=[["width","widthScale",width],["height","heightScale",height]];
 for(const [offset,scale,base] of scope==="position"?position:scope==="size"?size:[...position,...size]){
  const value=unit==="offset"?node[offset]+node[scale]*base:node[scale]+node[offset]/base;
  const field=unit==="offset"?offset:scale;
  const [min,max]=bounds[field];
  if(!Number.isFinite(value)||value<min||value>max)return null;
  converted[field]=clamp(field,value);
  converted[unit==="offset"?scale:offset]=0;
 }
 return converted;
}


const luauMarker="-- RoProfile UI project: ";
export function projectLuau(nodes,screen,animations=[],procedures=[]){
 const layout=exportLayout(nodes,screen);
 if(procedures.length||animations.some(clip=>clip.timing))return layout+"\n\n"+interactiveAnimationLuau(animations).trimEnd()+"\n\n"+logicLuau(procedures,nodes).trimEnd();
 return animations.length?layout+"\n\n"+animationLuau(animations).trimEnd():layout;
}
export function encodeLuauProject(name,nodes,palette,screen,animations=[],procedures=[]){
 const data=new TextEncoder().encode(encodeProject("project",name,nodes,palette,screen,0,animations,procedures));
 let binary="";
 for(const byte of data)binary+=String.fromCharCode(byte);
 return luauMarker+btoa(binary)+"\n"+projectLuau(nodes,screen,animations,procedures).trimEnd();
}
export function decodeLuauProject(text,report=()=>{}){
 if(typeof text!=="string"||text.length>fileLimit||!text.startsWith(luauMarker))return null;
 const lineBreak=text.indexOf("\n");
 if(lineBreak<0)return null;
 const code=text.slice(lineBreak+1).replace(/\r\n/g,"\n").trimEnd();
 try{
  const binary=atob(text.slice(luauMarker.length,lineBreak).trim());
  const source=new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(binary,c=>c.charCodeAt(0)));
  const data=decodeProject(source,report);
  if(!data)return null;
  const version=JSON.parse(source).version;
  return data?.kind==="project"&&(version<9||projectLuau(data.nodes,data.screen,data.animations,data.procedures).trimEnd()===code)?data:null;
 }catch{return null;}
}
