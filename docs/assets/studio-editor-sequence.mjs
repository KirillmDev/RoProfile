import {gradientLimit,sequenceValue} from "./studio-editor-core.mjs?v=16";

const hundredth=value=>Math.round(value*100)/100;
const unit=value=>Math.max(0,Math.min(1,value));
const clipboard=new Map();
const svgNS="http://www.w3.org/2000/svg";

export function createSequenceEditor({label,type,tr,preview,commit,pick,menu}){
 const section=document.createElement("section");
 section.className="ui-sequence";
 const title=document.createElement("strong");title.textContent=tr(label);
 const strip=document.createElement("div");strip.className="ui-sequence-strip";
 const markers=document.createElement("div");markers.className="ui-sequence-markers";strip.append(markers);
 const controls=document.createElement("div");controls.className="ui-sequence-controls";
 const isColor=type==="color";
 const graph=document.createElementNS(svgNS,"svg");
 const line=document.createElementNS(svgNS,"polyline");
 graph.setAttribute("viewBox","0 0 100 100");graph.setAttribute("preserveAspectRatio","none");
 graph.setAttribute("aria-hidden","true");graph.append(line);
 markers.classList.toggle("is-transparency",!isColor);
 let points=[],active=0,drag=null;

 function tool(label,run){
  const button=document.createElement("button");
  button.type="button";button.className="button button-outline";button.textContent=tr(label);button.onclick=run;
  controls.append(button);return button;
 }
 function field(label,onChange,{text=false,max=1,step=.01}={}){
  const wrapper=document.createElement("label"),input=document.createElement("input");
  input.type=text?"text":"number";input.min=0;input.max=max;input.step=step;input.className="rp-tool-field";
  wrapper.append(tr(label),input);controls.append(wrapper);
  input.onchange=()=>{onChange(text?input.value:input.valueAsNumber);paint();};
  return input;
 }
 const endpoint=index=>index===0||index===points.length-1;
 function between(value,index){
  return Math.max(hundredth(points[index-1][0]+.01),Math.min(hundredth(points[index+1][0]-.01),hundredth(value)));
 }
 function replace(time,value){points=points.map((point,index)=>index===active?[time,value]:point);}
 function apply(next=points){points=next;commit(points);render();}
 function editColor(){
  const index=active,base=points;
  const withColor=value=>base.map((point,i)=>i===index?[point[0],value]:point);
  pick(base[index][1],value=>preview(value===null?null:withColor(value)),value=>apply(withColor(value)));
 }
 const timeField=field("Stop position",time=>{
  if(!endpoint(active)&&Number.isFinite(time)){replace(between(time,active),points[active][1]);apply();}
 });
 const valueField=isColor?field("HEX",value=>{
  if(/^#?[0-9a-f]{6}$/i.test(value.trim())){replace(points[active][0],"#"+value.trim().replace(/^#/,"").toLowerCase());apply();}
 },{text:true}):field("Stop transparency",value=>{
  if(Number.isFinite(value)){replace(points[active][0],unit(value));apply();}
 });
 const channels=isColor?["R","G","B"].map((channel,index)=>field(channel,value=>{
  if(!Number.isInteger(value)||value<0||value>255)return;
  const hex=points[active][1],offset=index*2+1;
  replace(points[active][0],hex.slice(0,offset)+value.toString(16).padStart(2,"0")+hex.slice(offset+2));apply();
 },{max:255,step:1})):[];
 const picker=isColor?tool("Stop color",editColor):null;
 function widest(){
  const index=points.reduce((max,point,i)=>i>0&&point[0]-points[i-1][0]>points[max][0]-points[max-1][0]?i:max,1);
  return hundredth((points[index-1][0]+points[index][0])/2);
 }
 const canInsert=time=>points.length<gradientLimit&&time>0&&time<1&&!points.some(point=>point[0]===time);
 function insert(time,value=sequenceValue(points,time)){
  if(!canInsert(time))return;
  active=points.findIndex(point=>point[0]>time);
  apply([...points.slice(0,active),[time,value],...points.slice(active)]);
 }
 function removePoint(){
  if(endpoint(active))return;
  const index=active;active--;
  apply(points.filter((_,i)=>i!==index));
 }
 const add=tool("Add stop",()=>insert(widest()));
 const remove=tool("Remove stop",removePoint);
 function paint(){
  const values=points.map(([time,value])=>`${isColor?value:`rgb(0 0 0 / ${1-value})`} ${time*100}%`);
  strip.style.setProperty("--sequence",`linear-gradient(90deg in srgb, ${values.join(", ")})`);
  line.setAttribute("points",isColor?"":points.map(([time,value])=>`${time*100},${(1-value)*100}`).join(" "));
  for(const marker of markers.querySelectorAll("button")){
   const i=Number(marker.dataset.stop),[time,value]=points[i];
   marker.style.left=time*100+"%";
   if(!isColor)marker.style.top=(1-value)*100+"%";
   marker.setAttribute("aria-label",tr(label)+" · "+Math.round(time*100)+"%");
   marker.setAttribute("aria-pressed",String(i===active));
   marker.style.setProperty("--stop-color",isColor?value:"var(--accent)");
  }
  const [time,value]=points[active];
  timeField.value=time;timeField.disabled=remove.disabled=endpoint(active);
  valueField.value=value;
  channels.forEach((field,index)=>{field.value=parseInt(value.slice(index*2+1,index*2+3),16);});
  picker?.style.setProperty("--stop-color",value);
  add.disabled=!canInsert(widest());
 }
 function render(){
  active=Math.min(active,points.length-1);
  markers.replaceChildren(...(isColor?[]:[graph]),...points.map((_,index)=>{
   const marker=document.createElement("button");marker.type="button";marker.dataset.stop=index;
   marker.addEventListener("click",()=>{active=index;paint();});
   if(isColor)marker.addEventListener("dblclick",editColor);
   return marker;
  }));
  paint();
 }
 function location(event){
  const box=markers.getBoundingClientRect();
  return [hundredth(unit((event.clientX-box.left)/box.width)),hundredth(unit(1-(event.clientY-box.top)/box.height))];
 }
 const markerAt=event=>event.target.closest("button[data-stop]");
 markers.addEventListener("click",event=>{
  if(markerAt(event)||event.target===markers&&event.detail===0)return;
  const [time,value]=location(event);
  insert(time,isColor?undefined:value);
 });
 markers.addEventListener("pointerdown",event=>{
  const marker=markerAt(event);
  if(!marker||event.button!==0)return;
  active=Number(marker.dataset.stop);paint();
  if(isColor&&endpoint(active))return;
  drag={id:event.pointerId,start:points,index:active,marker,x:event.clientX,y:event.clientY,changed:false};
 });
 markers.addEventListener("pointermove",event=>{
  if(drag?.id!==event.pointerId)return;
  if(!drag.changed&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<3)return;
  const [x,y]=location(event),[oldTime,oldValue]=points[active];
  const time=endpoint(active)?oldTime:between(x,active),value=isColor?oldValue:y;
  if(time===oldTime&&value===oldValue)return;
  if(!drag.changed)drag.marker.setPointerCapture(event.pointerId);
  drag.changed=true;replace(time,value);paint();preview(points);
 });
 function finish(event,cancel=false){
  if(drag?.id!==event.pointerId)return;
  const {start,changed}=drag;drag=null;
  if(!changed)return;
  if(cancel){points=start;paint();preview(null);}
  else commit(points);
 }
 markers.addEventListener("pointerup",event=>finish(event));
 markers.addEventListener("pointerleave",event=>{if(!drag?.changed)finish(event,true);});
 markers.addEventListener("lostpointercapture",event=>finish(event,true));
 markers.addEventListener("pointercancel",event=>finish(event,true));
 markers.addEventListener("contextmenu",event=>{
  const marker=markerAt(event),[time,value]=location(event);
  if(marker){active=Number(marker.dataset.stop);paint();}
  const commands=[];
  if(!marker&&canInsert(time))commands.push(["Add keypoint here","Plus",()=>insert(time,isColor?undefined:value)]);
  if(marker){
   if(isColor)commands.push(["Edit color","Edit",editColor]);
   const [position,current]=points[active];
   const next=[hundredth(position+.01),hundredth(position-.01)].find(canInsert);
   if(next!==undefined)commands.push(["Duplicate keypoint","Copy",()=>insert(next,current)]);
   if(!endpoint(active))commands.push(["Remove stop","Trash",removePoint]);
  }
  commands.push(["Copy sequence","Copy",()=>clipboard.set(type,points)]);
  if(clipboard.has(type))commands.push(["Paste sequence","Package",()=>apply(clipboard.get(type))]);
  commands.push(["Reverse sequence","Refresh",()=>{active=points.length-1-active;apply(reverseSequence(points));}]);
  if(points.length>2)commands.push(["Distribute keypoints evenly","Grid",()=>apply(points.map(([,value],i)=>[hundredth(i/(points.length-1)),value]))]);
  menu(event,commands);
 });
 section.append(title,strip,controls);
 return {element:section,set(next){points=next;render();}};
}

export const reverseSequence=points=>[...points].reverse().map(([time,value])=>[hundredth(1-time),value]);
