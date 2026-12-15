import {animationClock,animationFields,animationOptions,animationValues,animationEase,easingDirections,easingStyles,normalizeAnimations} from "./studio-editor-animation.mjs?v=3";

export function createTimeline({tr,action,control,getClips,getNodes,commit,preview,undo,redo,setDocked,selectObject}){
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
 const [delayLabel,delay]=control("animation-delay","Delay (ms)","number");
 Object.assign(delay,{min:0,max:30000,step:1});
 const [repeatLabel,repeats]=control("animation-repeats","Repeat count","number");
 Object.assign(repeats,{min:0,max:20,step:1});
 const [yoyoLabel,yoyo]=control("animation-yoyo","Reverse after each pass","checkbox");
 const [targetLabel,target]=control("animation-target","Object","select");
 const [propertyLabel,property]=control("animation-property","Property","select");
 const [timeLabel,time]=control("animation-time","Playhead (ms)","number");
 Object.assign(time,{min:0,step:1,value:0});
 const [snapLabel,snap]=control("animation-snap","Snap (ms)","number");
 Object.assign(snap,{min:1,max:1000,step:1,value:10});
 const [speedLabel,speed]=control("animation-speed","Playback speed","select",["0.5","1","2"]);speed.value="1";
 const [zoomLabel,zoom]=control("animation-zoom","Timeline zoom","select",["0.75","1","1.5","2","3","4"]);zoom.value="1";
 const [channelLabel,channel]=control("animation-channel","Value channel","select");channel.onchange=refresh;
 const [loopLabel,loop]=control("animation-loop","Loop","checkbox");
 const [reverseLabel,reverse]=control("animation-reverse","Reverse","checkbox");
 const timeline=document.createElement("div");timeline.className="ui-timeline-tracks";
 const [autoLabel,auto]=control("animation-auto-key","Auto Key","checkbox");
 auto.onchange=()=>scrubTo(cursor);
 const dock=action("Dock / float Timeline","Layers",()=>setDocked(!dialog.classList.contains("is-docked")));
 const ribbon=group();ribbon.classList.add("ui-timeline-ribbon");
 const settings=document.createElement("details"),settingsLabel=document.createElement("summary");
 settingsLabel.textContent=tr("Animation settings");settings.append(settingsLabel,metadata);
 const frameMenu=document.createElement("div");frameMenu.className="ui-editor-context";frameMenu.setAttribute("popover","auto");
 const feedback=document.createElement("p");feedback.setAttribute("role","status");
 let selectedId="",selectedKey=null,cursor=0,frame=0,last=null;
 const selectedFrames=new Set();
 let clipboard=[],draggedFrame=null;
 let playback=null,graphMode=false;
 const collapsedTargets=new Set();
 const graphButton=action("Value Graph","Grid",()=>{
  graphMode=!graphMode;graphButton.setAttribute("aria-pressed",String(graphMode));refresh();
 });
 const percent=(time,clip)=>time/clip.duration*100;
 const timeAt=(event,lane,clip)=>{
  const box=lane.getBoundingClientRect();
  return Math.max(0,Math.min(clip.duration,(event.clientX-box.left)/box.width*clip.duration));
 };
 function moveToKey(step){
  const times=[...new Set(keyframes().map(({key})=>key.time))].sort((a,b)=>a-b);
  const next=step>0?times.find(time=>time>cursor):times.findLast(time=>time<cursor);
  if(next!==undefined)scrubTo(next);
 }
 function renderGraph(clip){
  const track=clip.tracks.find(t=>t.target===Number(target.value)&&t.property===property.value);
  const fields=animationFields(getNodes().find(node=>node.id===Number(target.value)),property.value);
  const previous=channel.value;
  channel.replaceChildren(...(track?.keys[0]?.values??[]).flatMap((value,i)=>typeof value==="number"?[new Option(fields[i],i)]:[]));
  if([...channel.options].some(option=>option.value===previous))channel.value=previous;
  if(!channel.options.length||!track)return;
  const index=Number(channel.value),keys=track.keys;
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 720 210");
  svg.classList.add("ui-timeline-graph");svg.style.minWidth=380*Number(zoom.value)+"px";
  const values=keys.map(key=>key.values[index]);
  const min=Math.min(...values),max=Math.max(...values);
  const x=time=>72+percent(time,clip)*6.2,y=value=>max===min?99:172-(value-min)/(max-min)*142;
  function shape(tag,attrs,label){
   const el=document.createElementNS(svg.namespaceURI,tag);
   for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
   el.textContent=label??"";svg.append(el);return el;
  }
  for(let i=0;i<=4;i++){
   const instant=clip.duration*i/4,level=min+(max-min)*i/4;
   shape("line",{x1:x(instant),x2:x(instant),y1:26,y2:172,class:"graph-grid"});
   shape("text",{x:x(instant),y:195,"text-anchor":"middle"},(instant/1000).toLocaleString()+" s");
   if(max!==min||i===0){
    shape("line",{x1:72,x2:692,y1:y(level),y2:y(level),class:"graph-grid"});
    shape("text",{x:3,y:y(level)+4},Number(level.toPrecision(4)).toLocaleString());
   }
  }
  function pick(key){
   selectObject(track.target);selectedFrames.clear();selectedFrames.add(frameId(track,key.time));
   selectedKey={target:track.target,property:track.property,time:key.time};scrubTo(key.time);refresh();
  }
  for(let i=1;i<keys.length;i++){
   const start=keys[i-1],end=keys[i];
   const points=Array.from({length:33},(_,j)=>{
    const t=j/32,alpha=animationEase(t,end.style,end.direction);
    return x(start.time+(end.time-start.time)*t)+","+y(start.values[index]+(end.values[index]-start.values[index])*alpha);
   }).join(" ");
   const segment=shape("polyline",{points,class:"graph-segment",tabindex:0,"aria-label":end.time+" ms"});
   segment.onclick=()=>pick(end);segment.onkeydown=event=>{if(event.key==="Enter")pick(end);};
  }
  const marker=shape("line",{x1:x(cursor),x2:x(cursor),y1:26,y2:172,class:"graph-playhead"});
  marker.dataset.graphPlayhead="";
  for(const key of keys){
   const point=shape("circle",{cx:x(key.time),cy:y(key.values[index]),r:6,tabindex:0,class:"graph-key","aria-pressed":String(selectedFrames.has(frameId(track,key.time)))});
   point.onclick=()=>pick(key);point.onkeydown=event=>{if(event.key==="Enter")pick(key);};
  }
  timeline.append(svg);
 }

 const frameId=(track,time)=>track.target+":"+track.property+":"+time;
 const keyframes=()=>selectedClip()?.tracks.flatMap(track=>track.keys.map(key=>({track,key})))??[];
 function copyFrames(){
  const picked=keyframes().filter(({track,key})=>selectedFrames.has(frameId(track,key.time)));
  if(!picked.length)return;
  const start=Math.min(...picked.map(({key})=>key.time));
  clipboard=picked.map(({track,key})=>({target:track.target,property:track.property,offset:key.time-start,frame:structuredClone(key)}));
 }
 function pasteFrames(){
  if(!clipboard.length||!selectedClip())return;
  const targets=new Map(getNodes().map(node=>[node.id,node]));
  update((_,clip)=>{
   for(const item of clipboard){
    const time=cursor+item.offset;
    if(time>clip.duration||!animationFields(targets.get(item.target),item.property))continue;
    let track=clip.tracks.find(track=>track.target===item.target&&track.property===item.property);
    if(!track){track={target:item.target,property:item.property,keys:[]};clip.tracks.push(track);}
    track.keys=track.keys.filter(key=>key.time!==time);
    track.keys.push({...structuredClone(item.frame),time});
    track.keys.sort((a,b)=>a.time-b.time);
   }
  });
 }
 function deleteFrames(){
  if(!selectedFrames.size||!selectedClip())return;
  update((_,clip)=>{
   for(const track of clip.tracks)track.keys=track.keys.filter(key=>!selectedFrames.has(frameId(track,key.time)));
   clip.tracks=clip.tracks.filter(track=>track.keys.length);
  });
  selectedFrames.clear();selectedKey=null;refresh();
 }
 const selectedClip=()=>getClips().find(item=>item.id===selectedId);
 const update=(patch)=>{
  const next=structuredClone(getClips());
  patch(next,next.find(item=>item.id===selectedId));
  const valid=normalizeAnimations(next,getNodes());
  if(!valid){feedback.textContent=tr("Check animation values and limits.");return false;}
  feedback.textContent="";playback=null;pause();commit(valid);refresh();seek(cursor,auto.checked);return true;
 };
 function seek(value,show=true){
  const clip=selectedClip();
  cursor=clip?Math.round(Math.max(0,Math.min(clip.duration,Number(value)||0))):0;
  time.value=cursor;
  timeline.style.setProperty("--playhead",clip?percent(cursor,clip)+"%":"0%");
  const graphPlayhead=timeline.querySelector("[data-graph-playhead]");
  if(graphPlayhead&&clip)for(const name of ["x1","x2"])graphPlayhead.setAttribute(name,72+percent(cursor,clip)*6.2);
  if(show&&clip)preview(clip,cursor);
 }
 function pause(){cancelAnimationFrame(frame);frame=0;last=null;}
 function scrubTo(value){pause();playback=null;seek(value);}
 function stop(){pause();playback=null;seek(0,false);preview(null,0);}
 function play(){
  const clip=selectedClip();if(!clip||frame)return;
  const backwards=reverse.checked;
  if(playback?.id!==clip.id||playback.reverse!==backwards){
   if(backwards?cursor<=0:cursor>=clip.duration)seek(backwards?clip.duration:0,false);
   playback={id:clip.id,reverse:backwards,position:cursor===0&&backwards?0:backwards?clip.duration-cursor:cursor};
  }
  feedback.textContent="";
  function tick(now){
   const current=selectedClip();
   if(!dialog.open||current?.id!==clip.id){stop();return;}
   if(last!==null)playback.position+=(now-last)*Number(speed.value);
   last=now;
   const pose=animationClock(current,playback.position,backwards);
   if(playback.position>=(current.timing?.delay??0))seek(pose.time);
   if(pose.done){
    if(!loop.checked){pause();playback=null;feedback.textContent=tr("Animation completed.");return;}
    playback.position=0;
   }
   frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }
 function refreshProperties(){
  const node=getNodes().find(item=>item.id===Number(target.value)),previous=property.value;
  property.replaceChildren(...animationOptions(node).map(key=>new Option(key,key)));
  if([...property.options].some(option=>option.value===previous))property.value=previous;
 }
 function refresh(){
  const all=getClips(),clip=selectedClip();
  const query=search.value.trim().toLocaleLowerCase();
  clips.replaceChildren(new Option(tr("Select animation"),""),...all.filter(item=>item.id===selectedId||
   (item.name+" "+item.group).toLocaleLowerCase().includes(query)).map(item=>new Option(item.group?item.group+" / "+item.name:item.name,item.id)));
  clips.value=selectedId;
  metadata.hidden=transport.hidden=trackControls.hidden=settings.hidden=!clip;
  channelLabel.hidden=!graphMode;
  timeline.replaceChildren();
  if(!clip)return;
  name.value=clip.name;folder.value=clip.group;duration.value=clip.duration;
  delay.value=clip.timing?.delay??0;repeats.value=clip.timing?.repeats??0;yoyo.checked=clip.timing?.yoyo??false;time.max=clip.duration;
  const oldTarget=target.value;
  target.replaceChildren(...getNodes().filter(node=>animationOptions(node).length).map(node=>new Option(node.name+" · #"+node.id,node.id)));
  if([...target.options].some(option=>option.value===oldTarget))target.value=oldTarget;
  refreshProperties();seek(cursor,false);
  const ruler=document.createElement("div");ruler.className="ui-timeline-ruler ui-timeline-track";
  const rulerLabel=document.createElement("strong");rulerLabel.textContent=tr("Tracks");
  const ticks=document.createElement("div");ticks.className="ui-timeline-ticks";
  ruler.append(rulerLabel,ticks);
  ruler.style.minWidth=(380*Number(zoom.value))+"px";
  for(let i=0;i<=4;i++){const tick=document.createElement("span");tick.textContent=(clip.duration*i/4000).toLocaleString()+" s";ticks.append(tick);}
  ticks.addEventListener("pointerdown",event=>{
   if(event.button!==0)return;
   ticks.setPointerCapture(event.pointerId);scrubTo(timeAt(event,ticks,clip));
  });
  ticks.addEventListener("pointermove",event=>{
   if(ticks.hasPointerCapture(event.pointerId))scrubTo(timeAt(event,ticks,clip));
  });
  timeline.append(ruler);
  const seenTargets=new Set();
  for(const track of graphMode?[]:clip.tracks){
   const node=getNodes().find(item=>item.id===track.target);
   if(!node)continue;
   if(!seenTargets.has(node.id)){
    seenTargets.add(node.id);
    const heading=action(node.name,collapsedTargets.has(node.id)?"ChevronDown":"ChevronUp",()=>{
     if(!collapsedTargets.delete(node.id))collapsedTargets.add(node.id);
     selectObject(node.id);refresh();
    });
    heading.classList.add("ui-timeline-object");heading.setAttribute("aria-expanded",String(!collapsedTargets.has(node.id)));
    timeline.append(heading);
   }
   if(collapsedTargets.has(node.id))continue;
   const row=document.createElement("div");row.className="ui-timeline-track";row.style.minWidth=(380*Number(zoom.value))+"px";
   const label=action(node.name+" · "+track.property,"Layers",()=>selectObject(track.target));label.classList.add("ui-timeline-track-name");
   const lane=document.createElement("div");lane.className="ui-timeline-lane";
   lane.ondragover=event=>{
    if(draggedFrame?.target===track.target&&draggedFrame.property===track.property){
     event.preventDefault();event.dataTransfer.dropEffect="move";
    }
   };
   lane.ondrop=event=>{
    if(draggedFrame?.target!==track.target||draggedFrame.property!==track.property)return;
    event.preventDefault();
    const unit=Math.max(1,Math.min(1000,snap.valueAsNumber||1));
    const time=Math.max(0,Math.min(clip.duration,Math.round(timeAt(event,lane,clip)/unit)*unit));
    const oldTime=draggedFrame.time;
    draggedFrame=null;
    if(time===oldTime)return;
    const anchor=frameId(track,oldTime);
    const moving=selectedFrames.has(anchor)?selectedFrames:new Set([anchor]);
    const delta=time-oldTime;
    const moved=new Set();
    for(const item of clip.tracks){
     const occupied=new Set(item.keys.filter(key=>!moving.has(frameId(item,key.time))).map(key=>key.time));
     for(const key of item.keys)if(moving.has(frameId(item,key.time))){
      const next=key.time+delta;
      if(next<0||next>clip.duration||occupied.has(next)){
       feedback.textContent=tr("Keyframes must stay within the timeline and cannot overlap on a track.");return;
      }
      moved.add(frameId(item,next));
     }
    }
    if(!update((_,current)=>{
     for(const item of current.tracks){
      for(const key of item.keys)if(moving.has(frameId(item,key.time)))key.time+=delta;
      item.keys.sort((a,b)=>a.time-b.time);
     }
    }))return;
    selectedFrames.clear();moved.forEach(id=>selectedFrames.add(id));
    selectedKey={target:track.target,property:track.property,time};
    scrubTo(time);refresh();
   };
   for(const key of track.keys){
    const button=document.createElement("button");button.type="button";button.textContent="◆";
    button.style.left=percent(key.time,clip)+"%";
    button.title=track.property+" · "+key.time+" ms";
    button.setAttribute("aria-label",button.title);
    const id=frameId(track,key.time);
    button.setAttribute("aria-pressed",String(selectedFrames.has(id)));
    button.onclick=event=>{
     const wasSelected=selectedFrames.has(id);
     if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey)selectedFrames.clear();
     if((event.ctrlKey||event.metaKey)&&wasSelected)selectedFrames.delete(id);
     else selectedFrames.add(id);
     selectedKey=selectedFrames.has(id)?{target:track.target,property:track.property,time:key.time}:null;
     selectObject(track.target);target.value=track.target;refreshProperties();property.value=track.property;
     scrubTo(key.time);refresh();
     timeline.querySelector('[data-key="'+id+'"]')?.focus({preventScroll:true});
    };
    button.oncontextmenu=event=>{
     event.preventDefault();event.stopPropagation();
     if(!selectedFrames.has(id)){selectedFrames.clear();selectedFrames.add(id);}
     selectedKey={target:track.target,property:track.property,time:key.time};
     scrubTo(key.time);refresh();
     frameMenu.replaceChildren(
      action("Copy keyframes","Copy",()=>{frameMenu.hidePopover();copyFrames();}),
      action("Paste keyframes","Plus",()=>{frameMenu.hidePopover();pasteFrames();}),
      action("Duplicate keyframes","Copy",()=>{
       frameMenu.hidePopover();copyFrames();
       const next=cursor+(snap.valueAsNumber||1);
       if(clipboard.length&&next+Math.max(...clipboard.map(item=>item.offset))<=clip.duration){
        seek(next,false);pasteFrames();
       }

      }),
      action("Delete selected keyframes","Trash",()=>{frameMenu.hidePopover();deleteFrames();})
     );
     frameMenu.showPopover();
     frameMenu.style.left=Math.max(0,Math.min(event.clientX,innerWidth-frameMenu.offsetWidth))+"px";
     frameMenu.style.top=Math.max(0,Math.min(event.clientY,innerHeight-frameMenu.offsetHeight))+"px";
    };
    button.dataset.key=id;button.draggable=true;
    button.ondragstart=event=>{
     pause();draggedFrame={target:track.target,property:track.property,time:key.time};
     event.dataTransfer.effectAllowed="move";
     event.dataTransfer.setData("application/x-roprofile-keyframe",id);
    };
    button.ondragend=()=>{draggedFrame=null;};
    lane.append(button);
   }
   row.append(label,lane);timeline.append(row);
  }
  if(graphMode)renderGraph(clip);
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
  const [styleLabel,style]=control("key-style","Easing style","select",easingStyles);
  const [directionLabel,direction]=control("key-direction","Easing direction","select",easingDirections);
  style.value=key.style??"Linear";direction.value=key.direction??"In";
  editing.append(styleLabel,directionLabel);
  const edit=(remove=false)=>{
   const nextTime=keyTime.valueAsNumber;
   if(!remove&&(!Number.isInteger(nextTime)||nextTime<0||nextTime>clip.duration||track.keys.some(frame=>frame.time===nextTime&&frame!==key))){feedback.textContent=tr("Check animation values and limits.");return;}
   const saved=update((_,current)=>{
    const trackIndex=current.tracks.findIndex(item=>item.target===track.target&&item.property===track.property);
    const frames=current.tracks[trackIndex].keys.filter(item=>item.time!==key.time);
    if(!remove)frames.push({time:nextTime,style:style.value,direction:direction.value,values:values.map(input=>input.type==="number"?input.valueAsNumber:input.value)});
    if(frames.length)current.tracks[trackIndex].keys=frames.sort((a,b)=>a.time-b.time);
    else current.tracks.splice(trackIndex,1);
   });
   if(!saved)return;
   selectedFrames.delete(frameId(track,key.time));
   selectedKey=remove?null:{target:track.target,property:track.property,time:nextTime};
   if(!remove){selectedFrames.add(frameId(track,nextTime));scrubTo(nextTime);}
   refresh();
  };
  editing.append(keyLabel,action("Save keyframe","Check",()=>edit()),action("Delete keyframe","Trash",()=>edit(true)));
  timeline.append(editing);
 }
 function choose(id){stop();selectedId=id;selectedKey=null;selectedFrames.clear();refresh();if(id&&auto.checked)seek(0);else preview(null,0);}
 search.oninput=refresh;zoom.onchange=refresh;clips.onchange=()=>choose(clips.value);target.onchange=()=>{refreshProperties();if(graphMode)refresh();};property.onchange=()=>{if(graphMode)refresh();};
 time.onchange=()=>scrubTo(time.value);
 name.onchange=()=>update((_,clip)=>{clip.name=name.value.trim();});
 folder.onchange=()=>update((_,clip)=>{clip.group=folder.value.trim();});
 duration.onchange=()=>update((_,clip)=>{clip.duration=duration.valueAsNumber;});
 library.append(searchLabel,clipLabel,action("New animation","Plus",()=>{
  const id=crypto.randomUUID();update(list=>list.push({id,name:tr("New animation"),group:"",duration:1000,tracks:[]}));
  if(getClips().some(item=>item.id===id))choose(id);
 }));
 for(const control of [delay,repeats,yoyo])control.onchange=()=>update((_,clip)=>{
  clip.timing={delay:delay.valueAsNumber,repeats:repeats.valueAsNumber,yoyo:yoyo.checked};
 });
 metadata.append(nameLabel,folderLabel,durationLabel,delayLabel,repeatLabel,yoyoLabel,action("Duplicate animation","Copy",()=>{
  const id=crypto.randomUUID();update((list,clip)=>list.push({...structuredClone(clip),id}));
  if(getClips().some(item=>item.id===id))choose(id);
 }),action("Delete animation","Trash",()=>{const id=selectedId;choose("");update(list=>list.splice(list.findIndex(item=>item.id===id),1));}));
 transport.append(action("Start of animation","ArrowLeft",()=>scrubTo(0)),action("End of animation","ArrowRight",()=>scrubTo(selectedClip().duration)),action("Play","EditorMove",play),action("Pause","Minus",pause),action("Stop","Close",stop),timeLabel,speedLabel,loopLabel,reverseLabel,zoomLabel);
 trackControls.append(targetLabel,propertyLabel,snapLabel,action("Copy keyframes","Copy",copyFrames),action("Paste keyframes","Plus",pasteFrames),action("Delete selected keyframes","Trash",deleteFrames),action("Record keyframe","Plus",()=>{
  const clip=selectedClip(),node=getNodes().find(item=>item.id===Number(target.value)),key=property.value;
  const fields=animationFields(node,key);if(!fields)return;
  const unit=Math.max(1,Math.min(1000,snap.valueAsNumber||1));
  const recordedTime=Math.min(clip.duration,Math.round(cursor/unit)*unit);
  update((_,current)=>{
   let track=current.tracks.find(item=>item.target===node.id&&item.property===key);
   if(!track){track={target:node.id,property:key,keys:[]};current.tracks.push(track);}
   track.keys=track.keys.filter(item=>item.time!==recordedTime);
   track.keys.push({time:recordedTime,values:animationValues(node,key)});
   track.keys.sort((a,b)=>a.time-b.time);
  });
 }));
 transport.classList.add("ui-timeline-transport");
 const transportSymbols={"Start of animation":"|◀","End of animation":"▶|","Play":"▶","Pause":"Ⅱ","Stop":"■"};
 [...transport.querySelectorAll("button")].forEach((button,index)=>{
  const label=button.textContent.trim();
  button.title=label;button.setAttribute("aria-label",label);
  button.textContent=Object.values(transportSymbols)[index];
 });
 transport.prepend(autoLabel);
 for(const [label,icon,direction] of [["Previous keyframe","ArrowLeft",-1],["Next keyframe","ArrowRight",1]]){
  const button=action(label,icon,()=>moveToKey(direction));button.title=tr(label);button.setAttribute("aria-label",tr(label));
  for(const part of [...button.childNodes])if(part.nodeType===Node.TEXT_NODE)part.remove();
  transport.prepend(button);
 }
 library.append(dock);trackControls.prepend(graphButton,channelLabel);channelLabel.hidden=true;

 ribbon.append(library,transport,settings);
 dialog.append(title,ribbon,trackControls,timeline,feedback,frameMenu);
 timeline.addEventListener("wheel",event=>{
  if(!event.ctrlKey&&!event.metaKey)return;
  event.preventDefault();
  const index=Math.min(zoom.options.length-1,Math.max(0,zoom.selectedIndex+(event.deltaY<0?1:-1)));
  if(index===zoom.selectedIndex)return;
  const offset=event.clientX-timeline.getBoundingClientRect().left;
  const before=(timeline.scrollLeft+offset)/timeline.scrollWidth;
  zoom.selectedIndex=index;refresh();timeline.scrollLeft=before*timeline.scrollWidth-offset;
 },{passive:false});
 const marquee=document.createElement("div");marquee.className="ui-timeline-marquee";
 let box;
 timeline.addEventListener("pointerdown",event=>{
  if(event.button!==0||!event.target.closest(".ui-timeline-lane")||event.target.closest("button"))return;
  box={x:event.clientX,y:event.clientY,id:event.pointerId,extend:event.ctrlKey||event.metaKey||event.shiftKey};
  timeline.setPointerCapture(event.pointerId);
 });
 function marqueeBounds(event){return [Math.min(box.x,event.clientX),Math.min(box.y,event.clientY),Math.max(box.x,event.clientX),Math.max(box.y,event.clientY)];}
 timeline.addEventListener("pointermove",event=>{
  if(box?.id!==event.pointerId)return;
  const [x,y,right,bottom]=marqueeBounds(event);
  if(right-x+bottom-y<4)return;
  const origin=timeline.getBoundingClientRect();
  Object.assign(marquee.style,{left:x-origin.left+timeline.scrollLeft+"px",top:y-origin.top+timeline.scrollTop+"px",width:right-x+"px",height:bottom-y+"px"});
  if(!marquee.isConnected)timeline.append(marquee);
 });
 for(const type of ["pointerup","pointercancel","lostpointercapture"])timeline.addEventListener(type,event=>{
  if(box?.id!==event.pointerId)return;
  if(type==="pointerup"&&marquee.isConnected){
   const [left,top,right,bottom]=marqueeBounds(event);
   if(!box.extend)selectedFrames.clear();
   for(const point of timeline.querySelectorAll("[data-key]")){
    const rect=point.getBoundingClientRect(),x=(rect.left+rect.right)/2,y=(rect.top+rect.bottom)/2;
    if(x>=left&&x<=right&&y>=top&&y<=bottom)selectedFrames.add(point.dataset.key);
   }
   refresh();
  }
  marquee.remove();box=null;
 });

 function recordEdits(edits){
  if(!edits.length)return false;
  return update((_,clip)=>{
   const recordedTime=Math.min(clip.duration,Math.round(cursor/(snap.valueAsNumber||1))*(snap.valueAsNumber||1));
   for(const {node,key,values} of edits){
    let track=clip.tracks.find(item=>item.target===node.id&&item.property===key);
    if(!track){
     track={target:node.id,property:key,keys:recordedTime?[{time:0,values:animationValues(node,key)}]:[]};
     clip.tracks.push(track);
    }
    const existing=track.keys.find(frame=>frame.time===recordedTime);
    if(existing)existing.values=values;
    else track.keys.push({time:recordedTime,values});
    track.keys.sort((a,b)=>a.time-b.time);
   }
  });
 }
 function captureChanges(before,after){
  const originals=new Map(getNodes().map(node=>[node.id,node]));
  return recordEdits(after.flatMap((item,i)=>animationOptions(item).flatMap(key=>{
   const values=animationValues(item,key);
   const previous=animationValues(before[i],key);
   return values.some((value,j)=>typeof value==="number"?Math.abs(value-previous[j])>1e-8:value!==previous[j])?[{node:originals.get(item.id),key,values}]:[];
  })));
 }

 dialog.addEventListener("keydown",event=>{
  if(event.target.closest("input,textarea,select,[contenteditable]"))return;
  const key=event.key.toLowerCase(),command=event.ctrlKey||event.metaKey;
  const handler=command&&key==="c"?copyFrames:command&&key==="v"?pasteFrames:
   command&&key==="z"?(event.shiftKey?redo:undo):command&&key==="y"?redo:key==="delete"?deleteFrames:null;
  if(handler){event.preventDefault();event.stopPropagation();handler();}
 });
 dialog.addEventListener("close",stop);
 return {dialog,refresh,stop,captureChanges,recordEdits,
  get activeClip(){return dialog.open&&Boolean(selectedClip());},
  get autoKey(){return dialog.open&&auto.checked&&Boolean(selectedClip())&&!frame;},
  reveal(id){if(dialog.open&&[...target.options].some(option=>Number(option.value)===id)){target.value=id;refreshProperties();}},
  keyState(id,key){
   const track=selectedClip()?.tracks.find(track=>track.target===id&&track.property===key);
   return track?.keys.some(frame=>frame.time===cursor)?"key":track?"track":"available";
  }
 };
}
