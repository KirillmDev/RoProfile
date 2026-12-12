import {validateLogic} from "./studio-editor-logic.mjs?v=1";
import {interactiveAnimationLuau,normalizeAnimations} from "./studio-editor-animation.mjs?v=2";
import {logicLuau} from "./studio-editor-logic-luau.mjs?v=1";
import {layoutSchemas,nodeLayout,normalizeLayout} from "./studio-editor-layouts.mjs?v=5";
import {scrollEnums,scrollImages,navigationLinks,remapNavigation,automaticSizes,flexModes,lineAlignments,screenGuiDefaults,screenGuiEnums,restoreScreenGui,kinds,makeNode,restoreNodes,fileLimit,capacityError,isText,isImage,gradientSequences,hasObjectGradient,bounds,clamp,isComponent,componentSchemas,makeComponent,canParent,guiCount} from "./studio-editor-core.mjs?v=24";

const escapeXml=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[char]);
const tag=(name,value)=>`<${name}>${value}</${name}>`;
const property=(type,name,value)=>`<${type} name="${name}">${value}</${type}>`;
const vector=(names,values)=>names.map((name,index)=>tag(name,values[index])).join("");
const components=hex=>[1,3,5].map(index=>parseInt(hex.slice(index,index+2),16)/255);
const rgb=hex=>vector(["R","G","B"],components(hex));
const item=(kind,properties,children="",ref="")=>`<Item class="${kind}"${ref?' referent="'+ref+'"':""}><Properties>${properties}</Properties>${children}</Item>`;
const common=[
 ["bool","Visible","visible"],["bool","Active","active"],["bool","Interactable","interactable"],
 ["bool","Selectable","selectable"],["bool","ClipsDescendants","clip"],["int","LayoutOrder","layoutOrder"],
 ["int","SelectionOrder","selectionOrder"],["int","ZIndex","zIndex"],["float","Rotation","rotation"],
 ["float","BackgroundTransparency","transparency"],["Color3","BackgroundColor3","color"],
 ["int","BorderSizePixel","borderSize"],["Color3","BorderColor3","borderColor"]
];
const textFields=[["string","Text","text"],["float","TextSize","textSize"],["bool","TextScaled","textScaled"],["bool","TextWrapped","wrapped"],["float","TextTransparency","textTransparency"],["Color3","TextColor3","textColor"],["Color3","TextStrokeColor3","textStrokeColor"],["float","TextStrokeTransparency","textStrokeTransparency"],["int","MaxVisibleGraphemes","maxVisibleGraphemes"],["bool","RichText","richText"],["float","LineHeight","lineHeight"]];
const imageFields=[["Content","Image","image"],["float","ImageTransparency","imageTransparency"],["Color3","ImageColor3","imageColor"],["float","SliceScale","sliceScale"]];
const textBox=[["string","PlaceholderText","placeholder"],["Color3","PlaceholderColor3","placeholderColor"],["bool","ClearTextOnFocus","clearText"],["bool","MultiLine","multiLine"],["bool","TextEditable","textEditable"]];
const scrollFields=[["bool","ScrollingEnabled","scrollingEnabled"],["int","ScrollBarThickness","scrollBarThickness"],["Color3","ScrollBarImageColor3","scrollBarColor"],["float","ScrollBarImageTransparency","scrollBarTransparency"],...scrollImages.map(([name,key])=>["Content",name,key])];
const group=[["Color3","GroupColor3","groupColor"],["float","GroupTransparency","groupTransparency"]];
const tokens=[
 ["AutomaticSize","automaticSize",automaticSizes],
 ["AutomaticCanvasSize","automaticCanvasSize",automaticSizes],
 ["ScrollingDirection","scrollDirection",["X","Y","XY"]],
 ...scrollEnums.map(([name,key,,values])=>[name,key,values]),
 ["TextDirection","textDirection",["Auto","LeftToRight","RightToLeft"]],
 ["TextTruncate","textTruncate",["None","AtEnd","SplitWord"]],
 ["TextXAlignment","horizontal",["Left","Right","Center"]],
 ["TextYAlignment","vertical",["Top","Center","Bottom"]],
 ["ResampleMode","resampleMode",["Default","Pixelated"]],
 ["ScaleType","scaleType",["Stretch","Slice","Tile","Fit","Crop"]],
 ["BorderMode","borderMode",["Outline","Middle","Inset"]]
];
function fields(kind){
 return [...common,...(isText(kind)?textFields:[]),...(isImage(kind)?imageFields:[]),
  ...(["TextButton","ImageButton"].includes(kind)?[["bool","AutoButtonColor","autoButtonColor"],["bool","Modal","modal"]]:[]),...(kind==="ImageButton"?[["Content","HoverImage","hoverImage"],["Content","PressedImage","pressedImage"]]:[]),...(kind==="TextBox"?textBox:[]),...(kind==="CanvasGroup"?group:[]),...(kind==="ScrollingFrame"?scrollFields:[]),...(kind==="VideoFrame"?[["Content","Video","video"],["bool","Looped","looped"]]:[])];
}
function enumFields(kind){
 return tokens.filter(([name])=>name==="BorderMode"||name==="AutomaticSize"||(["AutomaticCanvasSize","ScrollingDirection",...scrollEnums.map(([name])=>name)].includes(name)?kind==="ScrollingFrame":["ScaleType","ResampleMode"].includes(name)?isImage(kind):isText(kind)));
}
const encode=(type,value)=>type==="Color3"?rgb(value):type==="Content"?tag(value?"url":"null",value?"rbxassetid://"+value:""):escapeXml(value);
const pair=(name,x,y)=>property("Vector2",name,vector(["X","Y"],[x,y]));
const dim=(name,xs,xo,ys,yo)=>property("UDim2",name,vector(["XS","XO","YS","YO"],[xs,xo,ys,yo]));
const logicMarker="-- RoProfile visual metadata: ";
export function exportRbxmx(nodes,screen,animations=[],procedures=[]){
 const guiIds=new Set(nodes.filter(node=>!isComponent(node.kind)).map(node=>node.id));
 function render(parent){
  return nodes.filter(node=>node.parent===parent).map(node=>{
   if(isComponent(node.kind)){
    const properties=property("string","Name",escapeXml(node.name))+Object.entries(componentSchemas[node.kind]).map(([name,spec])=>{
     const value=node.props[name];
     const xml=spec.values?spec.values.indexOf(value):spec.type==="UDim"?vector(["S","O"],value):
      spec.type==="UDim2"?vector(["XS","XO","YS","YO"],value):spec.type==="Vector2"?vector(["X","Y"],value):
      spec.type==="Color3"?rgb(value):spec.type==="ColorSequence"?value.map(([t,c])=>[t,...components(c),0].join(" ")).join(" ")+" ":
      spec.type==="NumberSequence"?value.map(([t,v])=>[t,v,0].join(" ")).join(" ")+" ":spec.type==="ProtectedString"?escapeXml(value):value;
     return property(spec.type,name,xml);
    }).join("");
    return item(node.kind,properties,render(node.id),"GUI"+node.id);
   }
   let properties=property("string","Name",escapeXml(node.name))+dim("Position",node.xScale,node.x,node.yScale,node.y)+
    dim("Size",node.widthScale,node.width,node.heightScale,node.height)+pair("AnchorPoint",node.anchorX,node.anchorY);
   for(const key of navigationLinks)if(guiIds.has(node[key])&&node[key]!==node.id)properties+=property("Ref",key,"GUI"+node[key]);
   properties+=fields(node.kind).filter(([,name,key])=>!scrollImages.some(([property])=>property===name)||node[key]).map(([type,name,key])=>property(type,name,encode(type,node[key]))).join("");
   properties+=enumFields(node.kind).map(([name,key,values])=>property("token",name,values.indexOf(node[key]))).join("");
   if(isText(node.kind)&&node.fontFamily)properties+=property("Font","FontFace",
    tag("Family",tag("url",escapeXml(node.fontFamily)))+tag("Weight",100*(["Thin","ExtraLight","Light","Regular","Medium","SemiBold","Bold","ExtraBold","Heavy"].indexOf(node.fontWeight)+1))+tag("Style",node.fontStyle));
   else if(isText(node.kind))properties+=property("token","Font",({Legacy:0,Arial:1,SourceSans:3,SourceSansBold:4,Code:10,Gotham:17,GothamBold:19})[node.font]);
   if(isImage(node.kind))properties+=pair("ImageRectOffset",node.rectOffsetX,node.rectOffsetY)+
    pair("ImageRectSize",node.rectSizeX,node.rectSizeY)+dim("TileSize",node.tileScaleX,node.tileOffsetX,node.tileScaleY,node.tileOffsetY)+
    property("Rect2D","SliceCenter",tag("min",vector(["X","Y"],[node.sliceLeft,node.sliceTop]))+
     tag("max",vector(["X","Y"],[node.sliceRight,node.sliceBottom])));
   if(node.kind==="ScrollingFrame")properties+=dim("CanvasSize",node.canvasScaleX,node.canvasWidth,node.canvasScaleY,node.canvasHeight)+pair("CanvasPosition",node.canvasPositionX,node.canvasPositionY);
   const gradients=gradientSequences(node);
   const gradient=item("UIGradient",property("ColorSequence","Color",gradients.colors.map(([time,color])=>[time,...components(color),0].join(" ")).join(" ")+" ")+
    property("NumberSequence","Transparency",gradients.alpha.map(([time,alpha])=>[time,alpha,0].join(" ")).join(" ")+" ")+
    property("float","Rotation",node.gradientRotation)+pair("Offset",node.gradientOffsetX,node.gradientOffsetY));
   let modifiers="";
   if(node.uiScale!==1)modifiers+=item("UIScale",property("float","Scale",node.uiScale));
   const padding=["Left","Right","Top","Bottom"];
   if(padding.some(side=>node["padding"+side]||node["padding"+side+"Scale"]))modifiers+=item("UIPadding",padding.map(side=>property("UDim","Padding"+side,vector(["S","O"],[node["padding"+side+"Scale"],node["padding"+side]]))).join(""));
   if(node.flexEnabled)modifiers+=item("UIFlexItem",property("token","FlexMode",flexModes.indexOf(node.flexMode))+
    property("float","GrowRatio",node.flexGrow)+property("float","ShrinkRatio",node.flexShrink)+
    property("token","ItemLineAlignment",lineAlignments.indexOf(node.flexAlignment)));
   const layout=nodeLayout(node);
   if(layout)modifiers+=item(layout.kind,Object.entries(layoutSchemas[layout.kind]).map(([key,spec])=>{
    const value=layout[key];
    return property(spec.type,key,spec.values?spec.values.indexOf(value):
     spec.type==="UDim"?vector(["S","O"],value):spec.type==="UDim2"?vector(["XS","XO","YS","YO"],value):value);
   }).join(""));
   if(node.radius&&node.kind!=="ScrollingFrame")modifiers+=item("UICorner",property("UDim","CornerRadius",vector(["S","O"],[0,node.radius])));
   if(node.stroke)modifiers+=item("UIStroke",property("bool","Enabled",node.strokeEnabled)+property("float","Thickness",node.stroke)+property("float","Transparency",node.strokeTransparency)+
    property("Color3","Color",rgb(node.strokeColor))+property("token","ApplyStrokeMode",1),node.gradient&&node.gradientTarget==="stroke"?gradient:"");
   if(node.gradient&&node.gradientTarget==="object"&&hasObjectGradient(node.kind))modifiers+=gradient;
   if(node.aspectConstraint)modifiers+=item("UIAspectRatioConstraint",property("float","AspectRatio",node.ratio)+property("token","AspectType",0));
   if(node.sizeConstraint)modifiers+=item("UISizeConstraint",pair("MinSize",node.minWidth,node.minHeight)+pair("MaxSize",node.maxWidth,node.maxHeight));
   if(node.textConstraint)modifiers+=item("UITextSizeConstraint",property("int","MinTextSize",node.minText)+property("int","MaxTextSize",node.maxText));
   return item(node.kind,properties,modifiers+render(node.id),"GUI"+node.id);
  }).join("");
 }
 let id=0;
 const rootFields=screen?Object.entries(screen).map(([key,value])=>property(screenGuiEnums[key]?"token":typeof value==="boolean"?"bool":"int",key,screenGuiEnums[key]?.indexOf(value)??value)).join(""):property("bool","ResetOnSpawn","false");
 let generated="";
 const reference=id=>"objects["+id+"]";
 const logic=logicLuau(procedures,nodes,reference);
 if(logic||animations.length){
  const targets=nodes.filter(node=>!isComponent(node.kind)||animations.some(clip=>clip.tracks.some(track=>track.target===node.id)));
  // A table plus a scoped rewrite keeps generated Luau below its local-variable limit.
  const names="local objects = {}\n"+targets.map(node=>reference(node.id)+' = script:WaitForChild("Binding'+node.id+'").Value').join("\n");
  const bindings=targets.map(node=>item("ObjectValue",property("string","Name","Binding"+node.id)+property("Ref","Value","GUI"+node.id))).join("");
  const bytes=new TextEncoder().encode(JSON.stringify({animations,procedures}));
  const metadata=btoa(Array.from(bytes,byte=>String.fromCharCode(byte)).join(""));
  const source=logicMarker+metadata+"\n"+names+"\n"+interactiveAnimationLuau(animations,reference)+"\n"+logic;
  generated=item("LocalScript",property("string","Name","RoProfile Visual Logic")+property("ProtectedString","Source",escapeXml(source)),bindings);
 }
 return ('<roblox version="4">'+item("ScreenGui",property("string","Name","RoProfileUIEditor")+rootFields,render(null)+generated)+"</roblox>")
  .replace(/<Item class="(\w+)">/g,(_,kind)=>`<Item class="${kind}" referent="RBX${++id}">`);
}

const direct=(element,name)=>Array.from(element?.children??[]).find(child=>child.tagName===name);
const read=(element,name)=>element&&Array.from(element.children).find(child=>child.getAttribute("name")===name);
const number=element=>element?.textContent.trim()?Number(element.textContent):NaN;
const values=(element,names)=>names.map(name=>number(direct(element,name)));
const color=channels=>channels.every(n=>Number.isFinite(n)&&n>=0&&n<=1)?
 "#"+channels.map(n=>Math.round(n*255).toString(16).padStart(2,"0")).join(""):null;
function decode(type,element){
 if(type==="Color3")return color(values(element,["R","G","B"]));
 if(type==="Content"){
  const url=direct(element,"url")?.textContent??"";
  return url?url.match(/^rbxassetid:\/\/(\d{1,18})$/)?.[1]??null:"";
 }
 if(type==="bool")return element.textContent==="true"?true:element.textContent==="false"?false:null;
 if(type==="ProtectedString")return element.textContent;
 return type==="string"?(element.textContent==="\n"?"":element.textContent):number(element);
}
function sequence(element,size,convert){
 const parts=element.textContent.trim().split(/\s+/).map(Number),result=[];
 if(parts.length%size)return null;
 for(let at=0;at<parts.length;at+=size)result.push([Number(parts[at].toFixed(2)),convert(parts.slice(at+1,at+size-1))]);
 return result;
}
export function importRbxmx(source,{objects=false,report=()=>{}}={}){
 if(typeof source!=="string"||source.length>fileLimit||/<!\s*(?:DOCTYPE|ENTITY)/i.test(source))return null;
 const doc=new DOMParser().parseFromString(source,"application/xml"),root=doc.documentElement;
 if(root.tagName!=="roblox"||doc.querySelector("parsererror"))return null;
 if(root.getAttribute("version")!=="4"){report(["Unsupported project format version",root.getAttribute("version")??"?"]);return null;}
 const nodes=[],omitted=new Set(),refs=new Map();let screen,visualMetadata;
 if(objects){
  const raw=[...root.querySelectorAll("Item")];
  const supported=raw.flatMap(item=>{
   const kind=item.getAttribute("class");return kinds.includes(kind)||isComponent(kind)?[{kind}]:[];
  });
  const failure=capacityError(supported);
  if(failure){report(failure);return null;}
 }
 function scan(parent,owner=null,depth=0){
  if(depth>2000)throw Error("Hierarchy");
  for(const entry of parent.children){
   if(entry.tagName!=="Item")continue;
   const kind=entry.getAttribute("class");
   if(kind==="ScreenGui"&&parent===root){
    if(screen){omitted.add(kind);continue;}
    const props=direct(entry,"Properties"),values={};
    for(const [key,fallback] of Object.entries(screenGuiDefaults)){
     const element=read(props,key);if(!element)continue;
     values[key]=screenGuiEnums[key]?screenGuiEnums[key][number(element)]:decode(typeof fallback==="boolean"?"bool":"int",element);
    }
    screen=restoreScreenGui(values);if(!screen)throw Error("ScreenGui");
    scan(entry,null,depth+1);continue;
   }
   const source=kind==="LocalScript"?read(direct(entry,"Properties"),"Source")?.textContent:"";
   if(objects&&owner===null&&source?.startsWith(logicMarker)){
    if(visualMetadata)throw Error("Duplicate visual metadata");
    const encoded=source.split("\n",1)[0].slice(logicMarker.length);
    visualMetadata=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(encoded),char=>char.charCodeAt(0))));
    if(!Array.isArray(visualMetadata?.animations)||!Array.isArray(visualMetadata.procedures))throw Error("Visual metadata");
    continue;
   }
   if(objects&&isComponent(kind)){
    const host=nodes.find(node=>node.id===owner);
    if(!canParent(kind,host?.kind??null)){omitted.add(kind);continue;}
    const props=direct(entry,"Properties"),fields={};
    for(const [name,spec] of Object.entries(componentSchemas[kind])){
     const field=read(props,name);if(!field)continue;
     fields[name]=spec.values?spec.values[number(field)]:spec.type==="UDim"?values(field,["S","O"]):
      spec.type==="UDim2"?values(field,["XS","XO","YS","YO"]):spec.type==="Vector2"?values(field,["X","Y"]):
      spec.type==="ColorSequence"?sequence(field,5,color):spec.type==="NumberSequence"?sequence(field,3,parts=>parts[0]):
      decode(spec.type,field);
    }
    const component=makeComponent(nodes.length+1,kind,owner,fields);
    component.name=read(props,"Name")?.textContent||kind;
    const ref=entry.getAttribute("referent");if(ref)refs.set(ref,component.id);
    nodes.push(component);scan(entry,component.id,depth+1);continue;
   }
   if(!kinds.includes(kind)||!canParent(kind,owner===null?null:nodes[owner-1]?.kind)){omitted.add(kind);continue;}

   const node=makeNode(nodes.length+1,kind,owner),props=direct(entry,"Properties");
   const assign=(name,keys,parts)=>{const field=read(props,name);if(field)values(field,parts).forEach((v,i)=>{node[keys[i]]=v;});};
   assign("Position",["xScale","x","yScale","y"],["XS","XO","YS","YO"]);
   assign("Size",["widthScale","width","heightScale","height"],["XS","XO","YS","YO"]);
   assign("AnchorPoint",["anchorX","anchorY"],["X","Y"]);
   if(isImage(kind)){
    assign("ImageRectOffset",["rectOffsetX","rectOffsetY"],["X","Y"]);
    assign("ImageRectSize",["rectSizeX","rectSizeY"],["X","Y"]);
    assign("TileSize",["tileScaleX","tileOffsetX","tileScaleY","tileOffsetY"],["XS","XO","YS","YO"]);
    const rect=read(props,"SliceCenter");
    if(rect){
     [node.sliceLeft,node.sliceTop]=values(direct(rect,"min"),["X","Y"]);
     [node.sliceRight,node.sliceBottom]=values(direct(rect,"max"),["X","Y"]);
    }
   }
   const ref=entry.getAttribute("referent");if(ref)refs.set(ref,node.id);
   for(const key of navigationLinks)node[key]=read(props,key)?.textContent.trim()??null;
   const name=read(props,"Name");if(name)node.name=name.textContent;
   for(const [type,key,field] of fields(kind)){
    const el=read(props,key);if(!el)continue;
    const url=type==="Content"?direct(el,"url")?.textContent:"";
    if(scrollImages.some(([name])=>name===key)&&/^rbxasset:\/\/textures\/ui\/Scroll\/[a-z0-9_-]+\.png$/i.test(url))continue;
    node[field]=decode(type,el);
   }
   for(const [key,field,list] of enumFields(kind)){const el=read(props,key);if(el)node[field]=list[number(el)];}
   const font=read(props,"FontFace"),legacy=read(props,"Font");
   if(font){
    node.fontFamily=direct(direct(font,"Family"),"url")?.textContent??"";
    node.fontWeight=["Thin","ExtraLight","Light","Regular","Medium","SemiBold","Bold","ExtraBold","Heavy"][number(direct(font,"Weight"))/100-1];
    node.fontStyle=direct(font,"Style")?.textContent??"Normal";
   }else if(legacy)node.font=({1:"Arial",3:"SourceSans",4:"SourceSansBold",10:"Code",17:"Gotham",19:"GothamBold"})[number(legacy)]??"SourceSans";
   if(kind==="ScrollingFrame"){
    assign("CanvasSize",["canvasScaleX","canvasWidth","canvasScaleY","canvasHeight"],["XS","XO","YS","YO"]);
    assign("CanvasPosition",["canvasPositionX","canvasPositionY"],["X","Y"]);
   }
   if(objects)node.radius=0;
   nodes.push(node);
   function modifier(child,target="object"){
    const type=child.getAttribute("class"),p=direct(child,"Properties");
    const get=(name,fallback)=>read(p,name)?number(read(p,name)):fallback;
    const vec=(name,fallback)=>read(p,name)?values(read(p,name),["X","Y"]):fallback;
    if(type==="UIFlexItem"){
     node.flexEnabled=true;node.flexMode=flexModes[get("FlexMode",0)];
     node.flexGrow=get("GrowRatio",1);node.flexShrink=get("ShrinkRatio",1);node.flexAlignment=lineAlignments[get("ItemLineAlignment",0)];
     return true;
    }
    if(type==="UIScale"){node.uiScale=get("Scale",1);return true;}
    if(type==="UIPadding"){
     for(const side of ["Left","Right","Top","Bottom"]){
      const field=read(p,"Padding"+side);
      if(!field)continue;
      node["padding"+side+"Scale"]=number(direct(field,"S"));
      node["padding"+side]=number(direct(field,"O"));
     }
     return true;
    }
    if(Object.hasOwn(layoutSchemas,type)){
     if(node.layout){omitted.add(type);return true;}
     const component={kind:type};
     for(const [key,spec] of Object.entries(layoutSchemas[type])){
      const field=read(p,key);if(!field)continue;
      component[key]=spec.values?spec.values[number(field)]:
       spec.type==="UDim"?values(field,["S","O"]):spec.type==="UDim2"?values(field,["XS","XO","YS","YO"]):decode(spec.type,field);
     }
     node.layout=normalizeLayout(component);
     if(!node.layout)throw Error("Layout properties");
     return true;
    }
    if(type==="UICorner"){node.radius=number(direct(read(p,"CornerRadius"),"O"));return true;}
    if(type==="UIStroke"){
     if(read(p,"Enabled"))node.strokeEnabled=decode("bool",read(p,"Enabled"));
     node.stroke=get("Thickness",1);node.strokeTransparency=get("Transparency",0);
     if(read(p,"Color"))node.strokeColor=decode("Color3",read(p,"Color"));
     for(const sub of child.children)if(sub.tagName==="Item"&&!modifier(sub,"stroke"))omitted.add(sub.getAttribute("class"));
     return true;
    }
    if(type==="UIGradient"){
     node.gradient=true;node.gradientTarget=target;node.gradientRotation=get("Rotation",0);
     [node.gradientOffsetX,node.gradientOffsetY]=vec("Offset",[0,0]);
     const colors=read(p,"Color"),alpha=read(p,"Transparency");
     if(colors)node.gradientColors=sequence(colors,5,color)??[null];
     if(alpha)node.gradientTransparency=sequence(alpha,3,parts=>parts[0])??[null];
     return true;
    }
    if(type==="UIAspectRatioConstraint"){node.aspectConstraint=true;node.ratio=get("AspectRatio",1);return true;}
    if(type==="UISizeConstraint"){
     node.sizeConstraint=true;[node.minWidth,node.minHeight]=vec("MinSize",[0,0]);[node.maxWidth,node.maxHeight]=vec("MaxSize",[8192,8192]);return true;
    }
    if(type==="UITextSizeConstraint"){node.textConstraint=true;node.minText=get("MinTextSize",8);node.maxText=get("MaxTextSize",36);return true;}
    return false;
   }
   const children=Array.from(entry.children).filter(child=>child.tagName==="Item");
   const applied=new Set();
   for(const child of objects?[]:children){
    const type=child.getAttribute("class");
    if(kinds.includes(type))continue;
    if(applied.has(type)||!modifier(child)){omitted.add(type);continue;}
    applied.add(type);
   }
   for(const key of Object.keys(bounds)){
    const value=node[key],rounded=clamp(key,value);
    if(Number.isFinite(rounded)&&Math.abs(rounded-value)<.005)node[key]=rounded;
   }
   scan({children:objects?children:children.filter(child=>kinds.includes(child.getAttribute("class")))},node.id,depth+1);

  }
 }
 try{
  scan(root);
  const valid=restoreNodes(nodes.map(node=>remapNavigation(node,id=>refs.get(id))));
  if(!valid||!valid.length&&!screen)return null;
  const result={nodes:valid,omitted:[...omitted],screen};
  if(visualMetadata){
   const remap=id=>refs.get("GUI"+id)??0;
   const animations=visualMetadata.animations.map(clip=>({...clip,tracks:clip.tracks.map(track=>({...track,target:remap(track.target)}))}));
   const remapReferences=(key,value)=>["target","owner"].includes(key)?remap(value):value;
   const procedures=JSON.parse(JSON.stringify(visualMetadata.procedures),remapReferences);
   if(!normalizeAnimations(animations,valid)||!validateLogic(procedures,valid,animations))return null;
   Object.assign(result,{animations,procedures});
  }
  return result;
 }catch{return null;}
}
