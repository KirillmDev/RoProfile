export function moveWidget(items,from,to){
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=items.length||to>=items.length||from===to)return items.slice();
 const next=items.slice();next.splice(to,0,next.splice(from,1)[0]);return next;
}
export function attachWidgetDrag(handle,card,host,index,onMove){
 let drag=null,frame=0;
 function clear(){cancelAnimationFrame(frame);frame=0;host.querySelectorAll(".ws-drop-target").forEach(n=>n.classList.remove("ws-drop-target"));card.classList.remove("ws-dragging");drag=null}
 function target(){if(!drag)return;const cards=[...host.querySelectorAll(".ws-widget")];let best=index,dist=Infinity;for(const [i,n] of cards.entries()){const r=n.getBoundingClientRect(),dx=Math.max(r.left-drag.x,0,drag.x-r.right),dy=Math.max(r.top-drag.y,0,drag.y-r.bottom),d=dx*dx+dy*dy;if(d<dist){best=i;dist=d}}drag.to=best;cards.forEach((n,i)=>n.classList.toggle("ws-drop-target",i===best&&best!==index))}
 function tick(){if(!drag?.active)return;const edge=76,y=drag.y,h=window.innerHeight;const speed=y<edge?-Math.min(18,(edge-y)/4):y>h-edge?Math.min(18,(y-h+edge)/4):0;if(speed)window.scrollBy(0,speed);target();frame=requestAnimationFrame(tick)}
 handle.addEventListener("pointerdown",e=>{if(!e.isPrimary||e.button!==0||drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,to:index,active:false};handle.setPointerCapture(e.pointerId)});
 handle.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;drag.x=e.clientX;drag.y=e.clientY;if(!drag.active&&Math.hypot(drag.x-drag.sx,drag.y-drag.sy)>=6){drag.active=true;card.classList.add("ws-dragging");frame=requestAnimationFrame(tick)}if(drag.active)target()});
 handle.addEventListener("pointerup",e=>{if(!drag||drag.id!==e.pointerId)return;drag.x=e.clientX;drag.y=e.clientY;target();const r=host.getBoundingClientRect(),inside=e.clientX>=r.left-24&&e.clientX<=r.right+24&&e.clientY>=r.top-24&&e.clientY<=r.bottom+24;const to=drag.to,commit=drag.active&&inside;clear();if(commit&&to!==index)onMove(index,to)});
 handle.addEventListener("pointercancel",clear);handle.addEventListener("lostpointercapture",clear);
 handle.addEventListener("keydown",e=>{if(e.key==="Escape"&&drag){clear();return}const delta=["ArrowUp","ArrowLeft"].includes(e.key)?-1:["ArrowDown","ArrowRight"].includes(e.key)?1:0;if(delta){e.preventDefault();onMove(index,index+delta)}});
}
