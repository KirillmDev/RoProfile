import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {makeNode,logicalNodeSize,screenGuiDefaults} from "../docs/assets/studio-editor-core.mjs";
import {parentSize,scaleNode} from "../docs/assets/studio-editor-projects.mjs";
import {exportRbxmx} from "../docs/assets/studio-editor-rbxmx.mjs";

const reference=[1280,720];
const source=[
 {...makeNode(1,"Frame",null),name:"Dashboard",x:1160,y:620,width:360,height:200,anchorX:1,anchorY:1,paddingLeft:12,paddingRight:12},
 {...makeNode(2,"TextLabel",1),name:"Header",x:0,y:16,width:336,height:48,text:"Responsive dashboard",textScaled:true,textConstraint:true,minText:10,maxText:26},
 {...makeNode(3,"TextButton",1),name:"Continue",x:316,y:174,width:148,height:40,anchorX:1,anchorY:1,text:"Continue",textScaled:true,textConstraint:true,minText:10,maxText:22}
];
const adapted=source.map(node=>scaleNode(node,parentSize(source,node.id,reference)));
function box(project,node,viewport){
 const [pw,ph]=parentSize(project,node.id,viewport);
 const [width,height]=logicalNodeSize(node,pw,ph);
 return [node.x+node.xScale*pw-node.anchorX*width,node.y+node.yScale*ph-node.anchorY*height,width,height];
}
for(const [index,node] of source.entries()){
 assert.ok(box(source,node,reference).every((value,i)=>Math.abs(value-box(adapted,adapted[index],reference)[i])<.001));
}
for(const viewport of [reference,[1920,1080],[768,1024],[844,390],[390,844]]){
 const inside=(project)=>{
  const [x,y,w,h]=box(project,project[0],viewport);
  return x>=0&&y>=0&&x+w<=viewport[0]&&y+h<=viewport[1];
 };
 assert.ok(inside(adapted));
 if(viewport[0]<reference[0])assert.ok(!inside(source));
 console.log(viewport.join("×"),"fixed:",inside(source),"adapted:",inside(adapted));
}
const screen={...screenGuiDefaults,IgnoreGuiInset:true,ClipToDeviceSafeArea:false,ScreenInsets:"None"};
for(const [name,project] of [["Offset",source],["Adapted",adapted]]){
 writeFileSync(new URL(`./fixtures/RoProfile-Responsive-${name}.rbxmx`,import.meta.url),exportRbxmx(project,screen));
}
