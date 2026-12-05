import {fontFamilies} from "./studio-editor-fonts.mjs?v=1";
import {colorValue} from "./studio-core.mjs?v=2";
import {quoteLuau,screenGuiLines} from "./studio-ui-core.mjs?v=3";

export const kinds=["Frame","CanvasGroup","TextLabel","TextButton","TextBox","ImageLabel","ImageButton","ScrollingFrame"];
export const canContain=kind=>["Frame","ScrollingFrame","CanvasGroup"].includes(kind);
export const isText=kind=>["TextLabel","TextButton","TextBox"].includes(kind);
export const isImage=kind=>["ImageLabel","ImageButton"].includes(kind);
export const fonts=["SourceSans","SourceSansBold","Gotham","GothamBold","Arial","Code"];
export const fontWeights=["Thin","ExtraLight","Light","Regular","Medium","SemiBold","Bold","ExtraBold","Heavy"];
export const limit=40;
export const bounds={x:[-4096,4096],y:[-4096,4096],width:[0,4096],height:[0,4096],radius:[0,1000],textSize:[1,100], xScale:[-2,2,.000001],yScale:[-2,2,.000001],widthScale:[0,2,.000001],heightScale:[0,2,.000001],
 anchorX:[0,1,.01],anchorY:[0,1,.01],rotation:[-180,180],transparency:[0,1,.01],textTransparency:[0,1,.01],imageTransparency:[0,1,.01],zIndex:[1,100],stroke:[0,20],strokeTransparency:[0,1,.01],borderSize:[0,20],gradientRotation:[-180,180],gradientTime:[.01,.99,.01],gradientStartTransparency:[0,1,.01],gradientMidTransparency:[0,1,.01],gradientEndTransparency:[0,1,.01],canvasHeight:[1,8192]};
export function clamp(key,value){
 const [min,max,step=1]=bounds[key];
 return Math.min(max,Math.max(min,Number((Math.round(value/step)*step).toFixed(6))));
}

export function makeNode(id,kind,parent){
 return {id,kind,parent,name:kind+" "+id,x:24,y:24,width:canContain(kind)?320:180,height:canContain(kind)?220:48,
  radius:kind==="ScrollingFrame"?0:12,color:canContain(kind)?"#233557":"#4569d8",textColor:"#ffffff",text:canContain(kind)?"":kind,textSize:18,xScale:0,yScale:0,widthScale:0,heightScale:0,anchorX:0,anchorY:0,rotation:0,zIndex:Math.min(id,100),
  transparency:0,textTransparency:0,imageTransparency:0,visible:true,clip:false,wrapped:true,
  horizontal:"Center",vertical:"Center",font:"SourceSans",fontFamily:"",fontWeight:"Regular",fontStyle:"Normal",
  placeholder:"",active:["TextButton","ImageButton","ScrollingFrame"].includes(kind),textScaled:false,stroke:0,strokeColor:"#ffffff",strokeTransparency:0,borderSize:0,borderColor:"#1b2a35",
  gradient:false,gradientStart:"#ffffff",gradientMid:"#aaaaaa",gradientEnd:"#666666",gradientRotation:0,gradientMiddle:false,gradientTime:.5,gradientStartTransparency:0,gradientMidTransparency:0,gradientEndTransparency:0,image:"",canvasHeight:500};
}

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
  if(![node.color,node.textColor,node.strokeColor,node.borderColor,node.gradientStart,node.gradientMid,node.gradientEnd].every(value=>typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value))||typeof node.text!=="string"||node.text.length>120)return null;
  if(typeof node.name!=="string"||!node.name.trim()||node.name.length>80||typeof node.placeholder!=="string"||node.placeholder.length>120||typeof node.image!=="string"||!/^\d{0,18}$/.test(node.image))return null;
  if((node.fontFamily!==""&&!Object.hasOwn(fontFamilies,node.fontFamily))||!fontWeights.includes(node.fontWeight)||!["Normal","Italic"].includes(node.fontStyle))return null;
  if(!fonts.includes(node.font)||!["Left","Center","Right"].includes(node.horizontal)||!["Top","Center","Bottom"].includes(node.vertical)||![node.visible,node.clip,node.wrapped,node.active,node.textScaled,node.gradient,node.gradientMiddle].every(v=>typeof v==="boolean"))return null;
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

export function gradientStops(node){
 const stops=[[0,node.gradientStart,node.gradientStartTransparency]];
 if(node.gradientMiddle)stops.push([node.gradientTime,node.gradientMid,node.gradientMidTransparency]);
 stops.push([1,node.gradientEnd,node.gradientEndTransparency]);
 return stops;
}

export function exportLayout(nodes){
 const lines=screenGuiLines("RoProfileUIEditor");
 nodes.forEach(item=>{
  const node="element"+item.id,corner="corner"+item.id;
  lines.push("",`local ${node} = Instance.new("${item.kind}")`,
   `${node}.Name = ${quoteLuau(item.name)}`,
   `${node}.Position = UDim2.new(${item.xScale}, ${item.x}, ${item.yScale}, ${item.y})`,
   `${node}.Size = UDim2.new(${item.widthScale}, ${item.width}, ${item.heightScale}, ${item.height})`,
   `${node}.AnchorPoint = Vector2.new(${item.anchorX}, ${item.anchorY})`,`${node}.Rotation = ${item.rotation}`,
   `${node}.Visible = ${item.visible}`,`${node}.ClipsDescendants = ${item.clip}`,`${node}.BackgroundTransparency = ${item.transparency}`,
   `${node}.BackgroundColor3 = ${colorValue(item.color).luau}`,
   `${node}.Active = ${item.active}`,`${node}.BorderSizePixel = ${item.borderSize}`,`${node}.BorderColor3 = ${colorValue(item.borderColor).luau}`,`${node}.ZIndex = ${item.zIndex}`);
  if(isText(item.kind))lines.push(`${node}.Text = ${quoteLuau(item.text)}`,
   `${node}.TextColor3 = ${colorValue(item.textColor).luau}`,`${node}.TextSize = ${item.textSize}`,`${node}.TextWrapped = ${item.wrapped}`,`${node}.TextScaled = ${item.textScaled}`,
   item.fontFamily?`${node}.FontFace = Font.new(${quoteLuau(item.fontFamily)}, Enum.FontWeight.${item.fontWeight}, Enum.FontStyle.${item.fontStyle})`:`${node}.Font = Enum.Font.${item.font}`,
   `${node}.TextTransparency = ${item.textTransparency}`,`${node}.TextXAlignment = Enum.TextXAlignment.${item.horizontal}`,`${node}.TextYAlignment = Enum.TextYAlignment.${item.vertical}`);
  if(item.kind==="TextBox")lines.push(`${node}.PlaceholderText = ${quoteLuau(item.placeholder)}`);
  if(isImage(item.kind))lines.push(`${node}.Image = "${item.image?"rbxassetid://"+item.image:""}"`,`${node}.ImageTransparency = ${item.imageTransparency}`);
  if(item.kind==="ScrollingFrame")lines.push(`${node}.CanvasSize = UDim2.fromOffset(0, ${item.canvasHeight})`,`${node}.ScrollingDirection = Enum.ScrollingDirection.Y`);
  if(item.stroke){
   const stroke="stroke"+item.id;
   lines.push(`local ${stroke} = Instance.new("UIStroke")`,`${stroke}.ApplyStrokeMode = Enum.ApplyStrokeMode.Border`,
    `${stroke}.Thickness = ${item.stroke}`,`${stroke}.Transparency = ${item.strokeTransparency}`,`${stroke}.Color = ${colorValue(item.strokeColor).luau}`,`${stroke}.Parent = ${node}`);
  }
  if(item.gradient){
   const gradient="gradient"+item.id;
   const stops=gradientStops(item);
   const colors=stops.map(([time,color])=>`ColorSequenceKeypoint.new(${time}, ${colorValue(color).luau})`);
   const alpha=stops.map(([time,,transparency])=>`NumberSequenceKeypoint.new(${time}, ${transparency})`);
   lines.push(`local ${gradient} = Instance.new("UIGradient")`,
    `${gradient}.Color = ColorSequence.new({${colors.join(", ")}})`,
    `${gradient}.Transparency = NumberSequence.new({${alpha.join(", ")}})`,
    `${gradient}.Rotation = ${item.gradientRotation}`,`${gradient}.Parent = ${node}`);
  }
  if(item.radius&&item.kind!=="ScrollingFrame")lines.push(`local ${corner} = Instance.new("UICorner")`,
   `${corner}.CornerRadius = UDim.new(0, ${item.radius})`,`${corner}.Parent = ${node}`);
  lines.push(`${node}.Parent = ${item.parent===null?"screenGui":"element"+item.parent}`);
 });
 return [...lines,"","screenGui.Parent = playerGui"].join("\n");
}
