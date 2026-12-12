import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import {resolve} from "node:path";
import {chromium} from "playwright";

const port=Number(process.env.ROPROFILE_AUDIT_PORT??8102);
const origin="http://127.0.0.1:"+port;
const output=resolve(process.env.ROPROFILE_AUDIT_OUTPUT??"audit-screenshots/editor-workspace");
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
 const context=await browser.newContext({viewport:{width:1366,height:768}});
 await context.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 const page=await context.newPage();
 await page.addInitScript(()=>localStorage.setItem("roprofile.editor.release.seen","post-release-refinement"));
 page.setDefaultTimeout(8500);
 const errors=[];page.on("pageerror",error=>errors.push(error.message));
 const button=(name,scope=page)=>scope.getByRole("button",{name,exact:true});
 const code=()=>page.locator("#ui-editor-code").inputValue();
 const tree=page.locator("#ui-editor-tree");
 const row=id=>tree.locator('[data-node="'+id+'"]');
 const toolbar=page.locator(".ui-editor-toolbar");
 const workspace=page.locator("#ui-editor-workbench");
 async function toolbarAction(name){
  const target=toolbar.locator('button[aria-label="'+name+'"]');
  if(!await target.isVisible())await button("More tools",toolbar).click();
  await target.click();
 }
 const dialog=name=>page.getByRole("dialog",{name,exact:true});
 async function menu(title,command){
  const trigger=page.locator(".ui-editor-menus summary").filter({hasText:new RegExp("^"+title+"$")});
  await trigger.click();await button(command,trigger.locator("..")).click();
 }
 async function close(name){await button("Close",dialog(name)).click();}
 async function capture(name){
  for(const panel of await workspace.locator(".ui-editor-floating[open]").all()){
   const box=await panel.boundingBox(),viewport=page.viewportSize();
   assert.ok(box&&box.x>=-1&&box.y>=-1&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1,
    `${name}: ${await panel.getAttribute("data-panel-key")} extends past the viewport: ${JSON.stringify(box)}`);
   const header=panel.locator(".ui-editor-panel-header");
   assert.ok(await button("Close",header).isVisible(),`${name}: missing window close control`);
  }
  await page.screenshot({path:resolve(output,name+".png"),animations:"disabled"});
 }
 await page.goto(origin+"/studio/ui-editor/");
 await button("Launch workspace").click();
 assert.equal(await page.evaluate(()=>document.fullscreenElement),null);
 assert.equal(await page.locator("#ui-editor-workbench").evaluate(el=>el.getBoundingClientRect().top),0);
 assert.equal(await tree.getByText("StarterGui",{exact:true}).count(),1);
 assert.doesNotMatch(await code(),/Instance.new\("StarterGui"\)/);
 const setup=async()=>{
  await page.evaluate(async()=>{
   const {makeNode}=await import("/assets/studio-editor-core.mjs");
   const make=(id,kind,parent,name,x,y)=>({...makeNode(id,kind,parent),name,x,y});
   const nodes=[make(1,"Frame",null,"First container",44,64),
    make(2,"TextLabel",1,"Move me",20,24),make(3,"TextButton",1,"Move too",185,90),
    make(4,"Frame",null,"Second container",405,65),
    make(5,"Frame",4,"Nested container",30,30),
    make(6,"Frame",1,"Branch source",16,120),
    make(7,"TextLabel",6,"Branch child",26,26)];
   localStorage.setItem("roprofile.ui-editor.projects.v2",JSON.stringify({current:0,projects:[{name:"Hierarchy regression",nodes}]}));
  });
  await page.reload();
  await row(2).waitFor();
 };
 await page.evaluate(()=>{
  localStorage.setItem("roprofile.ui-editor.projects.v2",JSON.stringify({current:0,projects:[{name:"Overlapping controls",nodes:[
   {id:1,kind:"ImageLabel",parent:null,x:50,y:50,width:200,height:100,radius:0},
   {id:2,kind:"TextButton",parent:1,x:0,y:0,width:200,height:100,radius:0,transparency:1},
   {id:3,kind:"ImageLabel",parent:1,x:20,y:20,visible:false,radius:0}
  ]}]}));
 });
 await page.reload();
 await toolbarAction("Move tool");
 await row(1).click();
 const cover=page.locator('#ui-editor-stage [data-node="2"]');
 const overlap=await cover.boundingBox();
 await page.mouse.move(overlap.x+overlap.width*.3,overlap.y+overlap.height*.3);
 await page.keyboard.down("Shift");
 await page.mouse.down();await page.mouse.move(overlap.x+overlap.width*.3+55,overlap.y+overlap.height*.3+15,{steps:6});
 await page.mouse.up();await page.keyboard.up("Shift");
 const nodeState=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("roprofile.ui-editor.projects.v2")).projects[0].nodes);
 let changed=await nodeState();
 assert.ok(changed.find(node=>node.id===1).x>50);
 assert.equal(changed.find(node=>node.id===2).x,0);
 await button("Show object",row(3).locator("..")).click();
 assert.equal((await nodeState()).find(node=>node.id===3).visible,true);
 assert.ok(await page.locator('#ui-editor-stage [data-node="3"]').isVisible());
 await toolbarAction("Undo");
 assert.equal((await nodeState()).find(node=>node.id===3).visible,false);
 await setup();
 const limits=await tree.boundingBox(),first=await row(1).boundingBox(),last=await row(7).boundingBox();
 const rangeStart=first.y+first.height/2,rangeEnd=last.y+last.height+18;
 assert.ok(rangeEnd<limits.y+limits.height,"Empty space below Explorer rows must be selectable");
 const startX=limits.x+4,endX=limits.x+36;
 async function explorerMarquee(from,to){
  await page.mouse.move(startX,from);await page.mouse.down();
  await page.mouse.move(endX,to,{steps:12});
  await page.waitForFunction(()=>document.querySelectorAll("#ui-editor-tree .is-marquee-match").length>=3);
  await page.mouse.up();
  const pressed=tree.locator('[data-node][aria-pressed="true"]');
  assert.ok(await pressed.count()>=3);
  assert.ok(await row(7).getAttribute("aria-pressed")==="true");
 }
 await explorerMarquee(rangeEnd,rangeStart);
 await page.keyboard.press("Escape");
 await explorerMarquee(rangeStart,rangeEnd);
 await row(1).click();await row(7).click({modifiers:["Shift"]});
 assert.ok(await tree.locator('[data-node][aria-pressed="true"]').count()>5);
 await row(7).click({modifiers:["Control"]});
 assert.equal(await row(7).getAttribute("aria-pressed"),"false");
 await page.evaluate(()=>{
  const key="roprofile.ui-editor.projects.v2",data=JSON.parse(localStorage.getItem(key));
  for(let id=20;id<38;id++)data.projects[0].nodes.push({id,kind:"TextLabel",parent:1,name:"Scroll row "+id});
  localStorage.setItem(key,JSON.stringify(data));
 });
 await page.reload();
 await row(1).waitFor();
 const scrollArea=await tree.boundingBox();
 await page.mouse.move(scrollArea.x+4,scrollArea.y+65);await page.mouse.down();
 await page.mouse.move(scrollArea.x+65,scrollArea.y+160,{steps:6});
 await page.mouse.wheel(0,300);
 await page.waitForFunction(()=>document.querySelector("#ui-editor-tree").scrollTop>70);
 await page.mouse.move(scrollArea.x+66,scrollArea.y+180,{steps:5});
 assert.ok(await tree.locator(".is-marquee-match").count()>4);
 await page.mouse.up();
 assert.ok(await tree.locator('[data-node][aria-pressed="true"]').count()>4);
 await setup();
 const parents=async()=>page.evaluate(()=>{
  const saved=JSON.parse(localStorage.getItem("roprofile.ui-editor.projects.v2"));
  return Object.fromEntries(saved.projects[saved.current].nodes.filter(node=>!node.props).map(({id,parent})=>[id,parent]));
 });
 async function drag(source,target,mode){
  const targetRow=row(target).locator("..");
  const {width,height}=await targetRow.boundingBox();
  await row(source).dragTo(targetRow,{targetPosition:{x:width-10,y:mode==="before"?2:mode==="after"?height-2:height/2}});
 }
 await drag(2,4,"inside");
 assert.deepEqual(await parents(),{1:null,2:4,3:1,4:null,5:4,6:1,7:6});
 assert.match(await code(),/element2\.Parent = element4/);
 await button("Undo",page.locator(".ui-editor-toolbar")).click();assert.equal((await parents())[2],1);
 await button("Redo",page.locator(".ui-editor-toolbar")).click();assert.equal((await parents())[2],4);
 await drag(6,5,"inside");
 assert.equal((await parents())[6],5);assert.equal((await parents())[7],6);assert.equal((await parents())[5],4);
 await drag(2,1,"before");
 assert.deepEqual(await tree.locator(".ui-editor-tree-row:not([data-component]) [data-node]").evaluateAll(rows=>rows.map(row=>row.dataset.node)),["2","1","3","4","5","6","7"]);
 await drag(2,4,"after");
 assert.deepEqual(await tree.locator(".ui-editor-tree-row:not([data-component]) [data-node]").evaluateAll(rows=>rows.map(row=>row.dataset.node)),["1","3","4","5","6","7","2"]);
 await row(2).click();await row(3).click({modifiers:["Control"]});
 await drag(2,5,"inside");
 assert.equal((await parents())[2],5);assert.equal((await parents())[3],5);
 assert.equal((await parents())[5],4);
 const beforeRename=await code();
 await menu("File","Rename project");
 const projectRename=dialog("Rename project");
 const projectName=projectRename.getByRole("textbox");
 const originalName=await projectName.inputValue();
 await projectName.fill("Cancelled project title");
 await projectName.press("Escape");
 await projectRename.waitFor({state:"detached"});
 await menu("File","Rename project");
 assert.equal(await projectName.inputValue(),originalName);
 await button("Cancel",projectRename).click();
 await projectRename.waitFor({state:"detached"});
 await menu("Edit","Rename object");
 const objectRename=dialog("Rename object");
 await objectRename.getByRole("textbox").fill("Cancelled object title");
 await button("Cancel",objectRename).click();
 await objectRename.waitFor({state:"detached"});
 for(const value of ["   ",await row(3).textContent()]){
  await menu("Edit","Rename object");
  const input=objectRename.getByRole("textbox");
  await input.fill(value.trim()===""?value:await input.inputValue());
  await input.press("Enter");
  await objectRename.waitFor({state:"detached"});
  assert.equal(await code(),beforeRename);
 }
 const steady=await workspace.boundingBox();
 await menu("Edit","Rename object");
 await objectRename.getByRole("textbox").fill("Renamed through dialog");
 await objectRename.getByRole("textbox").press("Enter");
 await objectRename.waitFor({state:"detached"});
 assert.match(await code(),/Renamed through dialog/);
 assert.deepEqual(await workspace.boundingBox(),steady);
 await button("Undo",toolbar).click();
 assert.equal(await code(),beforeRename);
 await row(3).press("Shift+F10");
 await page.locator(".ui-editor-context:popover-open").waitFor();
 await page.keyboard.press("Escape");
 await button("Editor settings").click();
 const settings=dialog("Editor settings");
 await settings.getByLabel("Density",{exact:true}).selectOption("Compact");
 await settings.getByLabel("Interface scale (%)").fill("115");
 await settings.getByLabel("Interface scale (%)").blur();
 await button("Toolbar",settings).click();
 assert.equal(await settings.getByLabel("Toolbar mode").inputValue(),"Classic");
 await settings.getByLabel("Toolbar mode").selectOption("Compact");
 assert.equal(await workspace.getAttribute("data-toolbar-mode"),"Compact");
 assert.equal(await toolbar.locator('[data-tool="move"] .ui-editor-action-label').isVisible(),false);
 await settings.getByLabel("Toolbar mode").selectOption("Large");
 assert.equal(await workspace.getAttribute("data-toolbar-mode"),"Large");
 await capture("RoProfile-Editor-Settings-1366");
 await button("Customize Toolbar",settings).click();
 const toolbarCustomizer=dialog("Customize Toolbar");
 await capture("RoProfile-Customize-Toolbar");
 const showMove=toolbarCustomizer.getByRole("checkbox",{name:"Move tool",exact:true});
 await showMove.uncheck();
 assert.equal(await toolbar.locator('[data-tool="move"]').getAttribute("hidden"),"");
 await button("Cancel",toolbarCustomizer).click();
 await toolbarCustomizer.waitFor({state:"detached"});
 assert.equal(await toolbar.locator('[data-tool="move"]').getAttribute("hidden"),null);
 await button("Customize Toolbar",settings).click();
 const toolbarExport=await code();
 const firstToolbarGroup=toolbarCustomizer.locator("fieldset").first();
 const firstGroupName=await firstToolbarGroup.locator("legend").textContent();
 await button("Move group down",firstToolbarGroup).click();
 assert.notEqual(await firstToolbarGroup.locator("legend").textContent(),firstGroupName);
 await firstToolbarGroup.getByRole("checkbox",{name:"Show group separator"}).uncheck();
 await showMove.uncheck();
 await button("Apply",toolbarCustomizer).click();
 await toolbarCustomizer.waitFor({state:"detached"});
 assert.equal(await code(),toolbarExport);
 await button("Properties",settings).click();
 await settings.getByLabel("Show property types").check();
 await settings.getByLabel("Show read-only properties").check();
 await settings.getByLabel("Remember expanded property categories").check();
 await settings.getByLabel("Drag property labels to adjust numbers").check();
 await settings.getByLabel("Highlight modified properties").check();
 await settings.getByLabel("Show advanced properties").uncheck();
 await settings.getByLabel("Show advanced properties").check();
 await settings.getByLabel("Property row density").selectOption("Compact");
 await capture("RoProfile-Advanced-Properties");
 await button("Customize Properties",settings).click();
 const propertiesCustomizer=dialog("Customize Properties");
 await capture("RoProfile-Customize-Properties");
 await button("Add category",propertiesCustomizer).click();
 const category=propertiesCustomizer.locator("fieldset").filter({has:page.getByLabel("Category name",{exact:true})});
 await category.getByLabel("Category name",{exact:true}).fill("Geometry QA");
 await category.getByLabel("Category name",{exact:true}).blur();
 const propertyRow=propertiesCustomizer.locator(".ui-editor-layout-row").filter({has:page.locator('input[name="rotation"]')});
 const propertyDrag=await page.evaluateHandle(()=>new DataTransfer());
 await propertyRow.dispatchEvent("dragstart",{dataTransfer:propertyDrag});
 await category.dispatchEvent("dragover",{dataTransfer:propertyDrag});
 await category.dispatchEvent("drop",{dataTransfer:propertyDrag});
 await category.locator('input[name="rotation"]').waitFor();
 await capture("RoProfile-Properties-Cross-Category");
 const exportBeforeLayout=await code();
 await button("Apply",propertiesCustomizer).click();
 assert.equal(await code(),exportBeforeLayout);
 const customInspector=page.locator("#ui-editor-inspector details").filter({hasText:"Geometry QA"});
 assert.equal(await customInspector.locator('input[name="rotation"]').count(),1);
 await propertiesCustomizer.waitFor({state:"detached"});
 await button("Canvas",settings).click();
 await settings.getByLabel("Show AnchorPoint Indicator").check();
 await settings.getByLabel("Show Distance Indicators").check();
 await capture("RoProfile-Canvas-Settings");
 await close("Editor settings");
 await customInspector.locator("summary").click();
 const rotation=customInspector.locator('input[name="rotation"]');
 const caption=rotation.locator("..").locator("span").first();
 await caption.scrollIntoViewIfNeeded();
 const captionBox=await caption.boundingBox();
 const previousRotation=Number(await rotation.inputValue());
 await page.mouse.move(captionBox.x+4,captionBox.y+captionBox.height/2);
 await page.mouse.down();await page.mouse.move(captionBox.x+29,captionBox.y+captionBox.height/2,{steps:5});await page.mouse.up();
 assert.equal(Number(await rotation.inputValue()),previousRotation+5);
 await rotation.focus();await rotation.press("Alt+ArrowUp");
 assert.equal(await rotation.evaluate(input=>input===document.activeElement),false);
 const readOnly=page.locator("#ui-editor-inspector details").filter({hasText:"Read-only properties"});
 await readOnly.locator("summary").click();
 await readOnly.getByText("AbsoluteSize",{exact:true}).waitFor();
 await capture("RoProfile-Read-Only-Properties");
 const edit=page.locator(".ui-editor-menus details").nth(1);
 await edit.locator(":scope>summary").click();
 const alignment=edit.locator(".ui-editor-submenu summary");
 await alignment.press("ArrowRight");
 assert.equal(await edit.locator(".ui-editor-submenu").getAttribute("open"),"");
 await page.keyboard.press("Escape");await page.keyboard.press("Escape");
 await page.reload();await button("Editor settings").click();
 assert.equal(await settings.getByLabel("Density",{exact:true}).inputValue(),"Compact");
 assert.equal(await settings.getByLabel("Interface scale (%)").inputValue(),"115");
 await button("Toolbar",settings).click();
 assert.equal(await settings.getByLabel("Toolbar mode").inputValue(),"Large");
 assert.equal(await toolbar.locator('[data-tool="move"]').getAttribute("hidden"),"");
 await button("Customize Toolbar",settings).click();
 assert.notEqual(await toolbarCustomizer.locator("fieldset").first().locator("legend").textContent(),firstGroupName);
 await button("Reset to defaults",toolbarCustomizer).click();
 await button("Apply",toolbarCustomizer).click();
 await toolbarCustomizer.waitFor({state:"detached"});
 assert.equal(await toolbar.locator('[data-tool="move"]').getAttribute("hidden"),null);
 await button("Properties",settings).click();
 assert.equal(await settings.getByLabel("Show read-only properties").isChecked(),true);
 assert.equal(await customInspector.getAttribute("open"),"");
 await button("Customize Properties",settings).click();
 await button("Reset to defaults",propertiesCustomizer).click();
 await button("Cancel",propertiesCustomizer).click();
 await propertiesCustomizer.waitFor({state:"detached"});
 assert.equal(await customInspector.count(),1);
 await button("Customize Properties",settings).click();
 await button("Reset to defaults",propertiesCustomizer).click();
 await button("Apply",propertiesCustomizer).click();
 await propertiesCustomizer.waitFor({state:"detached"});
 assert.equal(await customInspector.count(),0);
 await button("Workspace",settings).click();
 await settings.getByLabel("Explorer width").fill("305");await settings.getByLabel("Explorer width").blur();
 assert.equal(await page.getByRole("separator",{name:"Resize Explorer"}).getAttribute("aria-valuenow"),"305");
 await button("Reset workspace layout",settings).click();
 assert.equal(await page.getByRole("separator",{name:"Resize Explorer"}).getAttribute("aria-valuenow"),"248");
 await button("Reset to defaults",settings).click();
 assert.equal(await workspace.getAttribute("data-toolbar-mode"),"Classic");
 await close("Editor settings");
 await menu("Insert","Insert object");
 const library=dialog("Insert object");
 await library.getByRole("searchbox").fill("imagebutton");await button("ImageButton",library).click();
 assert.match(await code(),/Instance.new\("ImageButton"\)/);
 await menu("Insert","Object templates");
 const templates=dialog("Object templates");
 assert.ok(await templates.locator(".ui-editor-template-cards button").count()>8);
 await templates.locator(".ui-editor-template-cards button").first().click();
 await capture("RoProfile-Template-Library-1366");
 await button("Insert template",templates).click();
 const beforeTemplateDrag=await tree.locator("[data-node]").count();
 await templates.locator(".ui-editor-template-cards button").first().dragTo(page.locator("#ui-editor-stage"),{targetPosition:{x:100,y:40}});
 assert.ok(await tree.locator("[data-node]").count()>beforeTemplateDrag);
 await close("Object templates");
 await menu("Insert","RoProfile Assets Library");
 const assets=dialog("RoProfile Assets Library");
 const packCard=assets.getByRole("button",{name:/Kenney UI Pack/});
 assert.ok((await packCard.boundingBox()).width>=280);
 await capture("RoProfile-Pack-Cards-1366");
 await assets.locator(".ui-editor-panel-options summary").click();
 await assets.getByRole("button",{name:"Maximize window"}).click();
 assert.ok((await assets.boundingBox()).width>1000);
 await assets.locator(".ui-editor-panel-options summary").click();
 await assets.getByRole("button",{name:"Restore window",exact:true}).click();
 await assets.locator(".ui-editor-panel-header h2").click({button:"right"});
 await button("Reset panel position",page.locator(".ui-editor-context:popover-open")).click();
 assert.equal(await assets.evaluate(panel=>panel.style.width),"");
 await assets.locator(".ui-editor-panel-options summary").click();
 await assets.getByRole("button",{name:"Maximize window"}).click();
 await assets.locator(".ui-editor-panel-options summary").click();
 await assets.getByRole("button",{name:"Reset panel position"}).click();
 assert.equal(await assets.evaluate(panel=>panel.classList.contains("is-window-maximized")),false);
 assert.equal(await assets.evaluate(panel=>panel.style.width),"");
 await assets.locator(".ui-editor-panel-options summary").click();
 await assets.getByRole("button",{name:"Maximize window"}).waitFor();
 await assets.locator(".ui-editor-panel-options summary").click();
 await packCard.click();
 await capture("RoProfile-Assets-Library-1366");
 await assets.getByRole("searchbox").fill("arrow_basic_e");
 await assets.getByRole("button",{name:"Arrow Basic Right",exact:true}).first().click();
 await assets.getByRole("button",{name:"Insert ImageLabel",exact:true}).click();
 assert.match(await code(),/rbxassetid:\/\/129881610753906/);
 await page.locator('#ui-editor-stage img[src*="Vector/Blue/arrow_basic_e.svg"]').waitFor({state:"attached"});
 const canvasStage=page.locator("#ui-editor-stage");
 const before=await canvasStage.boundingBox();
 const point={x:before.x+before.width*.4,y:before.y+before.height*.4};
 const unchanged=await code();
 await page.mouse.move(point.x,point.y);
 await page.keyboard.down("Control");
 await page.mouse.wheel(0,-100);
 await page.keyboard.up("Control");
 await page.waitForFunction(width=>document.querySelector("#ui-editor-stage").getBoundingClientRect().width>width,before.width);
 const zoomed=await canvasStage.boundingBox();
 assert.ok(Math.abs(zoomed.x+zoomed.width*.4-point.x)<2);
 assert.ok(Math.abs(zoomed.y+zoomed.height*.4-point.y)<2);
 await page.mouse.down({button:"middle"});
 await page.mouse.move(point.x+35,point.y+25,{steps:4});
 await page.mouse.up({button:"middle"});
 const panned=await canvasStage.boundingBox();
 assert.ok(Math.abs(panned.x-zoomed.x-35)<2);
 assert.equal(await code(),unchanged);
 await toolbarAction("Fit view");
 await canvasStage.locator(".ui-editor-selection-outlines span").first().waitFor();
 await capture("RoProfile-Explorer-Properties-1366");
 await tree.locator(".ui-editor-tree-root").click();
 await capture("RoProfile-ScreenGui-1366");await close("ScreenGui");
 await page.locator(".ui-editor-usage-trigger").click();
 await capture("RoProfile-Project-Usage-1366");await close("Project Usage");
 await menu("Insert","Roblox Toolbox");await capture("RoProfile-Toolbox-1366");await close("Roblox Toolbox");
 await toolbarAction("Responsive UI Toolkit");
 await capture("RoProfile-Responsive-Toolkit-1366");
 await button("Compare device previews",dialog("Responsive UI Toolkit")).click();
 assert.equal(await dialog("Compare device previews").locator("figure").count(),3);
 await capture("RoProfile-Device-Comparison-1366");
 await close("Compare device previews");
 await dialog("Responsive UI Toolkit").getByRole("button",{name:"Close",exact:true}).click();
 await toolbarAction("Grid settings");
 await page.keyboard.press("Escape");
 await tree.getByRole("button",{name:"ScreenGui",exact:true}).click();await close("ScreenGui");
 await menu("Help","Desktop shortcuts");
 const controls=dialog("Desktop shortcuts").locator(".ui-editor-panel-header :is(summary,button.ui-editor-icon-action)");
 const geometry=await controls.evaluateAll(elements=>{
  const workspace=document.querySelector("#ui-editor-workbench"),result=[];
  for(const density of ["Compact","Comfortable","Spacious"])for(const scale of [.8,1,1.25]){
   workspace.dataset.density=density;workspace.style.setProperty("--editor-ui-scale",scale);
   result.push(elements.map(element=>element.getBoundingClientRect().toJSON()));
  }
  workspace.dataset.density="Comfortable";workspace.style.setProperty("--editor-ui-scale",1);
  return result;
 });
 for(const [options,close] of geometry){
  assert.equal(options.width,options.height);
  assert.equal(close.width,close.height);
  assert.equal(close.width,options.width);
  assert.equal(close.y,options.y);
 }
 await capture("RoProfile-Desktop-Shortcuts-1366");
 await close("Desktop shortcuts");
 await row(7).click();
 const beforeContext=await code();
 await row(7).click({button:"right"});
 assert.equal(await page.locator(".ui-editor-context:popover-open").count(),1);
 await page.keyboard.press("Escape");
 assert.equal(await code(),beforeContext);
 const inspector=page.locator("#ui-editor-inspector");
 await inspector.locator("summary").filter({hasText:/^FontFace$/}).click();
 await button("Font picker",inspector).click();
 await dialog("Font picker").getByLabel("Search fonts").fill("Amatic");
 await button("Amatic SC",dialog("Font picker")).waitFor();
 await capture("RoProfile-Font-Picker-1366");
 await close("Font picker");
 const gradientHost=row(7).locator("..");
 await gradientHost.hover();
 await button("Insert child object",gradientHost).click();
 await capture("RoProfile-Insert-Object-1366");
 await button("UIGradient",dialog("Insert object")).click();
 await button("Gradient editor",page.locator(".ui-editor-component-inspector")).click();
 await capture("RoProfile-Gradient-Editor-1366");
 await button("Stop color",dialog("Gradient editor")).click();
 const picker=page.locator(".ui-editor-color-picker[open]");
 await picker.locator("input[aria-label=HEX]").fill("#123456");
 await capture("RoProfile-Color-Picker-1366");
 await button("Apply color",picker).click();
 assert.match(await code(),/18, 52, 86/);
 await close("Gradient editor");
 const specialized=page.locator(".ui-editor-component-inspector");
 assert.equal(await specialized.locator('input[name="component-Rotation"]').locator("..").getAttribute("data-property-type"),"float");
 const gradientCode=await code();
 const componentPanel=page.locator(".ui-editor-component-inspector");
 await button("Editor settings").click();
 await button("Properties",settings).click();
 await button("Customize Properties",settings).click();
 const gradientVisibility=propertiesCustomizer.getByRole("checkbox",{name:"Gradient editor",exact:true});
 await gradientVisibility.uncheck();
 await button("Apply",propertiesCustomizer).click();
 await propertiesCustomizer.waitFor({state:"detached"});
 assert.equal(await button("Gradient editor",componentPanel).count(),0);
 assert.equal(await code(),gradientCode);
 await button("Customize Properties",settings).click();
 assert.equal(await gradientVisibility.isChecked(),false);
 await button("Reset to defaults",propertiesCustomizer).click();
 await button("Apply",propertiesCustomizer).click();
 await propertiesCustomizer.waitFor({state:"detached"});
 await close("Editor settings");
 await button("Gradient editor",componentPanel).waitFor();
 await setup();
 const stage=page.locator("#ui-editor-stage");
 await button("Select tool").click();
 const frame=await stage.locator('[data-node="1"]').boundingBox(),canvas=await stage.boundingBox();
 await page.mouse.move(canvas.x+2,canvas.y+2);await page.mouse.down();
 await page.mouse.move(frame.x+frame.width+4,frame.y+frame.height+4,{steps:10});
 assert.ok(await stage.locator(".ui-editor-marquee").isVisible());
 await page.mouse.up();
 assert.equal(await row(1).getAttribute("aria-pressed"),"true");
 assert.equal(await row(2).getAttribute("aria-pressed"),"true");
 await setup();
 await toolbarAction("Fullscreen");
 await toolbarAction("Exit fullscreen");
 for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[768,1024],[390,844],[360,800]]){
  await page.setViewportSize({width,height});
  const bounds=await page.locator("#ui-editor-workbench").boundingBox();
  assert.ok(bounds.x===0&&bounds.width===width&&bounds.height===height);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.waitForFunction(()=>{const bar=document.querySelector(".ui-editor-toolbar");return bar.scrollWidth<=bar.clientWidth+1;});
  if(width===390){
   await button("More tools",toolbar).click();
   const overflow=await toolbar.locator("#ui-editor-toolbar-overflow").boundingBox();
   assert.ok(overflow.x>=0&&overflow.x+overflow.width<=width);
   await capture("RoProfile-Toolbar-Overflow-Mobile");
   await page.setViewportSize({width:360,height:740});
   await page.waitForFunction(()=>{
    const box=document.querySelector("#ui-editor-toolbar-overflow").getBoundingClientRect();
    return box.width>0&&box.left>=0&&box.right<=innerWidth&&box.bottom<=innerHeight;
   });
   await page.setViewportSize({width,height});
   await page.keyboard.press("Escape");
   await toolbarAction("Roblox Toolbox");await close("Roblox Toolbox");
   await toolbarAction("Responsive UI Toolkit");await close("Responsive UI Toolkit");
  }
  if(width!==360)await capture("RoProfile-Workspace-"+width+"x"+height);
 }
 await page.evaluate(()=>localStorage.setItem("roprofile.appearance.v1",JSON.stringify({theme:"light"})));
 await page.setViewportSize({width:1366,height:768});await page.reload();
 assert.equal(await page.locator("html").getAttribute("data-theme"),"light");
 await capture("RoProfile-Workspace-Light-1366");
 const move=toolbar.locator('[data-tool="move"]');
 await move.hover();
 const tooltip=page.locator(".ui-editor-toolbar-tip:popover-open");
 await tooltip.waitFor();
 assert.match(await tooltip.innerText(),/Move tool[\s\S]*Move selected objects\.[\s\S]*G/);
 for(const [lang,label,mode,moveLabel] of [["ru","Настройки редактора","Режим панели","Перемещение"],["uk","Налаштування редактора","Режим панелі","Переміщення"]]){
  await page.goto(origin+"/"+lang+"/studio/ui-editor/");
  await page.locator("#ui-editor-workbench .ui-editor-title-actions").getByRole("button",{name:label,exact:true}).click();
  await dialog(label).waitFor();
  assert.equal(await dialog(label).getByLabel(mode).inputValue(),"Classic");
  assert.equal(await toolbar.locator('[data-tool="move"] .ui-editor-action-label').textContent(),moveLabel);
 }
 await page.goto(origin+"/studio/ui-editor/?workspace=1");
 await page.evaluate(async()=>{
  const {makeNode,makeComponent}=await import("/assets/studio-editor-core.mjs");
  const key="roprofile.ui-editor.projects.v2";
  const nodes=[
   {...makeNode(101,"Frame",null),x:50,y:50,rotation:17,clip:true},
   {...makeNode(102,"ImageButton",101),x:60,y:40,width:160,height:100,rotation:-28,anchorX:.25,anchorY:.5},
   makeComponent(103,"UIScale",102,{Scale:1.25})
  ];
  localStorage.setItem(key,JSON.stringify({current:0,projects:[{name:"Nested transform regression",nodes}]}));
 });
 await page.reload();
 await row(102).click();
 const transformed=page.locator('#ui-editor-stage [data-node="102"]');
 const mark=page.locator(".ui-editor-selection-outlines .is-primary");
 const a=await transformed.boundingBox(),b=await mark.boundingBox();
 for(const key of ["x","y","width","height"])assert.ok(Math.abs(a[key]-b[key])<1,key);
 await menu("Insert","RoProfile Assets Library");
 const packDialog=dialog("RoProfile Assets Library");
 await packDialog.getByRole("button",{name:/Kenney UI Pack/}).click();
 await packDialog.getByRole("searchbox").fill("129881610753906");
 const card=packDialog.getByRole("button",{name:"Arrow Basic Right",exact:true});
 const transfer=await page.evaluateHandle(()=>new DataTransfer());
 await card.dispatchEvent("dragstart",{dataTransfer:transfer});
 await transformed.dispatchEvent("dragover",{dataTransfer:transfer,clientX:a.x+a.width/2,clientY:a.y+a.height/2});
 assert.ok(await transformed.evaluate(el=>el.classList.contains("is-library-drop-target")));
 await transformed.dispatchEvent("drop",{dataTransfer:transfer,clientX:a.x+a.width/2,clientY:a.y+a.height/2});
 const inserted=await page.evaluate(()=>{
  const data=JSON.parse(localStorage.getItem("roprofile.ui-editor.projects.v2"));
  return data.projects[0].nodes.find(node=>node.image==="129881610753906");
 });
 assert.equal(inserted.parent,102);
 assert.ok(Math.abs(inserted.x-80)<=1&&Math.abs(inserted.y-50)<=1,"DragEvent rounds client coordinates to CSS pixels");
 await menu("Insert","Object templates");
 const nestedTemplate=dialog("Object templates").locator(".ui-editor-template-cards button").first();
 const templateTransfer=await page.evaluateHandle(()=>new DataTransfer());
 await nestedTemplate.dispatchEvent("dragstart",{dataTransfer:templateTransfer});
 await transformed.dispatchEvent("drop",{dataTransfer:templateTransfer,clientX:a.x+a.width/2,clientY:a.y+a.height/2});
 const directChildren=await page.evaluate(()=>JSON.parse(localStorage.getItem("roprofile.ui-editor.projects.v2"))
  .projects[0].nodes.filter(node=>node.parent===102&&!node.props&&node.image!=="129881610753906").length);
 assert.equal(directChildren,1,"Canvas drop nests the template in the ImageButton");
 await close("Object templates");
 await row(102).click();
 const anchorMarker=page.locator(".ui-editor-anchor-marker");
 await anchorMarker.waitFor();
 const anchorError=await transformed.evaluate(element=>{
  const marker=element.closest("#ui-editor-stage").querySelector(".ui-editor-anchor-marker").getBoundingClientRect();
  const probe=document.createElement("span");
  Object.assign(probe.style,{position:"absolute",left:"25%",top:"50%",width:0,height:0});
  element.append(probe);const expected=probe.getBoundingClientRect();probe.remove();
  return Math.hypot(marker.x+marker.width/2-expected.x,marker.y+marker.height/2-expected.y);
 });
 assert.ok(anchorError<2,`AnchorPoint error: ${anchorError}px`);
 await row(101).click();
 const overlayExport=await code();
 await button("Editor settings").click();await button("Canvas",settings).click();
 const sizeOverlay=page.locator(".ui-editor-measure-size");
 const distanceOverlay=page.locator(".ui-editor-measure-distance");
 await settings.getByLabel("Show Distance Indicators").check();
 await settings.getByLabel("Show AnchorPoint Indicator").uncheck();
 assert.equal(await anchorMarker.count(),0);
 await sizeOverlay.waitFor();
 await settings.getByLabel("Show AnchorPoint Indicator").check();
 await settings.getByLabel("Show Object Dimensions").uncheck();
 assert.equal(await sizeOverlay.count(),0);
 assert.ok(await distanceOverlay.count()>0);
 await settings.getByLabel("Show Object Dimensions").check();
 await settings.getByLabel("Show Distance Indicators").uncheck();
 assert.equal(await distanceOverlay.count(),0);
 await sizeOverlay.waitFor();
 await settings.getByLabel("Show Distance Indicators").check();
 await close("Editor settings");
 assert.equal(await code(),overlayExport);
 await row(102).click();
 await menu("View","Preview mode");
 await anchorMarker.waitFor({state:"detached"});
 assert.equal(await page.locator(".ui-editor-measurements").count(),0);
 await menu("View","Preview mode");
 await page.locator(".ui-editor-measure-size").waitFor();
 await menu("View","Toggle rulers");
 const ruler=page.locator('.ui-editor-rulers>[data-axis="x"]');
 const rulerBox=await ruler.boundingBox();
 await page.mouse.move(rulerBox.x+rulerBox.width*.25,rulerBox.y+6);
 await page.mouse.down();
 await page.mouse.move(rulerBox.x+rulerBox.width*.4,rulerBox.y+60,{steps:8});
 await page.mouse.up();
 const guide=button("Vertical guide");
 assert.ok(Math.abs(parseFloat(await guide.evaluate(el=>el.style.left))-40)<1);
 await menu("View","Preview mode");
 await guide.waitFor({state:"detached"});
 await menu("View","Preview mode");
 await guide.waitFor();
 await capture("RoProfile-Persistent-Guide");
 await page.reload();
 await menu("View","Toggle rulers");
 assert.ok(Math.abs(parseFloat(await guide.evaluate(el=>el.style.left))-40)<1);
 await guide.press("Delete");
 await guide.waitFor({state:"detached"});
 await button("Add horizontal guide").press("Enter");
 const horizontalGuide=button("Horizontal guide");
 assert.equal(await horizontalGuide.evaluate(el=>el===document.activeElement),true);
 await horizontalGuide.press("Shift+ArrowDown");
 assert.ok(parseFloat(await horizontalGuide.evaluate(el=>el.style.top))>50);
 await horizontalGuide.press("Delete");
 await row(102).click();
 await capture("RoProfile-AnchorPoint-Indicator");
 await capture("RoProfile-Rotated-Selection-1366");
 const roundTrip=await page.evaluate(async()=>{
  const {makeNode,navigationLinks}=await import("/assets/studio-editor-core.mjs");
  const {exportRbxmx,importRbxmx}=await import("/assets/studio-editor-rbxmx.mjs");
  const source=[makeNode(20,"TextButton",null),makeNode(33,"TextButton",null)];
  for(const node of source)node.radius=0;
  for(const key of navigationLinks){source[0][key]=33;source[1][key]=20;}
  const imported=importRbxmx(exportRbxmx(source),{objects:true}).nodes.filter(node=>node.kind==="TextButton");
  localStorage.setItem("roprofile.ui-editor.projects.v2",JSON.stringify({current:0,projects:[{name:"Navigation round trip",nodes:imported}]}));
  return imported.map(node=>navigationLinks.map(key=>node[key]));
 });
 assert.deepEqual(roundTrip,[[2,2,2,2],[1,1,1,1]]);
 await page.reload();
 await menu("View","Preview mode");
 const firstPreview=page.locator('#ui-editor-stage [data-node="1"]');
 const secondPreview=page.locator('#ui-editor-stage [data-node="2"]');
 for(const direction of ["Up","Down","Left","Right"]){
  await firstPreview.focus();await firstPreview.press("Arrow"+direction);
  assert.equal(await secondPreview.evaluate(element=>document.activeElement===element),true,direction);
 }
 await capture("RoProfile-NextSelection-Preview");
 await menu("View","Preview mode");
 await menu("Help","What's New");
 await dialog("What's New").getByRole("heading",{name:"Editor workspace refinements",exact:true}).waitFor();
 const history=dialog("What's New").getByRole("combobox",{name:"Release history"});
 await history.selectOption("workspace-assets");
 await dialog("What's New").getByRole("heading",{name:"Workspace & Assets Library",exact:true}).waitFor();
 await history.selectOption("post-release-refinement");
 await dialog("What's New").getByRole("heading",{name:"Editor workspace refinements",exact:true}).waitFor();
 await close("What's New");
 for(const [prefix,help,label,title] of [
  ["","Help","What's New","Editor workspace refinements"],
  ["/ru","Помощь","Что нового","Доработки редактора интерфейса"],
  ["/uk","Довідка","Що нового","Доробки редактора інтерфейсу"]
 ]){
  await page.goto(origin+prefix+"/studio/ui-editor/?workspace=1");
  const helpMenu=page.locator(".ui-editor-menus details").last();
  await helpMenu.locator("summary").click();
  await page.evaluate(lang=>{document.documentElement.lang=lang;} ,prefix==="/ru"?"en":"ru");
  await button(label,helpMenu).click();
  await dialog(label).getByRole("heading",{name:title,exact:true}).waitFor();
  await capture("RoProfile-Whats-New-"+(prefix.slice(1)||"en"));
  await page.keyboard.press("Escape");
 }
 await page.goto(origin+"/studio/ui-editor/?workspace=1");
 await menu("View","Animation Editor");
 const animation=dialog("Animation Editor");
 await button("New animation",animation).click();
 await animation.locator('[name="animation-property"]').selectOption("Rotation");
 await button("Record keyframe",animation).click();
 await button("End of animation",animation).click();
 await button("Record keyframe",animation).click();
 await button("Rotation · 1000 ms",animation).click();
 await animation.locator('[name="key-value-0"]').fill("90");
 await button("Save keyframe",animation).click();
 await button("Rotation · 1000 ms",animation).click();
 const clipTarget=await animation.locator('[name="animation-target"]').inputValue();
 const posedLayer=page.locator(`#ui-editor-stage [data-node="${clipTarget}"]`);
 assert.match(await posedLayer.evaluate(layer=>layer.style.transform),/90deg/);
 await button("Stop",animation).click();
 assert.doesNotMatch(await posedLayer.evaluate(layer=>layer.style.transform),/90deg/);
 await close("Animation Editor");
 await menu("Insert","Insert object");
 await button("LocalScript",dialog("Insert object")).click();
 await page.locator('#ui-editor-tree [data-node][aria-pressed="true"]').dblclick();
 const script=dialog(/Script Editor/);
 await script.getByRole("textbox",{name:"Luau source"}).fill('print("ready")');
 await button("Save script",script).click();
 await script.getByRole("status").filter({hasText:"Saved"}).waitFor();
 await page.keyboard.press("Escape");
 const phone=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 try{
  const mobile=await phone.newPage();
  await mobile.goto(origin+"/studio/ui-editor/?workspace=1");
  const warning=mobile.getByRole("dialog",{name:"Best experienced on desktop"});
  await warning.getByRole("checkbox").check();
  await mobile.screenshot({path:resolve(output,"RoProfile-Mobile-Notice.png")});
  assert.equal(await mobile.getByRole("dialog",{name:"What's New"}).count(),0);
  await warning.getByRole("button",{name:"Continue anyway"}).click();
  const news=mobile.getByRole("dialog",{name:"What's New"});
  await news.getByRole("heading",{name:"Editor workspace refinements",exact:true}).waitFor();
  await news.getByRole("button",{name:"Start creating",exact:true}).click();
  await mobile.reload();
  await mobile.locator(".is-launched .ui-editor-toolbar").waitFor();
  assert.equal(await warning.count(),0);
  assert.equal(await news.count(),0);
 }finally{await phone.close();}
 assert.deepEqual(errors,[]);
 console.log("Editor workspace: hierarchy, grouped drops, Undo/Redo, settings persistence, templates, panels, marquee and six viewport sizes passed.");
}finally{
 await browser?.close();
 server.kill();
}

// Run the cross-locale window matrix in the existing CI workspace job.
if(process.env.CI==="true")await import("./audit-editor-windows.mjs");
