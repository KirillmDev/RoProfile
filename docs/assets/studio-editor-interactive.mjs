import {bounds} from "./studio-editor-core.mjs?v=24";
import {runLogic} from "./studio-editor-logic.mjs?v=1";
import {animationClock,animationFields,sampleAnimation} from "./studio-editor-animation.mjs?v=2";

export function createInteractivePreview({nodes,procedures,animations,redraw,now=()=>performance.now()}){
 const controller=new AbortController(),{signal}=controller;
 const base=new Map(nodes.map(node=>[node.id,node])),clips=new Map(animations.map(clip=>[clip.id,clip]));
 const patches=new Map(),playing=new Map(),variables=new Map();
 const enabled=procedures.filter(proc=>!proc.owner||base.get(proc.owner)?.props.Disabled!==true);
 let running=0,frame=0,events=0,epoch=0;
 const clipDelay=clip=>clip.timing?.delay??0;
 const read=(id,field)=>patches.get(id)?.[field]??base.get(id)?.[field];
 function write(id,field,value,notify=true){
  const previous=read(id,field);
  if(previous===value||typeof previous!==typeof value)return;
  if(typeof value==="string"&&(value.length>1000||field==="color"&&!/^#[\da-f]{6}$/i.test(value)))return;
  if(typeof value==="number"){
   if(!Number.isFinite(value))return;
   const range=bounds[field];
   if(range)value=Math.max(range[0],Math.min(range[1],value));
  }
  if(field==="text")value=value.slice(0,120);
  patches.set(id,{...patches.get(id),[field]:value});
  schedule();
  if(notify)emit("propertyChanged",id,field);
 }
 function sleep(ms){
  return new Promise(resolve=>{
   if(signal.aborted){resolve();return;}
   const done=()=>{clearTimeout(timer);signal.removeEventListener("abort",done);resolve();};
   const timer=setTimeout(done,ms);signal.addEventListener("abort",done,{once:true});
  });
 }
 function finish(id,finished){
  const state=playing.get(id);
  if(!state)return;
  playing.delete(id);state.done();
  if(finished)emit("animationCompleted",id);
 }
 function animate(command,id){
  const state=playing.get(id);
  if(command==="stop"){finish(id,false);return;}
  if(command==="pause"){if(state)state.paused=true;return;}
  if(state){
   if(command==="reverse"){
    const delay=clipDelay(state.clip);
    if(state.elapsed>=delay){
     const progress=state.elapsed-delay,duration=state.clip.duration;
     state.elapsed=delay+Math.floor(progress/duration)*duration+Math.min(duration-0.001,duration-progress%duration);
    }
    state.direction*=-1;
   }
   state.last=now();state.paused=false;schedule();return;
  }
  const clip=clips.get(id);if(!clip)return;
  let done;
  const completion=new Promise(resolve=>{done=resolve;});
  const direction=command==="reverse"?-1:1;
  playing.set(id,{clip,done,completion,direction,elapsed:0,last:now(),paused:false,
   initial:snapshot()});schedule();
 }
 const host={read,write,wait:sleep,animate,waitAnimation:id=>playing.get(id)?.completion};
 function emit(type,target,field){
  if(signal.aborted)return;
  if(now()-epoch>=1000){epoch=now();events=0;}
  for(const proc of enabled){
   const event=proc.event;
   if(event.type!==type||(event.animation??event.target)!==target||event.field!==field)continue;
   if(running>=32||events>=128)return;
   running++;events++;
   runLogic(enabled,proc.id,host,{signal,variables}).catch(()=>{}).finally(()=>running--);
  }
 }
 function schedule(){if(!frame&&!signal.aborted)frame=requestAnimationFrame(tick);}
 function tick(){
  frame=0;
  for(const [id,state] of playing){
   if(state.paused)continue;
   const time=now();
   state.elapsed+=time-state.last;state.last=time;
   if(state.elapsed<clipDelay(state.clip))continue;
   const pose=animationClock(state.clip,state.elapsed,state.direction===-1);
   const sampled=new Map(sampleAnimation(state.initial,state.clip,pose.time).map(node=>[node.id,node]));
   for(const track of state.clip.tracks){
    const node=sampled.get(track.target);
    const fields=animationFields(node,track.property)??[];
    if(node?.props){patches.set(track.target,{...patches.get(track.target),props:node.props});continue;}
    for(const field of fields)write(track.target,field,node[field],false);
   }
   if(pose.done)finish(id,true);
  }
  redraw();
  if([...playing.values()].some(state=>!state.paused))schedule();
 }
 function snapshot(){return nodes.map(node=>patches.has(node.id)?{...node,...patches.get(node.id)}:node);}
 return {emit,write,snapshot,dispose(){
  controller.abort();cancelAnimationFrame(frame);
  for(const id of playing.keys())finish(id,false);
 }};
}
