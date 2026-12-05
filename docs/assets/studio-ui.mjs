import {udim2,fromPixels,sequence,tweenInfo,styles,directions,uiFrame,gradient} from "./studio-ui-core.mjs?v=3";
export function mountUI(tool,{host,el,field,button,pair,actions,output,copy,download,say,tr}){
 const out=output(),preview=el("div",null,"st-ui-preview"),details=el("p",null,"st-help");let run=()=>{};
 function update(){try{out.textContent="";preview.replaceChildren();details.textContent="";run();say("")}catch(e){say(e.message,true)}}
 function n(label,value,min,max,step="any"){const [l,input]=field(label,"input",String(value));input.type="number";input.min=min;input.max=max;input.step=step;input.oninput=update;return [l,input]}
 function grid(spec){const inputs={},labels=[];for(const [k,label,v,min,max,step] of spec){const [l,input]=n(label,v,min,max,step);labels.push(l);inputs[k]=input}host.append(pair(...labels));return inputs}
 function vals(inputs){return Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value]))}
 function finish(){host.append(preview,details,actions(button("Copy Luau",()=>copy(out.textContent),true),button("Download",()=>download(out.textContent,tool+".luau"))),out);update()}
 function canvas(w,h){const shell=el("div",null,"st-ui-canvas");shell.style.aspectRatio=w+" / "+h;preview.append(shell);return shell}
 if(tool==="udim2"){
  const i=grid([["width","Parent width",800,1,4096,1],["height","Parent height",450,1,4096,1],["x","X scale",.5,-10,10],["ox","X offset",0,-10000,10000,1],["y","Y scale",.5,-10,10],["oy","Y offset",0,-10000,10000,1]]);
  host.append(actions(button("Convert resolved pixels to scale",()=>{const v=vals(i),r=udim2(v.x,v.ox,v.y,v.oy,v.width,v.height),s=fromPixels(r.x,r.y,v.width,v.height);i.x.value=s.x;i.y.value=s.y;i.ox.value=i.oy.value=0;update()})));
  run=()=>{const v=vals(i),r=udim2(v.x,v.ox,v.y,v.oy,v.width,v.height),c=canvas(v.width,v.height),dot=el("span",null,"st-ui-dot");dot.style.left=r.x/v.width*100+"%";dot.style.top=r.y/v.height*100+"%";c.append(dot);details.textContent=tr("Resolved pixels")+": "+r.x.toFixed(2)+" × "+r.y.toFixed(2);out.textContent=r.code};finish();return
 }
 if(["colorsequence","numbersequence","gradient"].includes(tool)){
  const numeric=tool==="numbersequence",isGradient=tool==="gradient";let rows=numeric?[{time:0,value:0,envelope:0},{time:1,value:1,envelope:0}]:[{time:0,value:"#7299ff"},{time:1,value:"#bc63ff"}];
  const list=el("div",null,"st-keypoints"),[rl,rotation]=n("Rotation",0,0,360);
  function renderRows(){list.replaceChildren();rows.forEach((row,index)=>{const item=el("div",null,"st-keypoint"),[tl,t]=n("Time",row.time,0,1),[vl,v]=field(numeric?"Value":"Color","input",row.value);if(numeric){v.type="number";v.step="any"}else{v.type="color"}t.oninput=()=>{row.time=t.value;update()};v.oninput=()=>{row.value=v.value;update()};item.append(tl,vl);if(numeric){const [l,e]=n("Envelope",row.envelope,0,10000);e.oninput=()=>{row.envelope=e.value;update()};item.append(l)}const remove=button("Remove",()=>{rows.splice(index,1);renderRows();update()});remove.disabled=rows.length<=2;item.append(remove);list.append(item)});add.disabled=rows.length>=20}
  const add=button("Add keypoint",()=>{const times=rows.map(r=>Number(r.time)).filter(Number.isFinite).sort((a,b)=>a-b);let gap=0,t=.5;for(let i=1;i<times.length;i++)if(times[i]-times[i-1]>gap){gap=times[i]-times[i-1];t=(times[i]+times[i-1])/2}rows.push(numeric?{time:t,value:.5,envelope:0}:{time:t,value:"#ffffff"});renderRows();update()});
  host.append(el("p",tr("Keypoints must start at 0, end at 1 and have distinct times."),"st-help"),list,actions(add));if(isGradient)host.append(rl);
  run=()=>{const r=isGradient?gradient(rows,rotation.value):sequence(rows,numeric?"number":"color");out.textContent=r.code;if(numeric){const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 400 160");svg.setAttribute("role","img");svg.setAttribute("aria-label",tr("Number sequence preview"));const min=Math.min(...r.points.map(p=>p.value-p.envelope)),max=Math.max(...r.points.map(p=>p.value+p.envelope)),span=max-min||1,y=v=>140-(v-min)/span*120,x=t=>20+t*360;const poly=(pts,fill,stroke)=>{const p=document.createElementNS(svg.namespaceURI,"polygon");p.setAttribute("points",pts.map(v=>v.join(",")).join(" "));p.setAttribute("fill",fill);p.setAttribute("stroke",stroke);svg.append(p)};poly([...r.points.map(p=>[x(p.time),y(p.value+p.envelope)]),...r.points.slice().reverse().map(p=>[x(p.time),y(p.value-p.envelope)])],"#7299ff33","none");const line=document.createElementNS(svg.namespaceURI,"polyline");line.setAttribute("points",r.points.map(p=>x(p.time)+","+y(p.value)).join(" "));line.setAttribute("fill","none");line.setAttribute("stroke","#7299ff");line.setAttribute("stroke-width","3");svg.append(line);preview.append(svg);details.textContent=tr("Preview shows the center line and envelope bounds.")}else{const bar=el("div",null,"st-gradient-bar");bar.style.background="linear-gradient("+(90+(r.rotation||0))+"deg,"+r.points.map(p=>p.color.hex+" "+p.time*100+"%").join(",")+")";preview.append(bar);details.textContent=tr("Browser preview is approximate.")}};
  renderRows();finish();return
 }
 if(tool==="tweeninfo"){
  const i=grid([["time","Duration (seconds)",.5,0,120],["repeat","Repeat count (-1 = infinite)",0,-1,1000,1],["delay","Delay (seconds)",0,0,120]]);
  const [sl,style]=field("Easing style","select","Quad",styles.map(x=>[x,x])),[dl,direction]=field("Easing direction","select","Out",directions.map(x=>[x,x])),[rl,reverse]=field("Reverses","select","false",[["false","No"],["true","Yes"]]);style.onchange=direction.onchange=reverse.onchange=update;host.append(pair(sl,dl,rl));run=()=>{out.textContent=tweenInfo(i.time.value,style.value,direction.value,i.repeat.value,reverse.value==="true",i.delay.value);details.textContent=tr("Use the generated TweenInfo with TweenService:Create().")};finish();return
 }
 if(tool==="uipreview"){
 const i=grid([["width","Parent width",800,1,4096,1],["height","Parent height",450,1,4096,1],["x","X scale",.5,-10,10],["ox","X offset",0,-10000,10000,1],["y","Y scale",.5,-10,10],["oy","Y offset",0,-10000,10000,1],["sx","Width scale",.4,-10,10],["sw","Width offset",0,-10000,10000,1],["sy","Height scale",.25,-10,10],["sh","Height offset",0,-10000,10000,1],["ax","Anchor X",.5,0,1],["ay","Anchor Y",.5,0,1],["radius","Corner radius",12,0,1000,1],["textSize","Text size",18,1,100,1]]);
 const editorLink=el("a",tr("Launch UI Editor"),"button button-outline");
 const language=document.documentElement.lang;
 editorLink.href=(language==="en"?"":"/"+language)+"/studio/ui-editor/?workspace=1";
 host.append(actions(editorLink));
 const [cl,color]=field("Background color","input","#597fdf"),[tl,text]=field("Label text","input","Hello Roblox");color.type="color";text.maxLength=120;color.oninput=text.oninput=update;host.append(pair(cl,tl));run=()=>{
  const r=uiFrame({...vals(i),color:color.value,text:text.value}),c=canvas(r.w,r.h),frame=el("div",r.text,"st-ui-frame");
  c.classList.add("st-ui-label-canvas");
  c.style.width="min(calc(100% - 2px), "+(440*r.w/r.h)+"px)";
  frame.style.left=r.x/r.w*100+"%";
  frame.style.top=r.y/r.h*100+"%";
  frame.style.width=r.width/r.w*100+"%";
  frame.style.height=r.height/r.h*100+"%";
  frame.style.background=r.color;
  frame.style.fontSize=r.textSize/r.w*100+"cqw";
  // Scale both axes from the same preview width to preserve circular corners.
  frame.style.borderRadius=r.radius/r.w*100+"cqw";
  c.append(frame);
  out.textContent=r.code;
  details.textContent=tr("Paste the export into a LocalScript in StarterGui, then press Play in Roblox Studio.");
 };finish();return
 }
}
