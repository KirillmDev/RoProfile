import {layoutSchemas,normalizeLayout,nodeLayout,layoutLuau} from "./studio-editor-layouts.mjs?v=5";
import {fontFamilies} from "./studio-editor-fonts.mjs?v=1";
import {colorValue} from "./studio-core.mjs?v=2";
import {quoteLuau,screenGuiLines} from "./studio-ui-core.mjs?v=3";

export const kinds=["Frame","CanvasGroup","TextLabel","TextButton","TextBox","ImageLabel","ImageButton","ScrollingFrame","ViewportFrame","VideoFrame"];
export const canContain=kind=>["Frame","ScrollingFrame","CanvasGroup"].includes(kind);
export const isText=kind=>["TextLabel","TextButton","TextBox"].includes(kind);
export const isImage=kind=>["ImageLabel","ImageButton"].includes(kind);
export const fonts=["SourceSans","SourceSansBold","Gotham","GothamBold","Arial","Code"];
export const fontWeights=["Thin","ExtraLight","Light","Regular","Medium","SemiBold","Bold","ExtraBold","Heavy"];
export const limit=40;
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
 anchorX:[0,1,.01],anchorY:[0,1,.01],rotation:[-180,180],transparency:[0,1,.01],textTransparency:[0,1,.01],imageTransparency:[0,1,.01],zIndex:[1,100],stroke:[0,20],strokeTransparency:[0,1,.01],borderSize:[0,20],gradientRotation:[-180,180],gradientOffsetX:[-2,2,.01],gradientOffsetY:[-2,2,.01],gradientTime:[.01,.99,.01],gradientStartTransparency:[0,1,.01],gradientMidTransparency:[0,1,.01],gradientEndTransparency:[0,1,.01],canvasHeight:[1,8192],ratio:[.001,4096,.001],minWidth:[0,8192],minHeight:[0,8192],maxWidth:[1,8192],maxHeight:[1,8192],minText:[1,100],maxText:[1,100]};
export function clamp(key,value){
 const [min,max,step=1]=bounds[key];
 return Math.min(max,Math.max(min,Number((Math.round(value/step)*step).toFixed(6))));
}

export function makeNode(id,kind,parent){
 return {id,kind,parent,name:kind+" "+id,x:24,y:24,width:canContain(kind)?320:180,height:canContain(kind)?220:48,
  radius:kind==="ScrollingFrame"?0:12,color:canContain(kind)?"#233557":"#4569d8",textColor:"#ffffff",text:canContain(kind)?"":kind,textSize:18,xScale:0,yScale:0,widthScale:0,heightScale:0,anchorX:0,anchorY:0,rotation:0,zIndex:Math.min(id,100),
  transparency:0,textTransparency:0,imageTransparency:0,visible:true,clip:false,wrapped:true,
  horizontal:"Center",vertical:"Center",font:"SourceSans",fontFamily:"",fontWeight:"Regular",fontStyle:"Normal",
  automaticSize:"None",strokeEnabled:true,flexEnabled:false,flexMode:"None",flexGrow:1,flexShrink:1,flexAlignment:"Automatic",paddingLeftScale:0,paddingRightScale:0,paddingTopScale:0,paddingBottomScale:0,uiScale:1,paddingLeft:0,paddingRight:0,paddingTop:0,paddingBottom:0,layout:null,listLayout:"None",listGap:0,placeholder:"",placeholderColor:"#b2b2b2",clearText:true,multiLine:false,textEditable:true,groupColor:"#ffffff",groupTransparency:0,
  imageColor:"#ffffff",resampleMode:"Default",rectOffsetX:0,rectOffsetY:0,rectSizeX:0,rectSizeY:0,sliceLeft:0,sliceTop:0,sliceRight:0,sliceBottom:0,tileOffsetX:0,tileOffsetY:0,tileScaleX:1,tileScaleY:1,sliceScale:1,scaleType:"Stretch",interactable:true,selectable:["TextButton","ImageButton","TextBox","ScrollingFrame"].includes(kind),
  layoutOrder:0,selectionOrder:0,borderMode:"Outline",active:["TextButton","ImageButton","ScrollingFrame"].includes(kind),textScaled:false,stroke:0,strokeColor:"#ffffff",strokeTransparency:0,borderSize:0,borderColor:"#1b2a35",
  gradient:false,gradientStart:"#ffffff",gradientMid:"#aaaaaa",gradientEnd:"#666666",gradientRotation:0,gradientMiddle:false,gradientTime:.5,gradientStartTransparency:0,gradientMidTransparency:0,gradientEndTransparency:0,gradientColors:null,gradientTransparency:null,gradientOffsetX:0,gradientOffsetY:0,gradientTarget:"object",image:"",canvasHeight:500,aspectConstraint:false,ratio:1,sizeConstraint:false,minWidth:0,minHeight:0,maxWidth:8192,maxHeight:8192,textConstraint:false,minText:8,maxText:36};
}

const defaultImageTexture=makeNode(1,"ImageLabel",null);
const imageTextureKeys=["rectOffsetX","rectOffsetY","rectSizeX","rectSizeY","sliceLeft","sliceTop","sliceRight","sliceBottom",
 "sliceScale","tileScaleX","tileOffsetX","tileScaleY","tileOffsetY","resampleMode"];

export function restoreNodes(raw){
 if(!Array.isArray(raw)||raw.length>limit)return null;
 const known=new Map(),result=[];
 for(const entry of raw){
  if(!entry||typeof entry!=="object")return null;
  const node=makeNode(entry.id,entry.kind,entry.parent);
  for(const key of Object.keys(node))if(Object.hasOwn(entry,key))node[key]=entry[key];
  if(!node||!Number.isSafeInteger(node.id)||node.id<1||node.id>1e6||known.has(node.id)||!kinds.includes(node.kind))return null;
  if(node.parent!==null&&!canContain(known.get(node.parent)?.kind))return null;
  if(Object.keys(bounds).some(key=>!Number.isFinite(node[key])||clamp(key,node[key])!==node[key]))return null;
  if(![node.color,node.textColor,node.strokeColor,node.borderColor,node.placeholderColor,node.groupColor,node.imageColor,node.gradientStart,node.gradientMid,node.gradientEnd].every(value=>typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value))||typeof node.text!=="string"||node.text.length>120)return null;
  if(typeof node.name!=="string"||!node.name.trim()||node.name.length>80||typeof node.placeholder!=="string"||node.placeholder.length>120||typeof node.image!=="string"||!/^\d{0,18}$/.test(node.image))return null;
  if((node.fontFamily!==""&&!Object.hasOwn(fontFamilies,node.fontFamily))||!fontWeights.includes(node.fontWeight)||!["Normal","Italic"].includes(node.fontStyle))return null;
  if(!fonts.includes(node.font)||!["Left","Center","Right"].includes(node.horizontal)||!["Top","Center","Bottom"].includes(node.vertical)||![node.visible,node.clip,node.wrapped,node.active,node.textScaled,node.gradient,node.gradientMiddle,node.aspectConstraint,node.sizeConstraint,node.textConstraint,node.interactable,node.selectable,node.clearText,node.multiLine,node.textEditable].every(v=>typeof v==="boolean"))return null;
  if(!["object","stroke"].includes(node.gradientTarget)||
   !validSequence(node.gradientColors,value=>typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value))||
   !validSequence(node.gradientTransparency,value=>Number.isFinite(value)&&value>=0&&value<=1))return null;
  if(node.minWidth>node.maxWidth||node.minHeight>node.maxHeight||node.minText>node.maxText||node.textConstraint&&!isText(node.kind))return null;
  if(!["Default","Pixelated"].includes(node.resampleMode)||node.sliceLeft>node.sliceRight||node.sliceTop>node.sliceBottom)return null;
 if(!["Stretch","Slice","Tile","Fit","Crop"].includes(node.scaleType)||!["Outline","Middle","Inset"].includes(node.borderMode))return null;
  if(!["None","Vertical","Horizontal"].includes(node.listLayout)||node.listLayout!=="None"&&!canContain(node.kind))return null;
  if(node.layout!==null){node.layout=canContain(node.kind)?normalizeLayout(node.layout):null;if(!node.layout)return null;}
  if(typeof node.flexEnabled!=="boolean"||!flexModes.includes(node.flexMode)||!lineAlignments.includes(node.flexAlignment))return null;
  if(!automaticSizes.includes(node.automaticSize)||typeof node.strokeEnabled!=="boolean")return null;
  known.set(node.id,node);result.push(node);
 }
 return result;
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
 if(parent!==null&&!canContain(others.find(n=>n.id===parent)?.kind))return nodes;
 const kept=new Set(others.map(n=>n.id));
 return [...others,{...node,parent},...nodes.filter(n=>n.id!==id&&!kept.has(n.id))];
}

export function duplicateBranch(nodes,id){
 const remaining=new Set(removeNode(nodes,id).map(node=>node.id));
 const branch=nodes.filter(node=>!remaining.has(node.id));
 if(!branch.length||nodes.length+branch.length>limit)return null;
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
  ...(node.id===id?{name:label,x:clamp("x",node.x+16),y:clamp("y",node.y+16)}:{})}));
 return {nodes:[...nodes,...copies],id:ids.get(id)};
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
  const node="element"+item.id,corner="corner"+item.id;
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
  if(item.kind==="TextBox")lines.push(`${node}.PlaceholderText = ${quoteLuau(item.placeholder)}`,
   `${node}.PlaceholderColor3 = ${colorValue(item.placeholderColor).luau}`,`${node}.ClearTextOnFocus = ${item.clearText}`,
   `${node}.MultiLine = ${item.multiLine}`,`${node}.TextEditable = ${item.textEditable}`);
  if(isImage(item.kind))lines.push(`${node}.Image = "${item.image?"rbxassetid://"+item.image:""}"`,`${node}.ImageTransparency = ${item.imageTransparency}`,`${node}.ImageColor3 = ${colorValue(item.imageColor).luau}`,`${node}.ScaleType = Enum.ScaleType.${item.scaleType}`);
  if(isImage(item.kind)&&imageTextureKeys.some(key=>item[key]!==defaultImageTexture[key])){
   lines.push(`${node}.ImageRectOffset = Vector2.new(${item.rectOffsetX}, ${item.rectOffsetY})`,
    `${node}.ImageRectSize = Vector2.new(${item.rectSizeX}, ${item.rectSizeY})`,
    `${node}.SliceCenter = Rect.new(${item.sliceLeft}, ${item.sliceTop}, ${item.sliceRight}, ${item.sliceBottom})`,
    `${node}.SliceScale = ${item.sliceScale}`,
    `${node}.TileSize = UDim2.new(${item.tileScaleX}, ${item.tileOffsetX}, ${item.tileScaleY}, ${item.tileOffsetY})`,
    `${node}.ResampleMode = Enum.ResamplerMode.${item.resampleMode}`);
  }
  if(item.kind==="CanvasGroup")lines.push(`${node}.GroupColor3 = ${colorValue(item.groupColor).luau}`,`${node}.GroupTransparency = ${item.groupTransparency}`);
  if(item.kind==="ScrollingFrame")lines.push(`${node}.CanvasSize = UDim2.fromOffset(0, ${item.canvasHeight})`,`${node}.ScrollingDirection = Enum.ScrollingDirection.Y`);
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
 return [...lines,"","screenGui.Parent = playerGui"].join("\n");
}
