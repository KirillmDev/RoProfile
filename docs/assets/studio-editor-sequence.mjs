import {gradientLimit,sequenceValue} from "./studio-editor-core.mjs?v=12";

const hundredth=value=>Math.round(value*100)/100;
export function createSequenceEditor({label,type,tr,preview,commit,pick}){
 const section=document.createElement("div");
 section.className="ui-sequence";
 const title=document.createElement("strong");title.textContent=tr(label);
 const strip=document.createElement("div");strip.className="ui-sequence-strip";
 const markers=document.createElement("div");markers.className="ui-sequence-markers";strip.append(markers);
 const controls=document.createElement("div");controls.className="ui-sequence-controls";
 let points=[],active=0,drag=null;
 const isColor=type==="color";

 function tool(label,run){
  const button=document.createElement("button");
  button.type="button";button.className="button button-outline";button.textContent=tr(label);button.onclick=run;
  controls.append(button);return button;
 }
 function number(label,onChange){
  const wrapper=document.createElement("label"),input=document.createElement("input");
  input.type="number";input.min=0;input.max=1;input.step=.01;input.className="rp-tool-field";
  wrapper.append(tr(label),input);controls.append(wrapper);
  input.onchange=()=>{if(Number.isFinite(input.valueAsNumber))onChange(input.valueAsNumber);render();};
  return input;
 }
 function replace(time,value){
  points=points.map((point,i)=>i===active?[time,value]:point);
 }
 function between(value,index){
  return Math.max(hundredth(points[index-1][0]+.01),Math.min(hundredth(points[index+1][0]-.01),hundredth(value)));
 }
 const timeField=number("Stop position",time=>{
  replace(between(time,active),points[active][1]);commit(points);
 });
 const valueField=isColor?tool("Stop color",()=>{
  const selectedIndex=active,base=points;
  pick(base[selectedIndex][1],value=>preview(value===null?null:base.map((point,i)=>i===selectedIndex?[point[0],value]:point)),
   value=>commit(base.map((point,i)=>i===selectedIndex?[point[0],value]:point)));
 }):number("Stop transparency",value=>{
  replace(points[active][0],Math.min(1,Math.max(0,value)));commit(points);
 });
 const add=tool("Add stop",()=>{
  const index=points.reduce((max,point,i)=>i>0&&point[0]-points[i-1][0]>points[max][0]-points[max-1][0]?i:max,1);
  const time=hundredth((points[index-1][0]+points[index][0])/2);
  active=index;
  points=[...points.slice(0,index),[time,sequenceValue(points,time)],...points.slice(index)];
  commit(points);
 });
 const remove=tool("Remove stop",()=>{
  points=points.filter((_,i)=>i!==active);active=Math.min(active,points.length-1);commit(points);
 });
 function endpoint(index){return index===0||index===points.length-1;}
 function paint(){
  const values=points.map(([time,value])=>`${isColor?value:`rgb(0 0 0 / ${1-value})`} ${time*100}%`);
  strip.style.setProperty("--sequence",`linear-gradient(90deg, ${values.join(", ")})`);
  for(const [i,marker] of [...markers.children].entries()){
   const [time,value]=points[i];
   marker.style.left=time*100+"%";
   marker.setAttribute("aria-label",tr(label)+" · "+Math.round(time*100)+"%");
   marker.setAttribute("aria-pressed",String(i===active));
   marker.style.setProperty("--stop-color",isColor?value:`rgb(0 0 0 / ${1-value})`);
  }
  timeField.value=points[active][0];
 }
 function select(index){
  active=index;paint();timeField.disabled=remove.disabled=endpoint(index);
  if(isColor)valueField.style.setProperty("--stop-color",points[index][1]);else valueField.value=points[index][1];
 }
 function render(){
  active=Math.min(active,points.length-1);
  markers.replaceChildren(...points.map((_,index)=>{
   const marker=document.createElement("button");marker.type="button";
   marker.addEventListener("click",()=>select(index));return marker;
  }));
  select(active);
  add.disabled=points.length>=gradientLimit||!points.some(([time],i)=>i>0&&time-points[i-1][0]>.019);
 }
 markers.addEventListener("pointerdown",event=>{
  const marker=event.target.closest("button");
  if(!marker||event.button!==0)return;
  const index=[...markers.children].indexOf(marker);
  select(index);
  if(endpoint(index))return;
  drag={id:event.pointerId,start:points,changed:false};markers.setPointerCapture(event.pointerId);
 });
 markers.addEventListener("pointermove",event=>{
  if(drag?.id!==event.pointerId)return;
  const box=markers.getBoundingClientRect(),time=between((event.clientX-box.left)/box.width,active);
  if(time===points[active][0])return;
  replace(time,points[active][1]);drag.changed=true;paint();preview(points);
 });
 markers.addEventListener("pointerup",event=>{
  if(drag?.id!==event.pointerId)return;
  const done=drag;drag=null;preview(null);if(done.changed)commit(points);
 });
 markers.addEventListener("lostpointercapture",()=>{
  if(!drag)return;
  points=drag.start;drag=null;preview(null);render();
 });
 section.append(title,strip,controls);
 return {element:section,set(next){points=next;render();}};
}
