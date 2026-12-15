import {makeNode} from "./studio-editor-core.mjs?v=24";

export function interactiveDemo(tr=key=>key){
 const nodes=[
  {...makeNode(1,"TextButton",null),name:"PlayButton",text:tr("Open menu"),x:40,y:40,width:180,height:54},
  {...makeNode(2,"Frame",null),name:"MainMenu",x:40,y:110,width:320,height:210,visible:false},
  {...makeNode(3,"TextLabel",2),name:"MenuTitle",text:tr("Interactive menu"),x:18,y:20,width:282,height:48},
  {...makeNode(4,"TextButton",2),name:"CloseButton",text:tr("Close"),x:18,y:134,width:130,height:50}
 ];
 const ids=["a1111111-1111-4111-8111-111111111111","a2222222-2222-4222-8222-222222222222","a3333333-3333-4333-8333-333333333333","a4444444-4444-4444-8444-444444444444"];
 const clip=(index,name,target,property,start,end,duration)=>({
  id:ids[index],name,group:"Demo",duration,tracks:[{target,property,keys:[
   {time:0,values:[start]},{time:duration,values:[end],style:"Quad",direction:"Out"}
  ]}]
 });
 const animations=[
  clip(0,"ButtonHover",1,"Rotation",0,-4,180),clip(1,"ButtonLeave",1,"Rotation",-4,0,180),
  clip(2,"ButtonClick",1,"Rotation",0,4,160),clip(3,"MenuClose",2,"BackgroundTransparency",0,1,220)
 ];
 const literal=value=>({kind:"literal",value});
 const play=(id,index)=>({id,type:"play",animation:ids[index]});
 const set=(id,target,field,value)=>({id,type:"set",target,field,value:literal(value)});
 const variable=(id,value)=>({id,type:"variable",name:"open",value:literal(value)});
 const procedures=[
  {id:"init",name:tr("Initialize menu"),event:{type:"start"},blocks:[variable("init-flag",false)]},
  {id:"enter",name:"ButtonHover",event:{type:"mouseEnter",target:1},blocks:[play("hover",0)]},
  {id:"leave",name:"ButtonLeave",event:{type:"mouseLeave",target:1},blocks:[play("leave-clip",1)]},
  {id:"open",name:tr("Open menu"),event:{type:"activated",target:1},blocks:[
   {id:"if-closed",type:"if",test:{kind:"not",value:{kind:"variable",name:"open"}},then:[
    variable("open-flag",true),play("click",2)
   ],else:[]}
  ]},
  {id:"reveal",name:tr("Show menu after animation"),event:{type:"animationCompleted",animation:ids[2]},blocks:[
   set("reset-menu",2,"transparency",0),set("show-menu",2,"visible",true),set("reset-button",1,"rotation",0)
  ]},
  {id:"close",name:tr("Close"),event:{type:"activated",target:4},blocks:[play("close-clip",3)]},
  {id:"hide",name:tr("Hide menu after animation"),event:{type:"animationCompleted",animation:ids[3]},blocks:[
   set("hide-menu",2,"visible",false),variable("close-flag",false)
  ]}
 ];
 return {name:tr("Interactive Logic Demo"),nodes,animations,procedures};
}
