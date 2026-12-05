import {makeNode} from "./studio-editor-core.mjs?v=5";

const node=(id,kind,parent,properties)=>({...makeNode(id,kind,parent),...properties});
const frame=(name,width,height)=>node(1,"Frame",null,{name,width,height});
const label=(id,name,text,x,y,width,height)=>node(id,"TextLabel",1,{name,text,x,y,width,height,transparency:1,horizontal:"Left"});
const button=(id,name,text,x,y,width,height,parent=1)=>node(id,"TextButton",parent,{name,text,x,y,width,height});

export const builtinTemplates=[
 {name:"Basic button",nodes:[button(1,"Button","Continue",24,24,176,44,null)]},
 {name:"Notification",nodes:[frame("Notification",330,92),label(2,"Title","Notice",16,9,290,26),label(3,"Message","Your changes were saved.",16,37,290,38)]},
 {name:"Modal dialog",nodes:[frame("Dialog",360,182),label(2,"Title","Confirm action",18,12,322,30),label(3,"Message","Continue with this action?",18,53,322,34),button(4,"Confirm","Continue",208,116,134,42)]},
 {name:"Progress bar",nodes:[frame("Progress",280,24),node(2,"Frame",1,{name:"Fill",x:0,y:0,width:0,height:0,widthScale:.65,heightScale:1,color:"#4569d8"})]},
 {name:"Search field",nodes:[node(1,"TextBox",null,{name:"Search",text:"",placeholder:"Search...",width:276,height:42})]},
 {name:"Admin panel",nodes:[frame("AdminPanel",420,250),label(2,"Title","Admin panel",18,12,365,36),
  label(3,"Username","@Roblox",18,64,320,38),label(4,"UserID","ID: 1",18,107,320,36),button(5,"Action","Moderate",255,180,146,43)]}
];
