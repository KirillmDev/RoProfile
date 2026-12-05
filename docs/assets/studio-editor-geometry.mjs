import {clamp,logicalNodeSize} from "./studio-editor-core.mjs?v=11";

export function rotateVector([x,y],degrees){
 const angle=degrees*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
 return [x*cos-y*sin,x*sin+y*cos];
}

export function resizeGeometry(node,parent,[sideX,sideY],delta,snap){
 const [pw,ph]=parent,[width,height]=logicalNodeSize(node,pw,ph);
 const [dx,dy]=rotateVector(delta,-node.rotation);
 const next={width:node.width,height:node.height};
 if(sideX)next.width=clamp("width",snap(node.width+sideX*dx));
 if(sideY)next.height=clamp("height",snap(node.height+sideY*dy));
 const [newWidth,newHeight]=logicalNodeSize({...node,...next},pw,ph);
 const dw=newWidth-width,dh=newHeight-height;
 const [cx,cy]=rotateVector([sideX*dw/2,sideY*dh/2],node.rotation);
 return {...next,x:clamp("x",node.x+cx+(node.anchorX-.5)*dw),y:clamp("y",node.y+cy+(node.anchorY-.5)*dh)};
}

export function wrappedRotation(angle){
 return clamp("rotation",((angle+180)%360+360)%360-180);
}

export function nearestAlignment(start,size,delta,targets,threshold){
 let nearest=null;
 for(const edge of [start,start+size/2,start+size])for(const target of targets){
  const correction=target-edge-delta;
  if(Math.abs(correction)<=threshold&&(!nearest||Math.abs(correction)<Math.abs(nearest.correction)))nearest={target,correction};
 }
 return nearest;
}
