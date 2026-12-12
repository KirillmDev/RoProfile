import {layoutSchemas,normalizeLayout,nodeLayout,layoutLuau} from "./studio-editor-layouts.mjs?v=5";
import {fontFamilies} from "./studio-editor-fonts.mjs?v=1";
import {colorValue} from "./studio-core.mjs?v=2";
import {quoteLuau,screenGuiLines} from "./studio-ui-core.mjs?v=3";

export const scrollEnums=[
 ["ElasticBehavior","elasticBehavior","ElasticBehavior",["WhenScrollable","Always","Never"]],
 ["HorizontalScrollBarInset","horizontalScrollBarInset","ScrollBarInset",["None","ScrollBar","Always"]],
 ["VerticalScrollBarInset","verticalScrollBarInset","ScrollBarInset",["None","ScrollBar","Always"]],
 ["VerticalScrollBarPosition","verticalScrollBarPosition","VerticalScrollBarPosition",["Right","Left"]]
];
export const scrollImages=[["TopImage","scrollTopImage"],["MidImage","scrollMidImage"],["BottomImage","scrollBottomImage"]];
export const kinds=["Frame","CanvasGroup","TextLabel","TextButton","TextBox","ImageLabel","ImageButton","ScrollingFrame","ViewportFrame","VideoFrame"];
// ViewportFrame does not render nested GuiObjects in Roblox.
export const canContain=kind=>kinds.includes(kind)&&kind!=="ViewportFrame";
export const isText=kind=>["TextLabel","TextButton","TextBox"].includes(kind);
export const isImage=kind=>["ImageLabel","ImageButton"].includes(kind);
export const fonts=["SourceSans","SourceSansBold","Gotham","GothamBold","Arial","Code"];
export const fontWeights=["Thin","ExtraLight","Light","Regular","Medium","SemiBold","Bold","ExtraBold","Heavy"];
export const limit=500;
export const instanceLimit=2000;
export const fileLimit=5*1024*1024;
export const projectLimit=20;
export function capacityError(nodes,extra=[]){
 const instances=nodes.length+extra.length;
 if(instances>instanceLimit)return ["Instance limit exceeded",instances,instanceLimit];
 const guis=guiCount(nodes)+guiCount(extra);
 if(guis>limit)return ["GUI object limit exceeded",guis,limit];
 return null;
}
export const paddingSides=["Left","Right","Top","Bottom"];
export const flexModes=["None","Grow","Shrink","Fill","Custom"];
export const lineAlignments=["Automatic","Start","Center","End","Stretch"];
export function paddingInsets(node,width,height){
 return paddingSides.map((side,i)=>node["padding"+side]+node["padding"+side+"Scale"]*(i<2?width:height));
}
export function paddedSize(node,width,height){
 const [left,right,top,bottom]=paddingInsets(node,width,height);
 return [Math.max(1,width-left-right),Math.max(1,height-top-bottom)];
}
export const automaticSizes=["None","X","Y","XY"];
export const bounds={rectOffsetX:[0,16384],rectOffsetY:[0,16384],rectSizeX:[0,16384],rectSizeY:[0,16384],sliceLeft:[0,16384],sliceTop:[0,16384],sliceRight:[0,16384],sliceBottom:[0,16384],tileOffsetX:[0,16384],tileOffsetY:[0,16384],tileScaleX:[0,8,.000001],tileScaleY:[0,8,.000001],sliceScale:[.01,100,.01],paddingLeftScale:[0,2,.000001],paddingRightScale:[0,2,.000001],paddingTopScale:[0,2,.000001],paddingBottomScale:[0,2,.000001],flexGrow:[0,100,.01],flexShrink:[0,100,.01],uiScale:[.01,5,.01],paddingLeft:[0,4096],paddingRight:[0,4096],paddingTop:[0,4096],paddingBottom:[0,4096],listGap:[0,512],groupTransparency:[0,1,.01],layoutOrder:[-100000,100000],selectionOrder:[-100000,100000],x:[-4096,4096],y:[-4096,4096],width:[0,4096],height:[0,4096],radius:[0,1000],textSize:[1,100], xScale:[-2,2,.000001],yScale:[-2,2,.000001],widthScale:[0,2,.000001],heightScale:[0,2,.000001],
 anchorX:[0,1,.01],anchorY:[0,1,.01],rotation:[-180,180],transparency:[0,1,.01],textTransparency:[0,1,.01],textStrokeTransparency:[0,1,.01],maxVisibleGraphemes:[-1,2147483647],imageTransparency:[0,1,.01],zIndex:[1,100],stroke:[0,20],strokeTransparency:[0,1,.01],borderSize:[0,20],gradientRotation:[-180,180],gradientOffsetX:[-2,2,.01],gradientOffsetY:[-2,2,.01],gradientTime:[.01,.99,.01],gradientStartTransparency:[0,1,.01],gradientMidTransparency:[0,1,.01],gradientEndTransparency:[0,1,.01],lineHeight:[.01,10,.000001],canvasWidth:[0,8192],canvasHeight:[0,8192],canvasScaleX:[0,10,.000001],canvasScaleY:[0,10,.000001],canvasPositionX:[0,8192],canvasPositionY:[0,8192],scrollBarThickness:[0,100],scrollBarTransparency:[0,1,.000001],ratio:[.001,4096,.001],minWidth:[0,8192],minHeight:[0,8192],maxWidth:[1,8192],maxHeight:[1,8192],minText:[1,100],maxText:[1,100]};
export function clamp(key,value){
 const [min,max,step=1]=bounds[key];
 return Math.min(max,Math.max(min,Number((Math.round(value/step)*step).toFixed(6))));
}

export const navigationLinks=["NextSelectionUp","NextSelectionDown","NextSelectionLeft","NextSelectionRight"];
export function remapNavigation(node,resolve){
 if(isComponent(node.kind))return node;
 const links=navigationLinks.map(key=>[key,resolve(node[key])??null]);
 return links.every(([key,value])=>node[key]===value)?node:{...node,...Object.fromEntries(links)};
}

export function makeNode(id,kind,parent){
 const containerDefaults=["Frame","ScrollingFrame","CanvasGroup"].includes(kind);
 return {id,kind,parent,...Object.fromEntries(navigationLinks.map(key=>[key,null])),name:kind+" "+id,x:24,y:24,width:containerDefaults?320:180,height:containerDefaults?220:48,
  radius:kind==="ScrollingFrame"?0:12,color:containerDefaults?"#233557":"#4569d8",textColor:"#ffffff",text:containerDefaults?"":kind,textSize:18,xScale:0,yScale:0,widthScale:0,heightScale:0,anchorX:0,anchorY:0,rotation:0,zIndex:Math.min(id,100),
  transparency:0,textTransparency:0,textStrokeTransparency:1,textStrokeColor:"#000000",maxVisibleGraphemes:-1,autoButtonColor:true,richText:false,imageTransparency:0,visible:true,clip:false,wrapped:true,
  horizontal:"Center",vertical:"Center",font:"SourceSans",fontFamily:"",fontWeight:"Regular",fontStyle:"Normal",
  automaticSize:"None",strokeEnabled:true,flexEnabled:false,flexMode:"None",flexGrow:1,flexShrink:1,flexAlignment:"Automatic",paddingLeftScale:0,paddingRightScale:0,paddingTopScale:0,paddingBottomScale:0,uiScale:1,paddingLeft:0,paddingRight:0,paddingTop:0,paddingBottom:0,layout:null,listLayout:"None",listGap:0,placeholder:"",placeholderColor:"#b2b2b2",clearText:true,multiLine:false,textEditable:true,groupColor:"#ffffff",groupTransparency:0,
  imageColor:"#ffffff",resampleMode:"Default",rectOffsetX:0,rectOffsetY:0,rectSizeX:0,rectSizeY:0,sliceLeft:0,sliceTop:0,sliceRight:0,sliceBottom:0,tileOffsetX:0,tileOffsetY:0,tileScaleX:1,tileScaleY:1,sliceScale:1,scaleType:"Stretch",interactable:true,selectable:["TextButton","ImageButton","TextBox","ScrollingFrame"].includes(kind),
  layoutOrder:0,selectionOrder:0,borderMode:"Outline",active:["TextButton","ImageButton","ScrollingFrame"].includes(kind),textScaled:false,stroke:0,strokeColor:"#ffffff",strokeTransparency:0,borderSize:0,borderColor:"#1b2a35",
  gradient:false,gradientStart:"#ffffff",gradientMid:"#aaaaaa",gradientEnd:"#666666",gradientRotation:0,gradientMiddle:false,gradientTime:.5,gradientStartTransparency:0,gradientMidTransparency:0,gradientEndTransparency:0,gradientColors:null,gradientTransparency:null,gradientOffsetX:0,gradientOffsetY:0,gradientTarget:"object",image:"",hoverImage:"",pressedImage:"",lineHeight:1,textTruncate:"None",textDirection:"Auto",canvasHeight:500,canvasWidth:0,canvasScaleX:0,canvasScaleY:0,canvasPositionX:0,canvasPositionY:0,automaticCanvasSize:"None",scrollDirection:"Y",scrollingEnabled:true,modal:false,video:"",looped:false,
  ...Object.fromEntries(scrollEnums.map(([,key,,values])=>[key,values[0]])),...Object.fromEntries(scrollImages.map(([,key])=>[key,""])),scrollBarThickness:12,scrollBarColor:"#ffffff",scrollBarTransparency:0,aspectConstraint:false,ratio:1,sizeConstraint:false,minWidth:0,minHeight:0,maxWidth:8192,maxHeight:8192,textConstraint:false,minText:8,maxText:36};
}

const defaultImageTexture=makeNode(1,"ImageLabel",null);
const imageTextureKeys=["rectOffsetX","rectOffsetY","rectSizeX","rectSizeY","sliceLeft","sliceTop","sliceRight","sliceBottom",
 "sliceScale","tileScaleX","tileOffsetX","tileScaleY","tileOffsetY","resampleMode"];

export function restoreNodes(raw,{detached=false}={}){
 if(!Array.isArray(raw)||raw.length>instanceLimit||guiCount(raw.filter(Boolean))>limit)return null;
 const known=new Map(),result=[];
 for(const entry of raw){
  if(!entry||typeof entry!=="object")return null;
  if(isComponent(entry.kind)){
   const {id,parent,kind,name}=entry;
   if(!Number.isSafeInteger(id)||id<1||id>1e6||known.has(id)||typeof name!=="string"||!name.trim()||name.length>80||
    (parent!==null&&!known.has(parent))||!canParent(kind,parent===null?null:known.get(parent).kind,detached))return null;
   const component=normalizeComponent(entry);
   if(!component)return null;
   known.set(id,component);result.push(component);continue;
  }
  const node=makeNode(entry.id,entry.kind,entry.parent);
  for(const key of Object.keys(node))if(Object.hasOwn(entry,key))node[key]=entry[key];
  if(!node||!Number.isSafeInteger(node.id)||node.id<1||node.id>1e6||known.has(node.id)||!kinds.includes(node.kind))return null;
  if(!canParent(node.kind,node.parent===null?null:known.get(node.parent)?.kind))return null;
  if(Object.keys(bounds).some(key=>!Number.isFinite(node[key])||clamp(key,node[key])!==node[key]))return null;
  if(![node.color,node.scrollBarColor,node.textColor,node.textStrokeColor,node.strokeColor,node.borderColor,node.placeholderColor,node.groupColor,node.imageColor,node.gradientStart,node.gradientMid,node.gradientEnd].every(value=>typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value))||typeof node.text!=="string"||node.text.length>120)return null;
  if(typeof node.name!=="string"||!node.name.trim()||node.name.length>80||typeof node.placeholder!=="string"||node.placeholder.length>120||![node.image,node.hoverImage,node.pressedImage,node.video,...scrollImages.map(([,key])=>node[key])].every(value=>typeof value==="string"&&/^\d{0,18}$/.test(value)))return null;
  if((node.fontFamily!==""&&!Object.hasOwn(fontFamilies,node.fontFamily))||!fontWeights.includes(node.fontWeight)||!["Normal","Italic"].includes(node.fontStyle))return null;
  if(!fonts.includes(node.font)||!["Left","Center","Right"].includes(node.horizontal)||!["Top","Center","Bottom"].includes(node.vertical)||![node.visible,node.clip,node.wrapped,node.active,node.textScaled,node.gradient,node.gradientMiddle,node.aspectConstraint,node.sizeConstraint,node.textConstraint,node.interactable,node.selectable,node.clearText,node.multiLine,node.textEditable,node.autoButtonColor,node.richText,node.scrollingEnabled,node.modal,node.looped].every(v=>typeof v==="boolean"))return null;
  if(!["object","stroke"].includes(node.gradientTarget)||
   !validSequence(node.gradientColors,value=>typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value))||
   !validSequence(node.gradientTransparency,value=>Number.isFinite(value)&&value>=0&&value<=1))return null;
  if(node.minWidth>node.maxWidth||node.minHeight>node.maxHeight||node.minText>node.maxText||node.textConstraint&&!isText(node.kind))return null;
  if(!["Default","Pixelated"].includes(node.resampleMode)||node.sliceLeft>node.sliceRight||node.sliceTop>node.sliceBottom)return null;
 if(!["Stretch","Slice","Tile","Fit","Crop"].includes(node.scaleType)||!["Outline","Middle","Inset"].includes(node.borderMode))return null;
  if(!["None","Vertical","Horizontal"].includes(node.listLayout)||node.listLayout!=="None"&&!canContain(node.kind))return null;
  if(node.layout!==null){node.layout=canContain(node.kind)?normalizeLayout(node.layout):null;if(!node.layout)return null;}
  if(typeof node.flexEnabled!=="boolean"||!flexModes.includes(node.flexMode)||!lineAlignments.includes(node.flexAlignment))return null;
  if(scrollEnums.some(([,key,,values])=>!values.includes(node[key])))return null;
  if(!automaticSizes.includes(node.automaticCanvasSize)||!["X","Y","XY"].includes(node.scrollDirection)||!["None","AtEnd","SplitWord"].includes(node.textTruncate)||!["Auto","LeftToRight","RightToLeft"].includes(node.textDirection))return null;
  if(!automaticSizes.includes(node.automaticSize)||typeof node.strokeEnabled!=="boolean")return null;
  known.set(node.id,node);result.push(node);
 }
 return result.map(node=>remapNavigation(node,id=>id!==node.id&&known.has(id)&&!isComponent(known.get(id).kind)?id:null));
}

export function removeNode(nodes,id){
 const removed=new Set([id]);
 return nodes.filter(node=>{
  if(removed.has(node.parent))removed.add(node.id);
  return !removed.has(node.id);
 });
}

export function moveInto(nodes,id,parent){
 const node=nodes.find(n=>n.id===id);
 if(!node||node.parent===parent)return nodes;
 const others=removeNode(nodes,id);
 if((parent!==null&&!others.some(n=>n.id===parent))||!canParent(node.kind,parent===null?null:others.find(n=>n.id===parent).kind))return nodes;
 const kept=new Set(others.map(n=>n.id));
 return [...others,{...node,parent},...nodes.filter(n=>n.id!==id&&!kept.has(n.id))];
}

export function duplicateBranch(nodes,id){
 const remaining=new Set(removeNode(nodes,id).map(node=>node.id));
 const branch=nodes.filter(node=>!remaining.has(node.id));
 if(!branch.length||capacityError(nodes,branch))return null;
 const ids=new Map(),used=new Set(nodes.map(node=>node.id));
 let next=1;
 for(const node of branch){
  while(used.has(next))next++;
  ids.set(node.id,next);used.add(next);
 }
 const root=branch[0],names=new Set(nodes.filter(node=>node.parent===root.parent).map(node=>node.name));
 let suffix=2,label;
 do{label=root.name.slice(0,72)+" ("+(suffix++)+")";}while(names.has(label));
 const copies=branch.map(node=>({...node,id:ids.get(node.id),parent:ids.get(node.parent)??node.parent,
  ...(node.id===id?{name:label,...(!isComponent(node.kind)?{x:clamp("x",node.x+16),y:clamp("y",node.y+16)}:{})}:{})}));
 return {nodes:[...nodes,...copies.map(node=>remapNavigation(node,target=>ids.get(target)??target))],id:ids.get(id),ids};
}

const numeric=(value,min,max,type="float")=>({type,default:value,min,max});
const enumSpec=(name,values,value)=>({type:"token",name,values,default:value});
const tuple=(type,...value)=>({type,default:value});
const flag=value=>({type:"bool",default:value});
const colorSpec={type:"Color3",default:"#ffffff"};
export const isScript=kind=>kind==="LocalScript"||kind==="ModuleScript";
export const scriptSourceLimit=100000;
export const componentSchemas={
 LocalScript:{Source:{type:"ProtectedString",default:""},Disabled:flag(false)},
 ModuleScript:{Source:{type:"ProtectedString",default:"return {}\n"}},
 UICorner:{CornerRadius:tuple("UDim",0,12)},
 UIStroke:{Color:colorSpec,Thickness:numeric(1,0,100),Transparency:numeric(0,0,1),Enabled:flag(true),
  ApplyStrokeMode:enumSpec("ApplyStrokeMode",["Contextual","Border"],"Border"),LineJoinMode:enumSpec("LineJoinMode",["Round","Bevel","Miter"],"Round"),StrokeSizingMode:enumSpec("StrokeSizingMode",["FixedSize","ScaledSize"],"FixedSize"),BorderStrokePosition:enumSpec("BorderStrokePosition",["Outer","Center","Inner"],"Outer"),BorderOffset:tuple("UDim",0,0),ZIndex:numeric(1,0,10000,"int")},
 UIGradient:{Color:tuple("ColorSequence",[0,"#ffffff"],[1,"#aaaaaa"]),
  Transparency:tuple("NumberSequence",[0,0],[1,0]),Rotation:numeric(0,-360,360),Offset:tuple("Vector2",0,0),Enabled:flag(true)},
 UIPadding:Object.fromEntries(paddingSides.map(side=>["Padding"+side,tuple("UDim",0,0)])),
 UIScale:{Scale:numeric(1,.01,5)},
 UIFlexItem:{FlexMode:enumSpec("UIFlexMode",flexModes,"None"),GrowRatio:numeric(1,0,100),
  ShrinkRatio:numeric(1,0,100),ItemLineAlignment:enumSpec("ItemLineAlignment",lineAlignments,"Automatic")},
 UIAspectRatioConstraint:{AspectRatio:numeric(1,.01,1000),AspectType:enumSpec("AspectType",["FitWithinMaxSize","ScaleWithParentSize"],"FitWithinMaxSize"),
  DominantAxis:enumSpec("DominantAxis",["Width","Height"],"Width")},
 UISizeConstraint:{MinSize:tuple("Vector2",0,0),MaxSize:tuple("Vector2",8192,8192)},
 UITextSizeConstraint:{MinTextSize:numeric(8,1,100,"int"),MaxTextSize:numeric(36,1,100,"int")},
 ...layoutSchemas
};
export const isComponent=kind=>Object.hasOwn(componentSchemas,kind);
export const guiCount=nodes=>nodes.reduce((count,node)=>count+Number(!isComponent(node.kind)),0);
export function canParent(kind,parent,detached=false){
 if(isScript(kind))return parent===null||kinds.includes(parent)||isScript(parent);
 if(!isComponent(kind))return kinds.includes(kind)&&(parent===null||canContain(parent));
 if(parent===null)return detached||Object.hasOwn(layoutSchemas,kind)||kind==="UIPadding";
 if(parent==="UIStroke")return kind==="UIGradient";
 if(kind==="UITextSizeConstraint")return isText(parent);
 return kinds.includes(parent);
}
export function makeComponent(id,kind,parent,props={}){
 return {id,kind,parent,name:kind,props:Object.fromEntries(Object.entries(componentSchemas[kind]).map(([key,spec])=>
  [key,structuredClone(Object.hasOwn(props,key)?props[key]:spec.default)]))};
}
function validComponentValue(spec,value){
 if(spec.values)return value!==null&&spec.values.includes(value);
 if(spec.type==="Color3")return typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value);
 if(spec.type==="ColorSequence"||spec.type==="NumberSequence")return Array.isArray(value)&&validSequence(value,
  spec.type==="ColorSequence"?v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v):v=>Number.isFinite(v)&&v>=0&&v<=1);
 if(spec.type==="bool")return typeof value==="boolean";
 if(spec.type==="ProtectedString")return typeof value==="string"&&value.length<=scriptSourceLimit&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value);
 if(Array.isArray(spec.default))return Array.isArray(value)&&value.length===spec.default.length&&value.every((n,i)=>
  Number.isFinite(n)&&Math.abs(n)<=8192&&(spec.type==="Vector2"||(i%2?Number.isInteger(n):Math.abs(n)<=8)));
 return Number.isFinite(value)&&value>=spec.min&&value<=spec.max&&(spec.type!=="int"||Number.isInteger(value));
}
export function normalizeComponent(entry){
 if(!entry.props||typeof entry.props!=="object"||Array.isArray(entry.props))return null;
 const component={...makeComponent(entry.id,entry.kind,entry.parent,entry.props),name:entry.name};
 const values=component.props;
 if(!Object.entries(componentSchemas[entry.kind]).every(([key,spec])=>validComponentValue(spec,values[key])))return null;
 if(entry.kind==="UISizeConstraint"&&values.MinSize.some((v,i)=>v<0||v>values.MaxSize[i]))return null;
 if(entry.kind==="UITextSizeConstraint"&&values.MinTextSize>values.MaxTextSize)return null;
 return component;
}
const legacyDefaults=()=>({radius:0,stroke:0,strokeEnabled:true,strokeColor:"#ffffff",strokeTransparency:0,
 gradient:false,gradientStart:"#ffffff",gradientMid:"#aaaaaa",gradientEnd:"#666666",gradientMiddle:false,gradientTime:.5,
 gradientStartTransparency:0,gradientMidTransparency:0,gradientEndTransparency:0,gradientRotation:0,gradientOffsetX:0,gradientOffsetY:0,
 gradientColors:null,gradientTransparency:null,gradientTarget:"object",aspectConstraint:false,ratio:1,sizeConstraint:false,
 minWidth:0,minHeight:0,maxWidth:8192,maxHeight:8192,textConstraint:false,minText:8,maxText:36,uiScale:1,flexEnabled:false,
 flexMode:"None",flexGrow:1,flexShrink:1,flexAlignment:"Automatic",layout:null,listLayout:"None",listGap:0,
 ...Object.fromEntries(paddingSides.flatMap(side=>[["padding"+side,0],["padding"+side+"Scale",0]]))});
export const modifierFields=new Set(Object.keys(legacyDefaults()));
export function migrateComponents(nodes){
 const known=new Set(nodes.map(node=>node.id)),byParent=new Map();
 for(const node of nodes)if(isComponent(node.kind)){
  if(!byParent.has(node.parent))byParent.set(node.parent,new Set());
  byParent.get(node.parent).add(node.kind);
 }
 let id=1;
 return nodes.flatMap(node=>{
  if(isComponent(node.kind))return [node];
  const result=[{...node,...legacyDefaults()}];
  const add=(kind,props,parent=node.id)=>{
   if(byParent.get(parent)?.has(kind))return null;
   while(known.has(id))id++;
   const component=makeComponent(id,kind,parent,props);
   known.add(id++);result.push(component);return component;
  };
  if(node.radius&&node.kind!=="ScrollingFrame")add("UICorner",{CornerRadius:[0,node.radius]});
  const stroke=node.stroke?add("UIStroke",{Thickness:node.stroke,Color:node.strokeColor,Transparency:node.strokeTransparency,Enabled:node.strokeEnabled}):null;
  if(node.gradient&&(node.gradientTarget==="stroke"?stroke:hasObjectGradient(node.kind))){
   const {colors,alpha}=gradientSequences(node);
   add("UIGradient",{Color:colors,Transparency:alpha,Rotation:node.gradientRotation,Offset:[node.gradientOffsetX,node.gradientOffsetY]},
    node.gradientTarget==="stroke"?stroke.id:node.id);
  }
  if(node.uiScale!==1)add("UIScale",{Scale:node.uiScale});
  const padding=Object.fromEntries(paddingSides.map(side=>["Padding"+side,[node["padding"+side+"Scale"],node["padding"+side]]]));
  if(Object.values(padding).some(pair=>pair.some(Boolean)))add("UIPadding",padding);
  if(node.flexEnabled)add("UIFlexItem",{FlexMode:node.flexMode,GrowRatio:node.flexGrow,ShrinkRatio:node.flexShrink,ItemLineAlignment:node.flexAlignment});
  if(node.aspectConstraint)add("UIAspectRatioConstraint",{AspectRatio:node.ratio});
  if(node.sizeConstraint)add("UISizeConstraint",{MinSize:[node.minWidth,node.minHeight],MaxSize:[node.maxWidth,node.maxHeight]});
  if(node.textConstraint)add("UITextSizeConstraint",{MinTextSize:node.minText,MaxTextSize:node.maxText});
  const layout=nodeLayout(node);
  if(layout)add(layout.kind,layout);
  return result;
 });
}
export function projectGui(nodes,isHidden=()=>false){
 const guis=nodes.filter(node=>!isComponent(node.kind)).map(node=>({...node}));
 const owners=new Map(guis.map(node=>[node.id,node])),byId=new Map(nodes.map(node=>[node.id,node]));
 const strokeGradients=new Map();
 for(const node of nodes)if(node.kind==="UIGradient"&&!isHidden(node.id)&&!strokeGradients.has(node.parent))strokeGradients.set(node.parent,node);
 const effects=new Map();
 function first(owner,key){
  if(!effects.has(owner.id))effects.set(owner.id,new Set());
  const seen=effects.get(owner.id);
  if(seen.has(key))return false;
  seen.add(key);return true;
 }
 for(const {id,kind,parent,props} of nodes){
  if(isScript(kind))continue;
  if(!isComponent(kind)||isHidden(id))continue;
  const host=byId.get(parent),owner=owners.get(host?.kind==="UIStroke"?host.parent:parent);
  if(!owner)continue;
  if(kind==="UIStroke"){
   const child=strokeGradients.get(id);
   const gradient=child?.props.Enabled?child.props:null;
   owner.strokes??=[];
   owner.strokes.push({...props,gradient});
  }
  if(!first(host??owner,Object.hasOwn(layoutSchemas,kind)?"Layout":kind))continue;
  switch(kind){
   case "UICorner":owner.radius=props.CornerRadius[1];owner.cornerScale=props.CornerRadius[0];break;
   case "UIStroke":Object.assign(owner,{stroke:props.Thickness,strokeColor:props.Color,strokeTransparency:props.Transparency,strokeEnabled:props.Enabled});break;
   case "UIGradient":{
    const gradient={gradient:props.Enabled,gradientColors:props.Color,gradientTransparency:props.Transparency,gradientRotation:props.Rotation,
     gradientOffsetX:props.Offset[0],gradientOffsetY:props.Offset[1]};
    if(host?.kind==="UIStroke"){
     if(nodes.find(node=>node.parent===owner.id&&node.kind==="UIStroke"&&!isHidden(node.id))===host)owner.strokePaint=gradient;
    }else Object.assign(owner,gradient);
    break;
   }
   case "UIPadding":for(const side of paddingSides)[owner["padding"+side+"Scale"],owner["padding"+side]]=props["Padding"+side];break;
   case "UIScale":owner.uiScale=props.Scale;break;
   case "UIFlexItem":Object.assign(owner,{flexEnabled:true,flexMode:props.FlexMode,flexGrow:props.GrowRatio,flexShrink:props.ShrinkRatio,flexAlignment:props.ItemLineAlignment});break;
   case "UIAspectRatioConstraint":Object.assign(owner,{aspectConstraint:true,ratio:props.AspectRatio});break;
   case "UISizeConstraint":owner.sizeConstraint=true;[owner.minWidth,owner.minHeight]=props.MinSize;[owner.maxWidth,owner.maxHeight]=props.MaxSize;break;
   case "UITextSizeConstraint":Object.assign(owner,{textConstraint:true,minText:props.MinTextSize,maxText:props.MaxTextSize});break;
   default:owner.layout={kind,...props};
  }
 }
 return guis;
}
export function componentLuau(spec,value){
 if(spec.type==="Color3")return colorValue(value).luau;
 if(spec.type==="Vector2")return `Vector2.new(${value.join(", ")})`;
 if(spec.type==="ColorSequence"||spec.type==="NumberSequence"){
  const keypoint=spec.type==="ColorSequence"?"ColorSequenceKeypoint":"NumberSequenceKeypoint";
  const points=value.map(([time,v])=>`${keypoint}.new(${time}, ${spec.type==="ColorSequence"?colorValue(v).luau:v})`);
  return `${spec.type}.new({${points.join(", ")}})`;
 }
 return layoutLuau(spec,value);
}

export const gradientLimit=12;
export const hasObjectGradient=kind=>["Frame","TextLabel","TextButton","ImageLabel","ImageButton"].includes(kind);

function validSequence(points,validValue){
 if(points===null)return true;
 if(!Array.isArray(points)||points.length<2||points.length>gradientLimit)return false;
 return points.every((point,index)=>Array.isArray(point)&&point.length===2&&Number.isFinite(point[0])&&point[0]===Number(point[0].toFixed(2))&&validValue(point[1])&&
  (index===0?point[0]===0:point[0]>points[index-1][0])&&
  (index===points.length-1?point[0]===1:point[0]<1));
}

export function gradientSequences(node){
 const stops=[[0,node.gradientStart,node.gradientStartTransparency]];
 if(node.gradientMiddle)stops.push([node.gradientTime,node.gradientMid,node.gradientMidTransparency]);
 stops.push([1,node.gradientEnd,node.gradientEndTransparency]);
 return {
  colors:node.gradientColors??stops.map(([time,color])=>[time,color]),
  alpha:node.gradientTransparency??stops.map(([time,,transparency])=>[time,transparency])
 };
}

export function sequenceValue(points,time){
 const exact=points.find(point=>point[0]===time);
 if(exact)return exact[1];
 const index=points.findIndex(point=>point[0]>time);
 if(index<1)return (index===0?points[0]:points.at(-1))[1];
 const [[start,a],[end,b]]=points.slice(index-1,index+1),ratio=(time-start)/(end-start);
 if(typeof a==="number")return a+(b-a)*ratio;
 return "#"+[1,3,5].map(i=>{
  const x=parseInt(a.slice(i,i+2),16),y=parseInt(b.slice(i,i+2),16);
  return Math.round(x+(y-x)*ratio).toString(16).padStart(2,"0");
 }).join("");
}

export function gradientStops(node){
 const {colors,alpha}=gradientSequences(node);
 const times=[...new Set([...colors,...alpha].map(([time])=>time))].sort((a,b)=>a-b);
 return times.map(time=>[time,sequenceValue(colors,time),sequenceValue(alpha,time)]);
}

export function logicalNodeSize(node,pw,ph,content=[0,0]){
 let width=Math.max(1,node.width+node.widthScale*pw),height=Math.max(1,node.height+node.heightScale*ph);
 if(node.automaticSize.includes("X"))width=Math.max(width,Math.min(pw,content[0]));
 if(node.automaticSize.includes("Y"))height=Math.max(height,Math.min(ph,content[1]));
 if(node.sizeConstraint){
  width=Math.max(node.minWidth,Math.min(node.maxWidth,width));
  height=Math.max(node.minHeight,Math.min(node.maxHeight,height));
 }
 if(node.aspectConstraint){
  width=Math.min(width,height*node.ratio);
  height=width/node.ratio;
 }
 return [width,height];
}

export function listPositions(container,children,width,height){
 if(!container||container.listLayout==="None")return new Map();
 const axis=container.listLayout==="Horizontal"?0:1,positions=new Map();
 let offset=0;
 for(const child of children.filter(node=>node.visible).sort((a,b)=>a.layoutOrder-b.layoutOrder)){
  positions.set(child.id,axis?[0,offset]:[offset,0]);
  offset+=logicalNodeSize(child,width,height)[axis]+container.listGap;
 }
 return positions;
}

export const screenGuiEnums={ScreenInsets:["None","DeviceSafeInsets","CoreUISafeInsets","TopbarSafeInsets"],ZIndexBehavior:["Global","Sibling"]};
export const screenGuiDefaults={Enabled:true,ResetOnSpawn:true,IgnoreGuiInset:false,ClipToDeviceSafeArea:true,DisplayOrder:0,ScreenInsets:"CoreUISafeInsets",ZIndexBehavior:"Sibling"};
export function restoreScreenGui(value){
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const result={...screenGuiDefaults};
 for(const [key,fallback] of Object.entries(screenGuiDefaults)){
  if(!Object.hasOwn(value,key))continue;
  const item=value[key],choices=screenGuiEnums[key];
  if(choices?!choices.includes(item):typeof fallback==="boolean"?typeof item!=="boolean":!Number.isSafeInteger(item)||Math.abs(item)>2147483647)return null;
  result[key]=item;
 }
 return result;
}

export function exportLayout(nodes,screen){
 const lines=screenGuiLines("RoProfileUIEditor");
 if(screen)for(const [key,value] of Object.entries(screen))lines.push(`screenGui.${key} = ${screenGuiEnums[key]?`Enum.${key}.${value}`:value}`);
 nodes.forEach(item=>{
  if(isScript(item.kind))return;
  const node="element"+item.id,corner="corner"+item.id;
  if(isComponent(item.kind)){
   lines.push("",`local ${node} = Instance.new("${item.kind}")`,`${node}.Name = ${quoteLuau(item.name)}`);
   for(const [key,spec] of Object.entries(componentSchemas[item.kind]))if(!["StrokeSizingMode","BorderStrokePosition","BorderOffset","LineJoinMode"].includes(key)||JSON.stringify(item.props[key])!==JSON.stringify(spec.default))lines.push(`${node}.${key} = ${componentLuau(spec,item.props[key])}`);
   lines.push(`${node}.Parent = ${item.parent===null?"screenGui":"element"+item.parent}`);
   return;
  }
  lines.push("",`local ${node} = Instance.new("${item.kind}")`,
   `${node}.Name = ${quoteLuau(item.name)}`,
   `${node}.Position = UDim2.new(${item.xScale}, ${item.x}, ${item.yScale}, ${item.y})`,
   `${node}.Size = UDim2.new(${item.widthScale}, ${item.width}, ${item.heightScale}, ${item.height})`,
   `${node}.AnchorPoint = Vector2.new(${item.anchorX}, ${item.anchorY})`,`${node}.Rotation = ${item.rotation}`,
   `${node}.Visible = ${item.visible}`,`${node}.ClipsDescendants = ${item.clip}`,`${node}.BackgroundTransparency = ${item.transparency}`,
   `${node}.BackgroundColor3 = ${colorValue(item.color).luau}`,
   `${node}.Active = ${item.active}`,`${node}.Interactable = ${item.interactable}`,`${node}.Selectable = ${item.selectable}`,
   `${node}.SelectionOrder = ${item.selectionOrder}`,`${node}.LayoutOrder = ${item.layoutOrder}`,`${node}.BorderMode = Enum.BorderMode.${item.borderMode}`,`${node}.BorderSizePixel = ${item.borderSize}`,`${node}.BorderColor3 = ${colorValue(item.borderColor).luau}`,`${node}.ZIndex = ${item.zIndex}`);
  if(isText(item.kind))lines.push(`${node}.Text = ${quoteLuau(item.text)}`,
   `${node}.TextColor3 = ${colorValue(item.textColor).luau}`,`${node}.TextSize = ${item.textSize}`,`${node}.TextWrapped = ${item.wrapped}`,`${node}.TextScaled = ${item.textScaled}`,
   item.fontFamily?`${node}.FontFace = Font.new(${quoteLuau(item.fontFamily)}, Enum.FontWeight.${item.fontWeight}, Enum.FontStyle.${item.fontStyle})`:`${node}.Font = Enum.Font.${item.font}`,
   `${node}.TextTransparency = ${item.textTransparency}`,`${node}.TextXAlignment = Enum.TextXAlignment.${item.horizontal}`,`${node}.TextYAlignment = Enum.TextYAlignment.${item.vertical}`);
  if(isText(item.kind)){
   if(item.textStrokeColor&&item.textStrokeColor!=="#000000")lines.push(`${node}.TextStrokeColor3 = ${colorValue(item.textStrokeColor).luau}`);
   if(item.textStrokeTransparency<1)lines.push(`${node}.TextStrokeTransparency = ${item.textStrokeTransparency}`);
   if(item.maxVisibleGraphemes>=0)lines.push(`${node}.MaxVisibleGraphemes = ${item.maxVisibleGraphemes}`);
   if(item.lineHeight!==1)lines.push(`${node}.LineHeight = ${item.lineHeight}`);
   if(item.textDirection!=="Auto")lines.push(`${node}.TextDirection = Enum.TextDirection.${item.textDirection}`);
   if(item.textTruncate!=="None")lines.push(`${node}.TextTruncate = Enum.TextTruncate.${item.textTruncate}`);
   if(item.richText)lines.push(`${node}.RichText = true`);
  }
  if(["TextButton","ImageButton"].includes(item.kind)&&item.autoButtonColor===false)lines.push(`${node}.AutoButtonColor = false`);
  if(item.kind==="TextBox")lines.push(`${node}.PlaceholderText = ${quoteLuau(item.placeholder)}`,
   `${node}.PlaceholderColor3 = ${colorValue(item.placeholderColor).luau}`,`${node}.ClearTextOnFocus = ${item.clearText}`,
   `${node}.MultiLine = ${item.multiLine}`,`${node}.TextEditable = ${item.textEditable}`);
  if(isImage(item.kind))lines.push(`${node}.Image = "${item.image?"rbxassetid://"+item.image:""}"`,`${node}.ImageTransparency = ${item.imageTransparency}`,`${node}.ImageColor3 = ${colorValue(item.imageColor).luau}`,`${node}.ScaleType = Enum.ScaleType.${item.scaleType}`);
  if(["TextButton","ImageButton"].includes(item.kind)&&item.modal)lines.push(`${node}.Modal = true`);
  if(item.kind==="VideoFrame"){
   if(item.video)lines.push(`${node}.Video = "rbxassetid://${item.video}"`);
   if(item.looped)lines.push(`${node}.Looped = true`);
  }
  if(item.kind==="ImageButton"){
   if(item.hoverImage)lines.push(`${node}.HoverImage = "rbxassetid://${item.hoverImage}"`);
   if(item.pressedImage)lines.push(`${node}.PressedImage = "rbxassetid://${item.pressedImage}"`);
  }
  if(isImage(item.kind)&&imageTextureKeys.some(key=>item[key]!==defaultImageTexture[key])){
   lines.push(`${node}.ImageRectOffset = Vector2.new(${item.rectOffsetX}, ${item.rectOffsetY})`,
    `${node}.ImageRectSize = Vector2.new(${item.rectSizeX}, ${item.rectSizeY})`,
    `${node}.SliceCenter = Rect.new(${item.sliceLeft}, ${item.sliceTop}, ${item.sliceRight}, ${item.sliceBottom})`,
    `${node}.SliceScale = ${item.sliceScale}`,
    `${node}.TileSize = UDim2.new(${item.tileScaleX}, ${item.tileOffsetX}, ${item.tileScaleY}, ${item.tileOffsetY})`,
    `${node}.ResampleMode = Enum.ResamplerMode.${item.resampleMode}`);
  }
  if(item.kind==="CanvasGroup")lines.push(`${node}.GroupColor3 = ${colorValue(item.groupColor).luau}`,`${node}.GroupTransparency = ${item.groupTransparency}`);
  if(item.kind==="ScrollingFrame"){
   const {canvasScaleX,canvasScaleY,canvasWidth,canvasHeight}=item;
   lines.push(canvasScaleX||canvasScaleY||canvasWidth?
    `${node}.CanvasSize = UDim2.new(${canvasScaleX}, ${canvasWidth}, ${canvasScaleY}, ${canvasHeight})`:
    `${node}.CanvasSize = UDim2.fromOffset(0, ${canvasHeight})`,`${node}.ScrollingDirection = Enum.ScrollingDirection.${item.scrollDirection}`);
   for(const [property,key,type,values] of scrollEnums)if(item[key]!==undefined&&item[key]!==values[0])lines.push(`${node}.${property} = Enum.${type}.${item[key]}`);
   for(const [property,key] of scrollImages)if(item[key])lines.push(`${node}.${property} = "rbxassetid://${item[key]}"`);
   if(item.scrollingEnabled===false)lines.push(`${node}.ScrollingEnabled = false`);
   if(item.automaticCanvasSize!=="None")lines.push(`${node}.AutomaticCanvasSize = Enum.AutomaticSize.${item.automaticCanvasSize}`);
   if(item.canvasPositionX||item.canvasPositionY)lines.push(`${node}.CanvasPosition = Vector2.new(${item.canvasPositionX}, ${item.canvasPositionY})`);
   if(item.scrollBarThickness!==12)lines.push(`${node}.ScrollBarThickness = ${item.scrollBarThickness}`);
   if(item.scrollBarColor!=="#ffffff")lines.push(`${node}.ScrollBarImageColor3 = ${colorValue(item.scrollBarColor).luau}`);
   if(item.scrollBarTransparency)lines.push(`${node}.ScrollBarImageTransparency = ${item.scrollBarTransparency}`);
  }
  if(item.automaticSize!=="None")lines.push(`${node}.AutomaticSize = Enum.AutomaticSize.${item.automaticSize}`);
  if(item.stroke){
   const stroke="stroke"+item.id;
   lines.push(`local ${stroke} = Instance.new("UIStroke")`,`${stroke}.ApplyStrokeMode = Enum.ApplyStrokeMode.Border`,
    ...(!item.strokeEnabled?[`${stroke}.Enabled = false`]:[]),`${stroke}.Thickness = ${item.stroke}`,`${stroke}.Transparency = ${item.strokeTransparency}`,`${stroke}.Color = ${colorValue(item.strokeColor).luau}`,`${stroke}.Parent = ${node}`);
  }
  if(item.gradient&&(item.gradientTarget==="stroke"?item.stroke>0:hasObjectGradient(item.kind))){
   const gradient="gradient"+item.id,{colors,alpha}=gradientSequences(item);
   lines.push(`local ${gradient} = Instance.new("UIGradient")`,
    `${gradient}.Color = ColorSequence.new({${colors.map(([time,color])=>`ColorSequenceKeypoint.new(${time}, ${colorValue(color).luau})`).join(", ")}})`,
    `${gradient}.Transparency = NumberSequence.new({${alpha.map(([time,transparency])=>`NumberSequenceKeypoint.new(${time}, ${transparency})`).join(", ")}})`,
    `${gradient}.Rotation = ${item.gradientRotation}`);
   if(item.gradientOffsetX||item.gradientOffsetY)lines.push(`${gradient}.Offset = Vector2.new(${item.gradientOffsetX}, ${item.gradientOffsetY})`);
   lines.push(`${gradient}.Parent = ${item.gradientTarget==="stroke"?"stroke"+item.id:node}`);
  }
  if(item.sizeConstraint){
   const modifier="sizeConstraint"+item.id;
   lines.push(`local ${modifier} = Instance.new("UISizeConstraint")`,
    `${modifier}.MinSize = Vector2.new(${item.minWidth}, ${item.minHeight})`,
    `${modifier}.MaxSize = Vector2.new(${item.maxWidth}, ${item.maxHeight})`,`${modifier}.Parent = ${node}`);
  }
  if(item.aspectConstraint){
   const modifier="aspectConstraint"+item.id;
   lines.push(`local ${modifier} = Instance.new("UIAspectRatioConstraint")`,
    `${modifier}.AspectRatio = ${item.ratio}`,`${modifier}.AspectType = Enum.AspectType.FitWithinMaxSize`,`${modifier}.Parent = ${node}`);
  }
  if(isText(item.kind)&&item.textConstraint){
   const modifier="textConstraint"+item.id;
   lines.push(`local ${modifier} = Instance.new("UITextSizeConstraint")`,
    `${modifier}.MinTextSize = ${item.minText}`,`${modifier}.MaxTextSize = ${item.maxText}`,`${modifier}.Parent = ${node}`);
  }
  if(item.uiScale!==1)lines.push(`local scale${item.id} = Instance.new("UIScale")`,`scale${item.id}.Scale = ${item.uiScale}`,`scale${item.id}.Parent = ${node}`);
  const padding=["Left","Right","Top","Bottom"];
  if(padding.some(side=>item["padding"+side]||item["padding"+side+"Scale"])){
   const name="padding"+item.id;
   lines.push(`local ${name} = Instance.new("UIPadding")`);
   for(const side of padding)lines.push(`${name}.Padding${side} = UDim.new(${item["padding"+side+"Scale"]}, ${item["padding"+side]})`);
   lines.push(`${name}.Parent = ${node}`);
  }
  if(item.flexEnabled){
   const flex="flex"+item.id;
   lines.push(`local ${flex} = Instance.new("UIFlexItem")`,`${flex}.FlexMode = Enum.UIFlexMode.${item.flexMode}`,
    `${flex}.GrowRatio = ${item.flexGrow}`,`${flex}.ShrinkRatio = ${item.flexShrink}`,
    `${flex}.ItemLineAlignment = Enum.ItemLineAlignment.${item.flexAlignment}`,`${flex}.Parent = ${node}`);
  }
  const component=nodeLayout(item);
  if(component){
   const layout="layout"+item.id;
   lines.push(`local ${layout} = Instance.new("${component.kind}")`);
   for(const [key,spec] of Object.entries(layoutSchemas[component.kind]))lines.push(`${layout}.${key} = ${layoutLuau(spec,component[key])}`);
   lines.push(`${layout}.Parent = ${node}`);
  }
  if(item.radius&&item.kind!=="ScrollingFrame")lines.push(`local ${corner} = Instance.new("UICorner")`,
   `${corner}.CornerRadius = UDim.new(0, ${item.radius})`,`${corner}.Parent = ${node}`);
  lines.push(`${node}.Parent = ${item.parent===null?"screenGui":"element"+item.parent}`);
 });
 const guiIds=new Set(nodes.filter(node=>!isComponent(node.kind)).map(node=>node.id));
 for(const node of nodes)for(const key of navigationLinks){
  if(guiIds.has(node.id)&&guiIds.has(node[key])&&node.id!==node[key])lines.push(`element${node.id}.${key} = element${node[key]}`);
 }
 return [...lines,"","screenGui.Parent = playerGui"].join("\n");
}
