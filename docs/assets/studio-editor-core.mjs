import {colorValue} from "./studio-core.mjs?v=2";
import {quoteLuau,screenGuiLines} from "./studio-ui-core.mjs?v=3";

export const kinds=["Frame","TextLabel","TextButton"];
export const limit=40;
export const bounds={x:[-4096,4096],y:[-4096,4096],width:[1,4096],height:[1,4096],radius:[0,1000],textSize:[1,100]};
export const clamp=(key,value)=>Math.min(bounds[key][1],Math.max(bounds[key][0],Math.round(value)));

export function makeNode(id,kind,parent){
 return {id,kind,parent,x:24,y:24,width:kind==="Frame"?320:180,height:kind==="Frame"?220:48,
  radius:12,color:kind==="Frame"?"#233557":"#4569d8",textColor:"#ffffff",text:kind==="Frame"?"":kind,textSize:18};
}

export function restoreNodes(raw){
 if(!Array.isArray(raw)||raw.length>limit)return null;
 const known=new Map();
 for(const node of raw){
  if(!node||!Number.isSafeInteger(node.id)||node.id<1||node.id>1e6||known.has(node.id)||!kinds.includes(node.kind))return null;
  if(node.parent!==null&&known.get(node.parent)?.kind!=="Frame")return null;
  if(Object.entries(bounds).some(([key,[min,max]])=>!Number.isInteger(node[key])||node[key]<min||node[key]>max))return null;
  if(![node.color,node.textColor].every(value=>typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value))||typeof node.text!=="string"||node.text.length>120)return null;
  known.set(node.id,node);
 }
 return raw;
}

export function removeNode(nodes,id){
 const removed=new Set([id]);
 return nodes.filter(node=>{
  if(removed.has(node.parent))removed.add(node.id);
  return !removed.has(node.id);
 });
}

export function exportLayout(nodes){
 const lines=screenGuiLines("RoProfileUIEditor");
 nodes.forEach((item,index)=>{
  const node="element"+item.id,corner="corner"+item.id;
  lines.push("",`local ${node} = Instance.new("${item.kind}")`,
   `${node}.Position = UDim2.fromOffset(${item.x}, ${item.y})`,
   `${node}.Size = UDim2.fromOffset(${item.width}, ${item.height})`,
   `${node}.BackgroundColor3 = ${colorValue(item.color).luau}`,
   `${node}.BorderSizePixel = 0`,`${node}.ZIndex = ${index+1}`);
  if(item.kind!=="Frame")lines.push(`${node}.Text = ${quoteLuau(item.text)}`,
   `${node}.TextColor3 = ${colorValue(item.textColor).luau}`,`${node}.TextSize = ${item.textSize}`,`${node}.TextWrapped = true`);
  if(item.radius)lines.push(`local ${corner} = Instance.new("UICorner")`,
   `${corner}.CornerRadius = UDim.new(0, ${item.radius})`,`${corner}.Parent = ${node}`);
  lines.push(`${node}.Parent = ${item.parent===null?"screenGui":"element"+item.parent}`);
 });
 return [...lines,"","screenGui.Parent = playerGui"].join("\n");
}
