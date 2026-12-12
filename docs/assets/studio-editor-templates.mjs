import {makeNode} from "./studio-editor-core.mjs?v=23";

const node=(id,kind,parent,properties)=>({...makeNode(id,kind,parent),...properties});
const frame=(name,width,height)=>node(1,"Frame",null,{name,width,height});
const label=(id,name,text,x,y,width,height)=>node(id,"TextLabel",1,{name,text,x,y,width,height,transparency:1,horizontal:"Left"});
const button=(id,name,text,x,y,width,height,parent=1)=>node(id,"TextButton",parent,{name,text,x,y,width,height});
const fill=(id,name,ratio,color)=>node(id,"Frame",1,{name,x:0,y:0,width:0,height:0,widthScale:ratio,heightScale:1,color});
const search=node(1,"TextBox",null,{name:"Search",text:"",placeholder:"Search...",width:276,height:42});

export const builtinTemplates=[
 {category:"Controls",name:"Basic button",nodes:[button(1,"Button","Continue",24,24,176,44,null)]},
 {category:"Controls",name:"Icon button",nodes:[button(1,"IconButton","＋",24,24,44,44,null)]},
 {category:"Feedback",name:"Notification",nodes:[frame("Notification",330,92),label(2,"Title","Notice",16,9,290,26),label(3,"Message","Your changes were saved.",16,37,290,38)]},
 {category:"Panels",name:"Modal dialog",nodes:[frame("Dialog",360,182),label(2,"Title","Confirm action",18,12,322,30),label(3,"Message","Continue with this action?",18,53,322,34),button(4,"Confirm","Continue",208,116,134,42)]},
 {category:"Panels",name:"Main menu",nodes:[frame("MainMenu",296,210),label(2,"Title","Main menu",18,12,260,34),
  button(3,"Play","Play",18,58,260,36),button(4,"Settings","Settings",18,105,260,36),button(5,"Credits","Credits",18,152,260,36)]},
 {category:"Panels",name:"Settings panel",nodes:[frame("Settings",332,190),label(2,"Title","Settings",16,12,296,34),
  label(3,"Audio","Audio",16,64,175,35),button(4,"AudioToggle","On",215,64,101,35),
  label(5,"Motion","Motion",16,112,175,35),button(6,"MotionToggle","Off",215,112,101,35)]},
 {category:"Commerce",name:"Shop item",nodes:[frame("ShopItem",245,176),label(2,"ItemName","Item name",16,12,213,32),
  label(3,"Description","Item description",16,48,213,28),label(4,"Price","250 Robux",16,86,213,24),button(5,"Purchase","Buy",16,120,213,38)]},
 {category:"Commerce",name:"Inventory slot",nodes:[frame("InventorySlot",105,105),
  node(2,"ImageLabel",1,{name:"ItemImage",x:12,y:12,width:81,height:81,color:"#101d37"}),
  label(3,"Quantity","×1",60,72,32,24)]},
 {category:"Feedback",name:"Progress bar",nodes:[frame("Progress",280,24),fill(2,"Fill",.65,"#4569d8")]},
 {category:"Feedback",name:"Health bar",nodes:[frame("Health",280,36),fill(2,"Fill",.8,"#1a8969"),label(3,"Value","80 / 100",12,0,250,36)]},
 {category:"Navigation",name:"Sidebar",nodes:[frame("Sidebar",187,220),label(2,"Title","Navigation",12,10,161,36),
  button(3,"Home","Home",12,53,163,38),button(4,"Inventory","Inventory",12,99,163,38),button(5,"Settings","Settings",12,145,163,38)]},
 {category:"Navigation",name:"Tab bar",nodes:[frame("TabBar",312,56),button(2,"Overview","Overview",6,6,99,44),button(3,"Inventory","Inventory",106,6,99,44),button(4,"Stats","Stats",206,6,99,44)]},
 {category:"Controls",name:"Search field",nodes:[search]},
 {category:"Controls",name:"Dropdown",nodes:[frame("Dropdown",218,150),button(2,"Selected","Choose an option ▾",8,8,202,42),
  label(3,"First","First option",14,55,191,34),label(4,"Second","Second option",14,92,191,34)]},
 {category:"Controls",name:"Toggle",nodes:[frame("Toggle",225,54),label(2,"Label","Enabled",12,4,126,46),button(3,"ToggleButton","On",151,7,66,40)]},
 {category:"Panels",name:"Admin panel",nodes:[frame("AdminPanel",420,250),label(2,"Title","Admin panel",18,12,365,36),
  label(3,"Username","@Roblox",18,64,320,38),label(4,"UserID","ID: 1",18,107,320,36),button(5,"Action","Moderate",255,180,146,43)]}
];
