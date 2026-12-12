import {animationFields,animationProperties,normalizeAnimations} from "./studio-editor-animation.mjs?v=1";

export function createTimeline({tr,action,control,getClips,getNodes,commit,preview}){
 const dialog=document.createElement("dialog");
 dialog.className="rp-color-dialog ui-editor-timeline";
 dialog.setAttribute("aria-label",tr("Animation Editor"));
 const title=document.createElement("h2");title.textContent=tr("Animation Editor");
 const group=()=>{const div=document.createElement("div");div.className="ui-timeline-controls";return div;};
 const library=group(),metadata=group(),transport=group(),trackControls=group();
 const [searchLabel,search]=control("animation-search","Search animations","search");
 const [clipLabel,clips]=control("animation-clip","Animation Library","select");
 const [nameLabel,name]=control("animation-name","Name","text");name.maxLength=80;
 const [folderLabel,folder]=control("animation-group","Animation group","text");folder.maxLength=80;
 const [durationLabel,duration]=control("animation-duration","Duration (ms)","number");
 Object.assign(duration,{min:1,max:120000,step:1});
 const [targetLabel,target]=control("animation-target","Object","select");
 const [propertyLabel,property]=control("animation-property","Property","select");
 const [timeLabel,time]=control("animation-time","Playhead (ms)","number");
 Object.assign(time,{min:0,step:1,value:0});
 const [snapLabel,snap]=control("animation-snap","Snap (ms)","number");
 Object.assign(snap,{min:1,max:1000,step:1,value:10});
 const [speedLabel,speed]=control("animation-speed","Playback speed","select",["0.5","1","2"]);speed.value="1";
 const [zoomLabel,zoom]=control("animation-zoom","Timeline zoom","select",["1","2","4"]);zoom.value="1";
 const [loopLabel,loop]=control("animation-loop","Loop","checkbox");
 const [reverseLabel,reverse]=control("animation-reverse","Reverse","checkbox");
 const timeline=document.createElement("div");timeline.className="ui-timeline-tracks";
 const scrub=document.createElement("input");scrub.type="range";scrub.min=0;scrub.step=1;
 scrub.setAttribute("aria-label",tr("Playhead (ms)"));
 const feedback=document.createElement("p");feedback.setAttribute("role","status");
 let selectedId="",selectedKey=null,cursor=0,frame=0,last=null;
 const selectedClip=()=>getClips().find(item=>item.id===selectedId);
 const update=(patch)=>{
  const next=structuredClone(getClips());
  patch(next,next.find(item=>item.id===selectedId));
  const valid=normalizeAnimations(next,getNodes());
  if(!valid){feedback.textContent=tr("Check animation values and limits.");return;}
  feedback.textContent="";commit(valid);refresh();seek(cursor,false);
 };
 function seek(value,show=true){
  const clip=selectedClip();
  cursor=clip?Math.round(Math.max(0,Math.min(clip.duration,Number(value)||0))):0;
  scrub.value=time.value=cursor;
  if(show&&clip)preview(clip,cursor);
 }
 function pause(){cancelAnimationFrame(frame);frame=0;last=null;}
 function stop(){pause();seek(0,false);preview(null,0);}
 function play(){
  const clip=selectedClip();if(!clip||frame)return;
  const backwards=reverse.checked;
  if(backwards?cursor<=0:cursor>=clip.duration)seek(backwards?clip.duration:0);
  let position=cursor;
  function tick(now){
   const current=selectedClip();
   if(!dialog.open||current?.id!==clip.id){stop();return;}
   if(last!==null)position+=(now-last)*Number(speed.value)*(backwards?-1:1);
   last=now;
   if(position<0||position>current.duration){
    if(!loop.checked){seek(backwards?0:current.duration);pause();return;}
    position=((position%current.duration)+current.duration)%current.duration;
   }
   seek(position);frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }
 function refreshProperties(){
  const node=getNodes().find(item=>item.id===Number(target.value)),previous=property.value;
  property.replaceChildren(...Object.keys(animationProperties).filter(key=>animationFields(node,key)).map(key=>new Option(key,key)));
  if([...property.options].some(option=>option.value===previous))property.value=previous;
 }
 function refresh(){
  const all=getClips(),clip=selectedClip();
  const query=search.value.trim().toLocaleLowerCase();
  clips.replaceChildren(new Option(tr("Select animation"),""),...all.filter(item=>item.id===selectedId||
   (item.name+" "+item.group).toLocaleLowerCase().includes(query)).map(item=>new Option(item.group?item.group+" / "+item.name:item.name,item.id)));
  clips.value=selectedId;
  metadata.hidden=transport.hidden=trackControls.hidden=scrub.hidden=!clip;
  timeline.replaceChildren();
  if(!clip)return;
  name.value=clip.name;folder.value=clip.group;duration.value=clip.duration;time.max=scrub.max=clip.duration;
  const oldTarget=target.value;
  target.replaceChildren(...getNodes().filter(node=>animationFields(node,"Position")).map(node=>new Option(node.name+" · #"+node.id,node.id)));
  if([...target.options].some(option=>option.value===oldTarget))target.value=oldTarget;
  refreshProperties();seek(cursor,false);
  for(const track of clip.tracks){
   const node=getNodes().find(item=>item.id===track.target);
   if(!node)continue;
   const row=document.createElement("div");row.className="ui-timeline-track";row.style.minWidth=(380*Number(zoom.value))+"px";
   const label=document.createElement("strong");label.textContent=node.name+" · "+track.property;
   const lane=document.createElement("div");lane.className="ui-timeline-lane";
   for(const key of track.keys){
    const button=document.createElement("button");button.type="button";button.textContent="◆";
    button.style.left=(key.time/clip.duration*100)+"%";
    button.title=track.property+" · "+key.time+" ms";
    button.setAttribute("aria-label",button.title);
    button.setAttribute("aria-pressed",String(selectedKey?.target===track.target&&selectedKey.property===track.property&&selectedKey.time===key.time));
    button.onclick=()=>{selectedKey={target:track.target,property:track.property,time:key.time};pause();seek(key.time);refresh();};
    lane.append(button);
   }
   row.append(label,lane);timeline.append(row);
  }
  if(!selectedKey)return;
  const track=clip.tracks.find(item=>item.target===selectedKey.target&&item.property===selectedKey.property);
  const key=track?.keys.find(item=>item.time===selectedKey.time);
  if(!key){selectedKey=null;return;}
  const editing=group(),[keyLabel,keyTime]=control("key-time","Keyframe time (ms)","number");
  keyTime.value=key.time;keyTime.min=0;keyTime.max=clip.duration;
  const fields=animationFields(getNodes().find(item=>item.id===track.target),track.property);
  const values=key.values.map((value,i)=>{
   const [label,input]=control("key-value-"+i,fields[i],typeof value==="number"?"number":"color");
   input.value=value;input.step="any";editing.append(label);return input;
  });
  const edit=(remove=false)=>{
   const nextTime=keyTime.valueAsNumber;
   if(!remove&&!Number.isInteger(nextTime)){feedback.textContent=tr("Check animation values and limits.");return;}
   update((_,current)=>{
    const trackIndex=current.tracks.findIndex(item=>item.target===track.target&&item.property===track.property);
    const frames=current.tracks[trackIndex].keys.filter(item=>item.time!==key.time);
    if(!remove)frames.push({time:nextTime,values:values.map(input=>input.type==="number"?input.valueAsNumber:input.value)});
    if(frames.length)current.tracks[trackIndex].keys=frames.sort((a,b)=>a.time-b.time);
    else current.tracks.splice(trackIndex,1);
   });
  };
  editing.append(keyLabel,action("Save keyframe","Check",()=>edit()),action("Delete keyframe","Trash",()=>edit(true)));
  timeline.append(editing);
 }
 function choose(id){stop();selectedId=id;selectedKey=null;refresh();}
 search.oninput=refresh;zoom.onchange=refresh;clips.onchange=()=>choose(clips.value);target.onchange=refreshProperties;
 time.onchange=()=>{pause();seek(time.value);};scrub.oninput=()=>{pause();seek(scrub.value);};
 name.onchange=()=>update((_,clip)=>{clip.name=name.value.trim();});
 folder.onchange=()=>update((_,clip)=>{clip.group=folder.value.trim();});
 duration.onchange=()=>update((_,clip)=>{clip.duration=duration.valueAsNumber;});
 library.append(searchLabel,clipLabel,action("New animation","Plus",()=>{
  const id=crypto.randomUUID();update(list=>list.push({id,name:tr("New animation"),group:"",duration:1000,tracks:[]}));
  if(getClips().some(item=>item.id===id))choose(id);
 }));
 metadata.append(nameLabel,folderLabel,durationLabel,action("Duplicate animation","Copy",()=>{
  const id=crypto.randomUUID();update((list,clip)=>list.push({...structuredClone(clip),id}));
  if(getClips().some(item=>item.id===id))choose(id);
 }),action("Delete animation","Trash",()=>{const id=selectedId;choose("");update(list=>list.splice(list.findIndex(item=>item.id===id),1));}));
 transport.append(action("Start of animation","ArrowLeft",()=>{pause();seek(0);}),action("End of animation","ArrowRight",()=>{pause();seek(selectedClip().duration);}),action("Play","EditorMove",play),action("Pause","Minus",pause),action("Stop","Close",stop),timeLabel,speedLabel,loopLabel,reverseLabel,zoomLabel);
 trackControls.append(targetLabel,propertyLabel,snapLabel,action("Record keyframe","Plus",()=>{
  const clip=selectedClip(),node=getNodes().find(item=>item.id===Number(target.value)),key=property.value;
  const fields=animationFields(node,key);if(!fields)return;
  const unit=Math.max(1,Math.min(1000,snap.valueAsNumber||1));
  const recordedTime=Math.min(clip.duration,Math.round(cursor/unit)*unit);
  update((_,current)=>{
   let track=current.tracks.find(item=>item.target===node.id&&item.property===key);
   if(!track){track={target:node.id,property:key,keys:[]};current.tracks.push(track);}
   track.keys=track.keys.filter(item=>item.time!==recordedTime);
   track.keys.push({time:recordedTime,values:fields.map(field=>node[field])});
   track.keys.sort((a,b)=>a.time-b.time);
  });
 }));
 dialog.append(title,library,metadata,transport,scrub,trackControls,timeline,feedback);
 dialog.addEventListener("close",stop);
 return {dialog,refresh,stop};
}
