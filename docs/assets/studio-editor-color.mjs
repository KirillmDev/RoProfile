// Shared Color3 controls use the selected property's own commit callback.
export function createColorPicker({tr,preview,commit,paletteGroups,togglePalette}){
 const dialog=document.createElement("dialog");
 dialog.className="rp-color-dialog ui-editor-color-picker";
 const controls=document.createElement("form");controls.method="dialog";
 const title=document.createElement("h3");title.textContent=tr("Color picker");
 const surface=document.createElement("div");surface.className="rp-color-plane";
 const point=document.createElement("span");surface.append(point);surface.setAttribute("aria-hidden","true");
 const inputs={};
 const fields=document.createElement("div");fields.className="rp-color-fields";
 for(const [name,max] of [["HEX",null],["H",360],["S",100],["V",100],["R",255],["G",255],["B",255]]){
  const label=document.createElement("label"),input=document.createElement("input");
  const full={H:"Hue",S:"Saturation",V:"Value",R:"Red",G:"Green",B:"Blue"};
  input.className="rp-tool-field";input.type=max===null?"text":"number";
  input.setAttribute("aria-label",tr(full[name]?"UI editor "+full[name]:name));
  if(max===null){input.maxLength=7;input.pattern="#[0-9A-Fa-f]{6}";}
  else{Object.assign(input,{min:0,max,step:1,required:true});}
  label.append(name,input);fields.append(label);inputs[name]=input;
 }
 const hue=document.createElement("input");hue.type="range";hue.min=0;hue.max=360;hue.setAttribute("aria-label",tr("Hue slider"));
 const comparison=document.createElement("div");comparison.className="rp-color-comparison";
 const swatches=[document.createElement("span"),document.createElement("span")];comparison.append(...swatches);
 const swatchGroups=document.createElement("div");swatchGroups.className="rp-color-swatches";
 const actions=document.createElement("div");actions.className="rp-color-actions";
 function button(label,run,primary=false){
  const el=document.createElement("button");el.type="button";el.className="button "+(primary?"button-primary":"button-outline");
  el.textContent=tr(label);el.onclick=run;actions.append(el);return el;
 }
 let original="#ffffff",color=original,h=0,s=0,v=1;
 function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
 function hsv(hex){
  const [r,g,b]=rgb(hex).map(n=>n/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
  v=max;s=max?d/max:0;
  if(d)h=(60*(max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d)+360)%360;
 }
 function hexFromHsv(){
  const f=n=>{const k=(n+h/60)%6;return Math.round(255*(v-v*s*Math.max(0,Math.min(k,4-k,1))));};
  return pack([f(5),f(3),f(1)]);
 }
 function pack(values){return "#"+values.map(n=>n.toString(16).padStart(2,"0")).join("");}
 function renderPalettes(){
  const activeColor=document.activeElement?.dataset.color;
  swatchGroups.replaceChildren(...paletteGroups().map(([label,colors])=>{
   const group=document.createElement("div");group.className="rp-color-swatch-group";
   const heading=document.createElement("span");heading.textContent=tr(label)+(colors.length?"":" · "+tr("Empty palette"));group.append(heading);
   for(const value of colors){
    const chip=document.createElement("button");chip.type="button";chip.dataset.color=value;
    chip.setAttribute("aria-label",tr(label)+" · "+value);chip.style.setProperty("--chip-color",value);
    chip.onclick=()=>setHex(value);group.append(chip);
   }
   return group;
  }));
  if(activeColor)swatchGroups.querySelector(`[data-color="${activeColor}"]`)?.focus();
 }
 function render(source){
  const [r,g,b]=rgb(color),data={HEX:color,H:Math.round(h),S:Math.round(s*100),V:Math.round(v*100),R:r,G:g,B:b};
  for(const [key,input] of Object.entries(inputs))if(input!==source)input.value=data[key];
  hue.value=Math.round(h);surface.style.setProperty("--rp-picker-hue",String(h));
  point.style.left=s*100+"%";point.style.top=(1-v)*100+"%";
  for(const [i,hex] of [original,color].entries()){
   swatches[i].style.background=hex;
   swatches[i].textContent=hex;
   swatches[i].style.color=rgb(hex).reduce((sum,n,j)=>sum+n*[.2126,.7152,.0722][j],0)>135?"#111827":"#fff";
  }
  for(const [button,group,add,remove] of paletteButtons){
   const exists=paletteGroups().find(([label])=>label===group)?.[1].includes(color);
   button.textContent=tr(exists?remove:add);
   button.setAttribute("aria-pressed",String(Boolean(exists)));
  }
  preview(color);
 }
 function setHex(value){color=value.toLowerCase();hsv(color);render();}
 for(const [key,input] of Object.entries(inputs))input.addEventListener("input",()=>{
  if(!input.validity.valid||!input.value)return;
  if(key==="HEX"){color=input.value.toLowerCase();hsv(color);}
  else if("RGB".includes(key)){
   if(!["R","G","B"].every(k=>inputs[k].validity.valid))return;
   color=pack(["R","G","B"].map(k=>inputs[k].valueAsNumber));hsv(color);
  }else{
   if(!["H","S","V"].every(k=>inputs[k].validity.valid))return;
   h=inputs.H.valueAsNumber;s=inputs.S.valueAsNumber/100;v=inputs.V.valueAsNumber/100;color=hexFromHsv();
  }
  render(input);
 });
 hue.oninput=()=>{h=Number(hue.value);color=hexFromHsv();render();};
 function drag(event){
  const box=surface.getBoundingClientRect(),clamp=n=>Math.max(0,Math.min(1,n));
  s=clamp((event.clientX-box.left)/box.width);v=1-clamp((event.clientY-box.top)/box.height);
  color=hexFromHsv();render();
 }
 surface.onpointerdown=event=>{surface.setPointerCapture(event.pointerId);drag(event);};
 surface.onpointermove=event=>{if(surface.hasPointerCapture(event.pointerId))drag(event);};
 const paletteButtons=[
  ["Favorite colors","Add favorite","Remove favorite"],
  ["Saved project palette","Add to project palette","Remove from project palette"]
 ].map(([group,add,remove])=>[button(add,()=>{
  togglePalette(group,color);renderPalettes();render();
 }),group,add,remove]);
 button("Copy HEX",async()=>{try{await navigator.clipboard.writeText(color);}catch{inputs.HEX.select();}});
 button("Paste color",async()=>{try{const value=(await navigator.clipboard.readText()).trim();if(dialog.open&&/^#[0-9a-f]{6}$/i.test(value))setHex(value);}catch{inputs.HEX.focus();}});
 if("EyeDropper" in window)button("Eyedropper",async()=>{try{const result=await new EyeDropper().open();if(dialog.open)setHex(result.sRGBHex);}catch{}});
 button("Reset color",()=>setHex(original));
 function apply(){
  if(!controls.reportValidity())return;
  preview(null);commit(color);dialog.close();
 }
 button("UI editor Cancel",()=>{preview(null);dialog.close();});
 button("Apply color",apply,true);
 controls.onsubmit=event=>{event.preventDefault();apply();};
 function dismiss(){
  if(dialog.open){preview(null);dialog.close();}
 }
 dialog.addEventListener("cancel",()=>preview(null));
 dialog.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&dialog.classList.contains("is-floating")){
   event.preventDefault();event.stopPropagation();dismiss();
  }
 });
 document.addEventListener("pointerdown",event=>{
  if(dialog.open&&dialog.classList.contains("is-floating")&&!dialog.contains(event.target))dismiss();
 },true);
 controls.append(title,surface,hue,comparison,fields,swatchGroups,actions);dialog.append(controls);
 return {dialog,dismiss,open(value){
  const anchor=document.activeElement?.getBoundingClientRect();
  original=value;dialog.returnValue="";renderPalettes();setHex(value);
  const floating=matchMedia("(min-width: 900px) and (pointer: fine)").matches;
  dialog.classList.toggle("is-floating",floating);
  if(!floating){dialog.showModal();return;}
  dialog.show();
  const box=dialog.getBoundingClientRect();
  const left=anchor?Math.min(innerWidth-box.width-12,anchor.left-box.width-12):innerWidth-box.width-12;
  dialog.style.setProperty("--picker-x",Math.max(10,left)+"px");
  dialog.style.setProperty("--picker-y",Math.max(10,Math.min(innerHeight-box.height-10,anchor?.top??10))+"px");
 }};
}
