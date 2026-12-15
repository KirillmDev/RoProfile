import {normalizeAnimations} from "./studio-editor-animation.mjs?v=2";
import {reconcileLogic,validateLogic} from "./studio-editor-logic.mjs?v=1";

export function copyLinkedEditorData({source,ids,destination,nodes,sameProject,newId=()=>crypto.randomUUID()}){
 const animationIds=new Map(),procedureIds=new Map();
 const animations=[...destination.animations];
 for(const clip of source.animations){
  const tracks=clip.tracks.filter(track=>ids.has(track.target)).map(track=>({...structuredClone(track),target:ids.get(track.target)}));
  if(!tracks.length)continue;
  const id=newId();animationIds.set(clip.id,id);
  animations.push({...clip,id,tracks});
 }
 const candidates=source.procedures.filter(proc=>proc.owner?ids.has(proc.owner):
  ids.has(proc.event.target)||animationIds.has(proc.event.animation));
 for(const proc of candidates)procedureIds.set(proc.id,newId());
 const remap=(object,key,map)=>{
  if(object[key]!==undefined)object[key]=map.get(object[key])??(sameProject?object[key]:null);
 };
 function expression(expr){
  if(!expr||typeof expr!=="object")return;
  if(expr.kind==="property")remap(expr,"target",ids);
  if(expr.kind==="not")expression(expr.value);
  else if(expr.kind!=="literal"){expression(expr.left);expression(expr.right);}
 }
 function block(item){
  item.id=newId();
  remap(item,"target",ids);remap(item,"animation",animationIds);remap(item,"procedure",procedureIds);
  expression(item.value);expression(item.test);
  for(const branch of [item.then,item.else,item.body])branch?.forEach(block);
 }
 const copies=candidates.map(original=>{
  const proc=structuredClone(original);proc.id=procedureIds.get(proc.id);
  remap(proc,"owner",ids);remap(proc.event,"target",ids);remap(proc.event,"animation",animationIds);
  proc.blocks.forEach(block);return proc;
 });
 const combined=[...destination.procedures,...copies];
 const procedures=sameProject?combined:reconcileLogic(combined,nodes,animations);
 if(!normalizeAnimations(animations,nodes)||!validateLogic(procedures,nodes,animations))return null;
 return {animations,procedures,omitted:combined.length-procedures.length};
}
