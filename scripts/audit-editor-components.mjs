import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import {resolve} from "node:path";
import {chromium} from "playwright";

const port=Number(process.env.ROPROFILE_AUDIT_PORT??8115),origin="http://127.0.0.1:"+port;
const output=resolve(process.env.ROPROFILE_AUDIT_OUTPUT??"audit-screenshots/editor-components");
const server=spawn(process.execPath,["scripts/preview-ui-editor.mjs"],{
 env:{...process.env,ROPROFILE_PREVIEW_PORT:String(port)},stdio:["ignore","pipe","inherit"]
});
let browser;
try{
 await new Promise((resolve,reject)=>{
  server.once("error",reject);server.once("exit",code=>reject(Error("Preview exited: "+code)));
  server.stdout.once("data",resolve);
 });
 await mkdir(output,{recursive:true});
 browser=await chromium.launch();
 const page=await browser.newPage({viewport:{width:1366,height:768},acceptDownloads:true});
 await page.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 const errors=[];page.on("pageerror",error=>errors.push(error.message));page.setDefaultTimeout(8500);
 const exact=(name,scope=page)=>scope.getByRole("button",{name,exact:true});
 const tree=page.locator("#ui-editor-tree"),stage=page.locator("#ui-editor-stage"),tools=page.locator(".ui-editor-toolbar");
 async function toolbarAction(name){
  const target=tools.locator('button[aria-label="'+name+'"]');
  if(!await target.isVisible())await exact("More tools",tools).click();
  await target.click();
 }
 const form=page.locator("#ui-editor-inspector"),properties=page.locator(".ui-editor-component-inspector");
 const row=id=>tree.locator(`[data-node="${id}"]`);
 const fixture=()=>page.evaluate(()=>{
  const data=JSON.parse(localStorage.getItem("roprofile.ui-editor.projects.v2"));
  return data.projects[data.current].nodes;
 });
 const code=()=>page.locator("#ui-editor-code").inputValue();
 const screen=(name)=>page.screenshot({path:resolve(output,name+".png"),animations:"disabled"});
 async function menu(label,command){
  const item=page.locator(".ui-editor-menus>details>summary").filter({hasText:new RegExp("^"+label+"$")});
  await item.click();await exact(command,item.locator("..")).click();
 }
 async function set(field,value){
  await field.fill(String(value));await field.blur();
 }
 async function insert(kind,parent){
  if(parent){
   const host=row(parent).locator("..");await host.hover();await exact("Insert child object",host).click();
  }else await menu("Insert","Insert object");
  const library=page.getByRole("dialog",{name:"Insert object"});
  await exact(kind,library).click();
  return (await fixture()).at(-1).id;
 }
 await page.addInitScript(()=>{
  const key="roprofile.ui-editor.projects.v1";
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({current:0,projects:[{
   name:"Legacy Shop",nodes:[
    {id:1,parent:null,kind:"Frame",name:"Shop"},
    {id:2,parent:1,kind:"TextLabel",name:"Title"},
    {id:3,parent:1,kind:"TextButton",name:"Buy"}
   ]
  }]}));
 });
 const fresh=await page.goto(origin+"/studio/ui-editor/");
 assert.equal(fresh.status(),200);
 await exact("Launch workspace").click();
 // The built-in legacy sample migrates once and retains its original corners.
 const builtIn=await fixture();
 assert.equal(builtIn.filter(node=>node.kind==="UICorner").length,3);
 const legacyBackup=await page.evaluate(()=>localStorage.getItem("roprofile.ui-editor.projects.v1"));
 assert.equal(JSON.parse(legacyBackup).projects[0].nodes.length,3);
 await page.reload();
 assert.deepEqual(await fixture(),builtIn);
 await menu("File","New project");
 await set(page.getByRole("textbox",{name:"Project name",exact:true}),"Shop UI");
 const frame=await insert("Frame");
 assert.equal((await fixture()).length,1);
 assert.equal(await form.getByLabel("Corner radius",{exact:true}).count(),0);
 const corner=await insert("UICorner",frame);
 const cornerInset=properties.getByRole("spinbutton",{name:"CornerRadius Offset",exact:true});
 await set(cornerInset,22);
 await screen("RoProfile-UICorner");
 const stroke=await insert("UIStroke",frame);
 await set(properties.getByLabel("Thickness",{exact:true}),3);
 const gradient=await insert("UIGradient",stroke);
 assert.match(await code(),new RegExp(`element${gradient}\\.Parent = element${stroke}`));
 await exact("Gradient editor",properties).click();
 const gradientPanel=page.getByRole("dialog",{name:"Gradient editor"});
 await exact("Stop color",gradientPanel).click();
 const picker=page.locator(".ui-editor-color-picker[open]");
 await picker.locator("input[aria-label=HEX]").fill("#234567");
 await exact("Apply color",picker).click();
 assert.match(await code(),/35, 69, 103/);
 const colorStrip=gradientPanel.locator(".ui-sequence-markers").first();
 const transparencyGraph=gradientPanel.locator(".is-transparency");
 await colorStrip.click({position:{x:Math.round((await colorStrip.boundingBox()).width/2),y:20}});
 assert.equal(await colorStrip.getByRole("button").count(),3);
 const middle=colorStrip.getByRole("button",{name:"Color · 50%"});
 await middle.dblclick();
 await picker.locator("input[aria-label=HEX]").fill("#cc8844");
 await exact("Apply color",picker).click();
 async function stableMarker(marker){
  await marker.scrollIntoViewIfNeeded();
  await page.mouse.move(1,1);
  const before=await marker.boundingBox();
  await marker.hover();
  const hovered=await marker.boundingBox();
  await marker.focus();
  const focused=await marker.boundingBox();
  await page.mouse.down();
  const pressed=await marker.boundingBox();
  await page.mouse.up();
  for(const box of [hovered,focused,pressed])for(const key of ["x","y","width","height"])assert.ok(Math.abs(box[key]-before[key])<.5);
 }
 await stableMarker(middle);
 const stopBox=await middle.boundingBox();
 await page.mouse.move(stopBox.x+stopBox.width/2,stopBox.y+stopBox.height/2);
 await page.mouse.down();
 await page.mouse.move(stopBox.x+stopBox.width/2+40,stopBox.y+stopBox.height/2,{steps:6});
 await page.mouse.up();
 assert.notEqual((await fixture()).find(node=>node.id===gradient).props.Color[1][0],.5);
 await transparencyGraph.click({position:{x:Math.round((await transparencyGraph.boundingBox()).width/2),y:14}});
 assert.equal((await fixture()).find(node=>node.id===gradient).props.Transparency.length,3);
 const alpha=transparencyGraph.locator('[data-stop="1"]');
 await stableMarker(alpha);
 const point=await alpha.boundingBox();
 await page.mouse.move(point.x+point.width/2,point.y+point.height/2);
 await page.mouse.down();
 await page.mouse.move(point.x+point.width/2+18,point.y+point.height/2+15,{steps:5});
 await page.mouse.up();
 assert.notEqual((await fixture()).find(node=>node.id===gradient).props.Transparency[1][0],.5);
 for(const width of [300,420,520]){
  await gradientPanel.evaluate((panel,width)=>{panel.style.width=width+"px";},width);
  await transparencyGraph.scrollIntoViewIfNeeded();
  const bounds=await transparencyGraph.locator("..").boundingBox();
  for(const index of [0,2]){
   const keypoint=await transparencyGraph.locator('[data-stop="'+index+'"]').boundingBox();
   assert.ok(keypoint.x>=bounds.x&&keypoint.x+keypoint.width<=bounds.x+bounds.width);
   assert.ok(keypoint.y>=bounds.y&&keypoint.y+keypoint.height<=bounds.y+bounds.height);
  }
 }
 await colorStrip.locator('[data-stop="1"]').click({button:"right"});
 const context=page.locator(".ui-editor-context:popover-open");
 assert.equal(await exact("Duplicate keypoint",context).count(),1);
 assert.equal(await exact("Fit view",context).count(),0);
 await exact("Copy sequence",context).click();
 await set(gradientPanel.getByLabel("Rotation",{exact:true}),35);
 await gradientPanel.evaluate(panel=>{panel.scrollTop=0;});
 await screen("RoProfile-Gradient-Editor");
 await exact("Close",gradientPanel).click();
 await menu("Edit","Undo");
 assert.equal((await fixture()).find(node=>node.id===gradient).props.Rotation,0);
 await menu("Edit","Redo");
 assert.equal((await fixture()).find(node=>node.id===gradient).props.Rotation,35);
 await screen("RoProfile-UIGradient");
 const header=await insert("Frame",frame);
 await form.locator("summary").filter({hasText:/^Object$/}).click();
 await set(form.getByLabel("Name",{exact:true}),"Header");
 const text=await insert("TextLabel",header);
 const button=await insert("TextButton",header);
 await set(form.getByLabel("Y offset",{exact:true}),92);
 await row(text).click();
 const fontSection=form.locator("summary").filter({hasText:/^FontFace$/});
 await fontSection.click();
 await exact("Font picker",form).click();
 const fonts=page.getByRole("dialog",{name:"Font picker"});
 await fonts.getByLabel("Search fonts").fill("Amatic");
 await exact("Amatic SC",fonts).click();
 if(await fonts.isVisible())await exact("Close",fonts).click();
 assert.match(await code(),/AmaticSC/);
 // DnD changes the source parent and carries the nested gradient. The destination remains where it was.
 const headerRow=row(header).locator(".."),box=await headerRow.boundingBox();
 await row(stroke).dragTo(headerRow,{targetPosition:{x:box.width-48,y:box.height/2}});
 let nodes=await fixture();
 assert.equal(nodes.find(node=>node.id===stroke).parent,header);
 assert.equal(nodes.find(node=>node.id===gradient).parent,stroke);
 assert.equal(nodes.find(node=>node.id===header).parent,frame);
 await row(stroke).focus();
 const physical=(code,key,options={})=>page.evaluate(({code,key,options})=>document.activeElement.dispatchEvent(
  new KeyboardEvent("keydown",{code,key,bubbles:true,cancelable:true,...options})),{code,key,options});
 await physical("KeyZ","я",{ctrlKey:true});
 assert.equal((await fixture()).find(node=>node.id===stroke).parent,frame);
 await row(stroke).focus();
 await physical("KeyZ","Я",{ctrlKey:true,shiftKey:true});
 assert.equal((await fixture()).find(node=>node.id===stroke).parent,header);
 await row(stroke).click();
 await physical("KeyD","в",{ctrlKey:true});
 assert.equal((await fixture()).filter(node=>node.kind==="UIStroke").length,2);
 await page.keyboard.press("Delete");
 assert.equal((await fixture()).filter(node=>node.kind==="UIStroke").length,1);
 await row(stroke).click();await screen("RoProfile-UIStroke-Explorer");
 await row(text).click();await row(button).click({modifiers:["Control"]});
 const original=await fixture();
 const textBox=await stage.locator(`[data-node="${text}"]`).boundingBox();
 await page.mouse.move(textBox.x+textBox.width/2,textBox.y+textBox.height/2);await page.mouse.down();
 await page.mouse.move(textBox.x+textBox.width/2+45,textBox.y+textBox.height/2+12,{steps:8});
 await page.waitForFunction(()=>Number(document.querySelector('#ui-editor-inspector [name=x]').value)>24);
 assert.deepEqual(await fixture(),original);
 await page.keyboard.press("Escape");await page.mouse.up();
 assert.deepEqual(await fixture(),original);
 assert.equal(await form.getByLabel("X offset",{exact:true}).inputValue(),"24");
 await page.mouse.move(textBox.x+textBox.width/2,textBox.y+textBox.height/2);await page.mouse.down();
 await page.mouse.move(textBox.x+textBox.width/2+35,textBox.y+textBox.height/2+10,{steps:5});await page.mouse.up();
 const moved=await fixture();
 for(const id of [text,button])assert.ok(moved.find(node=>node.id===id).x>original.find(node=>node.id===id).x);

 const gizmo=stage.locator(".ui-editor-gizmo");
 const resize=await gizmo.locator('[data-axes="1,0"]').boundingBox();
 assert.ok(resize);
 await page.mouse.move(resize.x+resize.width/2,resize.y+resize.height/2);await page.mouse.down();
 await page.mouse.move(resize.x+50,resize.y+resize.height/2,{steps:7});
 await page.waitForTimeout(60);
 assert.notEqual(await form.getByRole("spinbutton",{name:"Width",exact:true}).inputValue(),"");
 const beforeResize=await fixture();await page.mouse.up();
 const afterResize=await fixture();
 for(const id of [text,button])assert.ok(afterResize.find(node=>node.id===id).width>beforeResize.find(node=>node.id===id).width);
 const rotate=await gizmo.locator(".ui-editor-rotate").boundingBox();
 await page.mouse.move(rotate.x+rotate.width/2,rotate.y+rotate.height/2);await page.mouse.down();
 await page.mouse.move(rotate.x+70,rotate.y+40,{steps:8});await page.mouse.up();
 assert.ok((await fixture()).filter(node=>[text,button].includes(node.id)).every(node=>node.rotation!==0));
 await row(text).click();
 await physical("KeyV","м");
 assert.equal(await stage.getAttribute("data-tool"),"select");
 const canvas=await stage.boundingBox();
 const target=await stage.locator(`[data-node="${frame}"]`).boundingBox();
 await page.mouse.move(canvas.x+2,canvas.y+2);await page.mouse.down();
 await page.mouse.move(target.x+target.width+30,target.y+target.height+35,{steps:9});
 await stage.locator(".is-marquee-match").first().waitFor();
 assert.match(await stage.locator(".ui-editor-marquee").innerText(),/Selected objects/);
 await page.keyboard.press("Escape");await page.mouse.up();
 const viewport=page.locator("#ui-editor-viewport");
 await viewport.selectOption("390x720");
 assert.equal(await stage.evaluate(node=>node.style.aspectRatio),"390 / 720");
 await viewport.selectOption("800x450");
 await toolbarAction("Grid settings");
 const grid=page.getByRole("dialog",{name:"Grid settings"});
 await exact("32",grid).click();
 assert.equal(await grid.getByLabel("Grid size (px)").inputValue(),"32");
 await screen("RoProfile-Grid-Settings");
 await page.keyboard.press("Escape");
 await row(header).locator("..").hover();await exact("Insert child object",row(header).locator("..")).click();
 await screen("RoProfile-Insert-Object");await page.keyboard.press("Escape");
 const roundtrip=await page.evaluate(async()=>{
  const {exportRbxmx,importRbxmx}=await import("/assets/studio-editor-rbxmx.mjs");
  const {encodeLuauProject,decodeLuauProject,encodeProject,decodeProject}=await import("/assets/studio-editor-projects.mjs");
  const data=JSON.parse(localStorage.getItem("roprofile.ui-editor.projects.v2"));
  const {nodes,name}=data.projects[data.current];
  return {xml:importRbxmx(exportRbxmx(nodes),{objects:true}),rp:decodeProject(encodeProject("project",name,nodes)),
   luau:decodeLuauProject(encodeLuauProject(name,nodes))};
 });
 assert.ok(roundtrip.rp&&roundtrip.luau&&roundtrip.xml);
 assert.deepEqual(roundtrip.rp.nodes,roundtrip.luau.nodes);
 const xml=roundtrip.xml.nodes;
 assert.equal(xml.find(node=>node.kind==="UIGradient").parent,xml.find(node=>node.kind==="UIStroke").id);
 assert.equal(xml.find(node=>node.kind==="UICorner").props.CornerRadius[1],22);
 await page.reload();
 assert.equal((await fixture()).filter(node=>node.kind==="UIStroke").length,1);
 await toolbarAction("Fullscreen");
 await tools.locator('button[aria-label="Exit fullscreen"]').waitFor({state:"attached"});
 await tools.click({button:"right",position:{x:480,y:12}});
 assert.equal(await page.locator(".ui-editor-context:popover-open").count(),1);
 await page.keyboard.press("Escape");
 await toolbarAction("Exit fullscreen");
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.setViewportSize({width:1366,height:768});
 await screen("RoProfile-Canvas");
 assert.equal(await page.evaluate(()=>localStorage.getItem("roprofile.ui-editor.projects.v1")),legacyBackup);
 await page.evaluate(async()=>{
  const {makeNode,makeComponent,screenGuiDefaults}=await import("/assets/studio-editor-core.mjs");
  const nodes=[
   {...makeNode(1,"Frame",null),name:"Scale and offset",width:12,height:190,widthScale:.5},
   {...makeNode(2,"TextLabel",1),name:"Fixed text",y:0,widthScale:1,width:0,height:34,textSize:23},
   {...makeNode(3,"TextLabel",1),name:"Padded scale",y:42,widthScale:1,width:0,height:60,text:"Responsive label",textScaled:true},
   makeComponent(4,"UIPadding",3,{PaddingLeft:[0,20],PaddingRight:[0,20]}),
   makeComponent(5,"UITextSizeConstraint",3,{MinTextSize:8,MaxTextSize:26}),
   {...makeNode(6,"TextButton",1),name:"Small button",y:40,width:22,height:28,text:"Buy"},
   {...makeNode(7,"ScrollingFrame",null),name:"Scroll regression",width:150,height:120,canvasWidth:420,canvasHeight:360,
    scrollDirection:"XY",canvasPositionX:26,canvasPositionY:34,scrollingEnabled:false},
   makeComponent(8,"UIPadding",7,{PaddingLeft:[.1,12]}),
   {...makeNode(9,"ImageButton",null),name:"Image states",x:210,y:150,active:true,image:"129881610753906",
    hoverImage:"129881610753906",pressedImage:"129881610753906"},
   makeComponent(10,"UIPadding",9,{PaddingLeft:[.2,12]}),
   makeComponent(11,"UIStroke",7,{Thickness:1,Enabled:true,Color:"#ffaa00"}),
   makeComponent(12,"UIStroke",9,{Thickness:3,Enabled:false,Color:"#aa00ff"})
  ];
  localStorage.setItem("roprofile.ui-editor.projects.v2",JSON.stringify({current:0,projects:[
   {name:"Rendering regression",nodes,screen:{...screenGuiDefaults,ScreenInsets:"None"}}
  ]}));
 });
 await page.reload();
 const viewportControl=page.locator("#ui-editor-viewport");
 const measure=async(logicalWidth)=>stage.evaluate((el,logicalWidth)=>{
  const width=el.getBoundingClientRect().width;
  const frame=el.querySelector('[data-node="1"]'),fixed=el.querySelector('[data-node="2"] .ui-editor-layer-content');
  const scaled=el.querySelector('[data-node="3"] .ui-editor-layer-content');
  return [parseFloat(frame.style.width)*logicalWidth/100,parseFloat(getComputedStyle(fixed).fontSize)*logicalWidth/width,
   parseFloat(getComputedStyle(scaled).fontSize)*logicalWidth/width,getComputedStyle(scaled).whiteSpace,
   parseFloat(getComputedStyle(scaled).paddingLeft),parseFloat(getComputedStyle(scaled).left)*logicalWidth/width];
 },logicalWidth);
 for(const [value,width] of [["800x450",800],["390x720",390]]){
  await viewportControl.selectOption(value);
  const [frame,fixed,scaled,whiteSpace,,inset]=await measure(width);
  assert.ok(Math.abs(frame-(12+width*.5))<.05);
  assert.ok(Math.abs(fixed-23)<.2);
  assert.ok(scaled>=7.9&&scaled<=26.1);
  assert.equal(whiteSpace,"pre-wrap");
  assert.ok(Math.abs(inset-20)<.2);
 }
 const scroll=stage.locator('[data-scroll="7"]');
 await page.waitForFunction(()=>{
  const el=document.querySelector('#ui-editor-stage [data-scroll="7"]');
  return el?.scrollLeft>0&&el.scrollTop>0;
 });
 assert.deepEqual(await scroll.evaluate(el=>[el.style.overflowX,el.style.overflowY]),["hidden","hidden"]);
 assert.match(await code(),/ScrollingEnabled = false/);
 const scrollFormats=await page.evaluate(async()=>{
  const {makeNode}=await import("/assets/studio-editor-core.mjs");
  const {exportRbxmx,importRbxmx}=await import("/assets/studio-editor-rbxmx.mjs");
  const source={...makeNode(7,"ScrollingFrame",null),scrollingEnabled:false,canvasPositionX:26,canvasPositionY:34,elasticBehavior:"Never",horizontalScrollBarInset:"Always",verticalScrollBarInset:"ScrollBar",verticalScrollBarPosition:"Left",scrollMidImage:"123"};
  const imported=importRbxmx(exportRbxmx([source]),{objects:true}).nodes[0];
  return [imported.scrollingEnabled,imported.canvasPositionX,imported.canvasPositionY,imported.elasticBehavior,imported.horizontalScrollBarInset,imported.verticalScrollBarInset,imported.verticalScrollBarPosition,imported.scrollMidImage];
 });
 assert.deepEqual(scrollFormats,[false,26,34,"Never","Always","ScrollBar","Left","123"]);
 await row(8).click();await row(10).click({modifiers:["Control"]});
 const mixedPadding=properties.getByLabel("PaddingLeft Scale",{exact:true});
 assert.equal(await mixedPadding.inputValue(),"");
 assert.equal(await properties.getByLabel("PaddingLeft Offset",{exact:true}).inputValue(),"12");
 await set(properties.getByLabel("PaddingLeft Offset",{exact:true}),24);
 let edited=await fixture();
 assert.deepEqual(edited.filter(node=>[8,10].includes(node.id)).map(node=>node.props.PaddingLeft),[[.1,24],[.2,24]]);
 await row(11).click();await row(12).click({modifiers:["Control"]});
 const enabled=properties.getByLabel("Enabled",{exact:true});
 assert.equal(await enabled.evaluate(input=>input.indeterminate),true);
 assert.equal(await properties.getByLabel("Thickness",{exact:true}).inputValue(),"");
 await set(properties.getByLabel("Thickness",{exact:true}),5);
 await enabled.click();
 edited=await fixture();
 assert.deepEqual(edited.filter(node=>[11,12].includes(node.id)).map(node=>[node.props.Thickness,node.props.Enabled]),[[5,true],[5,true]]);
 await menu("Edit","Undo");
 assert.deepEqual((await fixture()).filter(node=>[11,12].includes(node.id)).map(node=>node.props.Enabled),[true,false]);
 await row(9).click();
 await menu("View","Preview mode");
 const imageButton=stage.locator('[data-node="9"]');
 const hoverLayer=imageButton.locator('[data-image-state="hover"]');
 const pressedLayer=imageButton.locator('[data-image-state="pressed"]');
 assert.equal(await hoverLayer.isVisible(),false);
 await imageButton.hover();
 assert.equal(await hoverLayer.isVisible(),true);
 await page.mouse.down();
 assert.equal(await pressedLayer.isVisible(),true);
 await page.mouse.up();
 await menu("View","Preview mode");
 assert.match(await code(),/HoverImage = "rbxassetid:\/\/129881610753906"/);
 assert.match(await code(),/PressedImage = "rbxassetid:\/\/129881610753906"/);
 const imageFormats=await page.evaluate(async()=>{
  const {makeNode}=await import("/assets/studio-editor-core.mjs");
  const {exportRbxmx,importRbxmx}=await import("/assets/studio-editor-rbxmx.mjs");
  const source={...makeNode(1,"ImageButton",null),hoverImage:"123",pressedImage:"456"};
  const imported=importRbxmx(exportRbxmx([source]),{objects:true}).nodes[0];
  return [imported.hoverImage,imported.pressedImage];
 });
 assert.deepEqual(imageFormats,["123","456"]);

 assert.match(await code(),/TextSize = 23/);
 assert.match(await code(),/TextScaled = true/);
 assert.match(await code(),/MaxTextSize = 26/);
 await toolbarAction("Responsive UI Toolkit");
 const responsive=page.getByRole("dialog",{name:"Responsive UI Toolkit",exact:true});
 await exact("Responsive UI check",responsive).click();
 const warnings=await responsive.locator(".ui-editor-diagnostics").textContent();
 assert.match(warnings,/Touch target below 44 px/);
 assert.match(warnings,/Possible overlap with sibling text or control/);
 await exact("Close",responsive).click();
 {
  const hierarchy=await page.evaluate(async()=>{
   const {kinds,canParent,makeNode,makeComponent,restoreNodes}=await import("/assets/studio-editor-core.mjs");
   const {encodeProject,encodeLuauProject,decodeLuauProject}=await import("/assets/studio-editor-projects.mjs");
   const {exportRbxmx,importRbxmx}=await import("/assets/studio-editor-rbxmx.mjs");
   for(const parent of kinds)for(const child of kinds){
    if(canParent(child,parent)!==(parent!=="ViewportFrame"))throw Error(parent+" / "+child);
   }
   const nodes=[
    {...makeNode(1,"ImageLabel",null),name:"Artwork",width:240,height:180,radius:0,clip:true},
    {...makeNode(2,"ImageButton",1),name:"Art Button",x:8,y:12,width:100,height:80,radius:0},
    {...makeNode(3,"TextLabel",2),name:"Caption",x:20,y:10,width:32,height:16,anchorX:.5,xScale:.5,rotation:15,zIndex:9},
    makeComponent(4,"UIScale",2,{Scale:1.25}),
    {...makeNode(5,"TextBox",null),name:"Field",x:320,width:220,height:160,radius:0},
    {...makeNode(6,"TextLabel",2),name:"Hidden Caption",visible:false},
    {...makeNode(7,"TextLabel",1),name:"Clipped Caption",x:250,y:40,width:30,height:25,radius:0}
   ].map(node=>node.props?node:{...node,radius:0});
   if(restoreNodes([{...nodes[0],parent:2},nodes[1]]))throw Error("Cycle accepted");
   if(canParent("TextLabel","UIStroke")||canParent("UITextSizeConstraint","ImageLabel"))throw Error("Invalid pairing accepted");
   const parents=items=>Object.fromEntries(items.map(item=>[item.name,items.find(host=>host.id===item.parent)?.name??null]));
   const xml=exportRbxmx(nodes),luau=encodeLuauProject("Nested artwork",nodes);
   return {xml,project:encodeProject("project","Nested artwork",nodes),parents:parents(nodes),
    fromRbxmx:parents(importRbxmx(xml,{objects:true}).nodes),fromLuau:parents(decodeLuauProject(luau).nodes)};
  });
  assert.deepEqual(hierarchy.fromRbxmx,hierarchy.parents);
  assert.deepEqual(hierarchy.fromLuau,hierarchy.parents);
  const hierarchyInput=page.locator('.ui-projects input[type="file"]');
  for(const [name,buffer] of [["nested.rbxmx",hierarchy.xml],["nested.rpui",hierarchy.project]]){
   await hierarchyInput.setInputFiles({name,mimeType:"application/octet-stream",buffer:Buffer.from(buffer)});
   await tree.getByText("Caption",{exact:true}).waitFor();
   assert.equal(await stage.locator('[data-node="1"] [data-node="2"] [data-node="3"]').count(),1);
  }
  const geometry=await stage.locator('[data-node="3"]').evaluate(el=>{
   const parent=el.closest('[data-node="2"]'),a=el.getBoundingClientRect(),b=parent.getBoundingClientRect();
   return {x:(a.x+a.width/2-b.x)/b.width,rotation:getComputedStyle(el).transform,
    scale:getComputedStyle(parent).transform,zIndex:getComputedStyle(el).zIndex};
  });
  assert.ok(Math.abs(geometry.x-.7)<.02,JSON.stringify(geometry));
  assert.match(geometry.rotation,/^matrix\(0\.965/);
  assert.match(geometry.scale,/^matrix\(1\.25/);
  assert.equal(geometry.zIndex,"9");
  assert.equal(await stage.locator('[data-node="6"]').isVisible(),false);
  assert.equal(await stage.locator('[data-node="1"] > .ui-editor-child-clip > [data-node="7"]').count(),1);
  assert.match(await code(),/element3\.Parent = element2/);
  const added=await insert("TextButton",3);
  assert.equal((await fixture()).find(node=>node.id===added).parent,3);
  await row(3).click();
  await form.locator("summary").filter({hasText:/^Object$/}).evaluate(el=>el.parentElement.open=true);
  const parentChoice=form.getByLabel("Parent",{exact:true});
  assert.equal(await parentChoice.locator('option[value="'+added+'"]').count(),0);
  await parentChoice.selectOption("5");
  assert.equal((await fixture()).find(node=>node.id===3).parent,5);
  await menu("Edit","Undo");
  assert.equal((await fixture()).find(node=>node.id===3).parent,2);
  await menu("Edit","Redo");
  assert.equal((await fixture()).find(node=>node.id===3).parent,5);
  const target=row(2).locator("..");
  const targetBox=await target.boundingBox();
  await row(3).dragTo(target,{targetPosition:{x:targetBox.width-10,y:targetBox.height/2}});
  assert.equal((await fixture()).find(node=>node.id===3).parent,2);
  await row(3).click();await page.keyboard.press("Control+d");
  const duplicated=(await fixture()).find(node=>node.name==="Caption (2)");
  assert.equal(duplicated.parent,2);
  assert.ok((await fixture()).some(node=>node.parent===duplicated.id&&node.kind==="TextButton"));
  await row(3).click();await page.keyboard.press("Control+c");
  await row(5).click();await page.keyboard.press("Control+v");
  assert.ok((await fixture()).some(node=>node.parent===5&&node.name==="Caption"));
  console.log("Hierarchy: class matrix, nested geometry, RPUI/RBXMX/Luau, Explorer insert, Parent, Undo/Redo, drag, duplicate and paste passed.");
 }
 // Import through the real file picker, then reload after IndexedDB commits.
 const stress=await page.evaluate(async()=>{
  const {makeNode,makeComponent}=await import("/assets/studio-editor-core.mjs");
  const {encodeProject}=await import("/assets/studio-editor-projects.mjs");
  const nodes=[];
  for(let i=0;i<500;i++){
   const id=i*4+1,kind=i%5===0?"Frame":i%5===1?"ImageLabel":"TextLabel";
   const parent=i%5===0?null:(i-i%5)*4+1;
   nodes.push({...makeNode(id,kind,parent),name:"Upgrade "+i,radius:0},
    makeComponent(id+1,"UICorner",id),makeComponent(id+2,"UIStroke",id),makeComponent(id+3,"UIGradient",id+2));
  }
  return encodeProject("project","Capacity stress",nodes);
 });
 const start=performance.now();
 await page.locator('.ui-projects input[type="file"]').setInputFiles({name:"capacity.rpui",mimeType:"application/json",buffer:Buffer.from(stress)});
 await page.waitForFunction(()=>document.querySelectorAll("#ui-editor-stage .ui-editor-layer").length===500,{},{timeout:30000});
 const opened=performance.now()-start;
 await page.waitForFunction(()=>localStorage.getItem("roprofile.ui-editor.projects.v2.indexed")==="1",{},{timeout:30000});
 await page.reload();
 await page.waitForFunction(()=>document.querySelectorAll("#ui-editor-stage .ui-editor-layer").length===500,{},{timeout:30000});
 assert.match(await page.locator(".ui-editor-usage-trigger").innerText(),/500 \/ 500 GUI objects.*2,000 \/ 2,000 Instances/);
 const editStart=performance.now();
 await row(5).click({modifiers:["Control"]});
 const editMs=performance.now()-editStart;
 await page.getByRole("button",{name:/Project Usage/}).click();
 await page.getByRole("dialog",{name:"Project Usage"}).getByText("Capacity warning · 100%").first().waitFor();
 await exact("Close",page.getByRole("dialog",{name:"Project Usage"})).click();
 const model=await page.evaluate(async()=>{
  const {importRbxmx,exportRbxmx}=await import("/assets/studio-editor-rbxmx.mjs");
  const database=await new Promise((resolve,reject)=>{
   const request=indexedDB.open("roprofile-ui-editor",1);
   request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
  try{
   const saved=await new Promise((resolve,reject)=>{
    const request=database.transaction("workspace").objectStore("workspace").get("roprofile.ui-editor.projects.v2");
    request.onsuccess=()=>resolve(JSON.parse(request.result));request.onerror=()=>reject(request.error);
   });
   const start=performance.now();
   const xml=exportRbxmx(saved.projects[saved.current].nodes);
   const restored=importRbxmx(xml,{objects:true});
   return {instances:restored?.nodes.length,ms:Math.round(performance.now()-start)};
  }finally{database.close();}
 });
 assert.equal(model.instances,2000);
 const previousCode=await code();
 const overflow=JSON.parse(stress);
 overflow.nodes.push({...overflow.nodes[0],id:2001});
 await page.locator('.ui-projects input[type="file"]').setInputFiles({name:"overflow.rpui",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(overflow))});
 await page.getByText("Instance limit exceeded: 2,001 / 2,000",{exact:true}).waitFor();
 assert.equal(await code(),previousCode);
 console.log("Capacity stress: 500 GUI / 2,000 instances imported in "+Math.round(opened)+" ms and restored after reload. Selection "+Math.round(editMs)+" ms; RBXMX round trip "+model.ms+" ms.");
 assert.deepEqual(errors,[]);
 console.log("Components: legacy migration, Shop authoring, modifier subtree drag, physical shortcuts, group resize/rotation, typed export round-trips and fullscreen context.");
}finally{
 await browser?.close();server.kill();
}
