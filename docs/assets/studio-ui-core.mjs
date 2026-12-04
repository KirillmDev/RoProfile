// Bounded, local Roblox UI generators. No code execution or requests.
import {colorValue} from "./studio-core.mjs?v=2";
export const styles=["Linear","Sine","Back","Quad","Quart","Quint","Bounce","Elastic","Exponential","Circular","Cubic"];
export const directions=["In","Out","InOut"];
export function number(value,min,max,integer=false){
 if(typeof value!=="number"&&(typeof value!=="string"||!value.trim()))throw Error("Enter a valid number.");
 const n=Number(value);if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw Error("Value is outside the allowed range.");return Object.is(n,-0)?0:n
}
const fmt=n=>String(Number(n.toFixed(6)));
export function udim2(x,ox,y,oy,width,height){
 const sx=number(x,-10,10),sy=number(y,-10,10),dx=number(ox,-10000,10000,true),dy=number(oy,-10000,10000,true),w=number(width,1,4096,true),h=number(height,1,4096,true);
 return {x:sx*w+dx,y:sy*h+dy,code:"UDim2.new("+[fmt(sx),dx,fmt(sy),dy].join(", ")+")"}
}
export function fromPixels(x,y,w,h){return {x: number(x,-10000,10000)/number(w,1,4096,true),y:number(y,-10000,10000)/number(h,1,4096,true)}}
export function sequence(points,kind="color"){
 if(!Array.isArray(points)||points.length<2||points.length>20)throw Error("Use 2–20 keypoints.");
 const p=points.map(p=>{const time=number(p.time,0,1);return kind==="color"?{time,color:colorValue(p.value)}:{time,value:number(p.value,-10000,10000),envelope:number(p.envelope??0,0,10000)}}).sort((a,b)=>a.time-b.time);
 if(p[0].time!==0||p.at(-1).time!==1||p.some((x,i)=>i&&fmt(x.time)===fmt(p[i-1].time)))throw Error("Keypoints must start at 0, end at 1 and have distinct times.");
 const type=kind==="color"?"ColorSequence":"NumberSequence";
 return {points:p,code:type+".new({\n"+p.map(x=>"    "+type+"Keypoint.new("+fmt(x.time)+", "+(kind==="color"?x.color.luau:fmt(x.value)+", "+fmt(x.envelope))+")").join(",\n")+"\n})"}
}
export function tweenInfo(time,style,direction,repeat,reverses,delay){
 const t=number(time,0,120),r=number(repeat,-1,1000,true),d=number(delay,0,120);
 if(!styles.includes(style)||!directions.includes(direction)||typeof reverses!=="boolean")throw Error("Invalid easing configuration.");
 return "TweenInfo.new("+[fmt(t),"Enum.EasingStyle."+style,"Enum.EasingDirection."+direction,r,String(reverses),fmt(d)].join(", ")+")"
}
export const quoteLuau=s=>'"'+s.replace(/[\x00-\x1f\\"]/g,c=>c==="\n"?"\\n":c==="\r"?"\\r":c==="\t"?"\\t":c==="\\"?"\\\\":c==='"'?'\\"':"\\"+String(c.charCodeAt(0)).padStart(3,"0"))+'"';
export function screenGuiLines(name){
 return [
  'local playerGui = game:GetService("Players").LocalPlayer:WaitForChild("PlayerGui")',
  'local screenGui = Instance.new("ScreenGui")',
  "screenGui.Name = "+quoteLuau(name),
 ];
}
export function uiFrame(v){
 const w=number(v.width,1,4096,true),h=number(v.height,1,4096,true),pos=udim2(v.x,v.ox,v.y,v.oy,w,h),size=udim2(v.sx,v.sw,v.sy,v.sh,w,h),ax=number(v.ax,0,1),ay=number(v.ay,0,1),color=colorValue(v.color),radius=number(v.radius,0,1000,true),textSize=number(v.textSize??14,1,100,true),text=String(v.text??"").slice(0,120);
 if(size.x<0||size.y<0)throw Error("Preview size must not be negative.");

 const code=[
  ...screenGuiLines("RoProfileUIPreview"),
  "",
  'local label = Instance.new("TextLabel")',
  "label.Size = "+size.code,
  "label.Position = "+pos.code,
  "label.AnchorPoint = Vector2.new("+fmt(ax)+", "+fmt(ay)+")",
  "label.BackgroundColor3 = "+color.luau,
  "label.BorderSizePixel = 0",
  "label.Text = "+quoteLuau(text),
  "label.TextSize = "+textSize,
  "label.TextWrapped = true",
  "label.TextColor3 = Color3.new(1, 1, 1)",
  "",
  'local corner = Instance.new("UICorner")',
  "corner.CornerRadius = UDim.new(0, "+radius+")",
  "corner.Parent = label",
  "label.Parent = screenGui",
  "screenGui.Parent = playerGui",
 ].join("\n");
 return {w,h,x:pos.x-size.x*ax,y:pos.y-size.y*ay,width:size.x,height:size.y,
  color:color.hex,radius:Math.min(radius,Math.min(size.x,size.y)/2),text,textSize,code};
}
export function gradient(points,rotation){
 const s=sequence(points,"color"),angle=number(rotation,0,360);
 return {points:s.points,rotation:angle,code:"local gradient = Instance.new(\"UIGradient\")\ngradient.Color = "+s.code+"\ngradient.Rotation = "+fmt(angle)+"\n-- Set gradient.Parent to your GuiObject"}
}
