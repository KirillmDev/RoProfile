import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import {resolve} from "node:path";
import {chromium} from "playwright";
import {tr} from "../docs/assets/locales.mjs";

const port=Number(process.env.ROPROFILE_AUDIT_PORT??8119);
const origin="http://127.0.0.1:"+port;
const output=resolve("audit-screenshots/editor-windows");
const server=spawn(process.execPath,["scripts/preview-ui-editor.mjs"],{
 env:{...process.env,ROPROFILE_PREVIEW_PORT:String(port)},stdio:["ignore","pipe","inherit"]
});
let browser;
try{
 await new Promise((resolve,reject)=>{
  server.stdout.once("data",resolve);
  server.once("error",reject);
  server.once("exit",code=>reject(Error("Preview exited: "+code)));
 });
 await mkdir(output,{recursive:true});
 browser=await chromium.launch();
 const profiles=[[360,800],[390,844],[768,1024],[1366,768],[1920,1080]];
 const cases=["en","ru","uk"].flatMap(locale=>["dark","light"].flatMap(theme=>
  profiles.map(([width,height])=>({locale,theme,width,height}))))
  .filter(({locale,theme,width})=>!process.env.ROPROFILE_WINDOW_CASE||
   [locale,theme,width].join("-").includes(process.env.ROPROFILE_WINDOW_CASE));
 const results=[];
 async function audit({locale,theme,width,height}){
  const id=[locale,theme,width].join("-");
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<500});
  try{
   const errors=[];
   page.on("pageerror",error=>errors.push(error.message));
   page.setDefaultTimeout(9000);
   await page.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   await page.addInitScript(theme=>{
    localStorage.setItem("roprofile.appearance.v1",JSON.stringify({theme}));
    localStorage.setItem("roprofile.editor.release.seen","post-release-refinement");
    localStorage.setItem("roprofile.editor.mobile.dismissed","1");
    localStorage.setItem("roprofile.ui-editor.projects.v2",JSON.stringify({current:0,projects:[{name:"Window QA",nodes:[
     {id:1,kind:"TextLabel",parent:null,name:"Window QA text",text:"Sample"},
     {id:2,kind:"UIGradient",parent:1,name:"Window QA gradient",props:{}}
    ]}]}));
   },theme);
   await page.goto(origin+(locale==="en"?"":"/"+locale)+"/studio/ui-editor/?workspace=1");
   const workspace=page.locator("#ui-editor-workbench");
   const label=name=>tr(locale,name);
   const button=(name,scope=workspace)=>scope.getByRole("button",{name:label(name),exact:true});
   const panel=name=>workspace.getByRole("dialog",{name:label(name),exact:true});
   async function menu(name,command){
    const localized=label("Editor "+name);
    const title=localized==="Editor "+name?name:localized;
    const summary=workspace.getByText(title,{exact:true}).and(workspace.locator(".ui-editor-menus>details>summary"));
    await summary.click();
    await button(command,summary.locator("..")).click();
   }
   async function toolbar(name){
    const bar=workspace.locator(".ui-editor-toolbar");
    const target=button(name,bar);
    if(!await target.isVisible())await button("More tools",bar).click();
    await target.click();
   }
   async function check(name,{close=true,closeName="Close",capture=true}={}){
    const window=panel(name);
    await window.waitFor();
    const box=await window.boundingBox();
    assert.ok(box&&box.x>=-1&&box.y>=-1&&box.x+box.width<=width+1&&box.y+box.height<=height+1,
     `${id} ${name} bounds ${JSON.stringify(box)}`);
    if(await window.evaluate(el=>el.matches(".ui-editor-floating:not(:modal,.is-docked)"))){
     const grip=window.locator('.ui-editor-window-grip[data-edge="se"]');
     await grip.waitFor();
     const aligned=()=>window.evaluate(el=>{
      const grip=el.querySelector('[data-edge="se"]'),corner=grip.getBoundingClientRect(),outer=el.getBoundingClientRect();
      return Math.abs(corner.right-outer.right)<1&&Math.abs(corner.bottom-outer.bottom)<1&&
       document.elementFromPoint(corner.right-5,corner.bottom-5)===grip;
     });
     assert.ok(await aligned(),`${id} ${name} outer resize grip`);
     await window.evaluate(el=>{el.scrollTop=el.scrollHeight;});
     assert.ok(await aligned(),`${id} ${name} resize grip after scrolling`);
     await window.evaluate(el=>{el.scrollTop=0;});
    }
    const dismiss=button(closeName,window);
    assert.ok(await dismiss.isVisible(),`${id} ${name} missing ${closeName}`);
    if(capture&&[390,1366].includes(width))await window.screenshot({path:resolve(output,`${id}-${name.replaceAll(/[^a-z0-9]+/gi,"-")}.png`),animations:"disabled"});
    if(close){await dismiss.click();await window.waitFor({state:"hidden"});}
   }
   assert.equal(await page.locator("html").getAttribute("data-theme"),theme);
   const plus=button("Insert child object",workspace.locator('#ui-editor-tree [data-node="1"]').locator(".."));
   const [dX,dY]=await plus.evaluate(el=>{
    const a=el.getBoundingClientRect(),b=el.querySelector(".rp-tool-icon").getBoundingClientRect();
    return [a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2];
   });
   assert.ok(Math.abs(dX)<.6&&Math.abs(dY)<.6,`${id} plus icon offset: ${dX}, ${dY}`);
   const bar=workspace.locator(".ui-editor-toolbar");
   for(const [name,caption] of [["RoProfile Assets Library","Asset Library"],["Roblox Toolbox","Roblox resources"]]){
    const copy=bar.locator("button").filter({has:page.locator(".ui-editor-action-label",{hasText:label(caption)})});
    assert.equal(await copy.getAttribute("aria-label"),label(name));
   }
   await menu("Help","What's New");
   const news=panel("What's New"),dismissNews=button("Close",news);
   const geometry=()=>dismissNews.evaluate(el=>{
    const a=el.getBoundingClientRect(),b=el.firstElementChild.getBoundingClientRect();
    return [a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2];
   });
   for(const scale of [.8,1,1.25]){
    await workspace.evaluate((el,value)=>el.style.setProperty("--editor-ui-scale",value),scale);
    await dismissNews.hover();
    for(const state of ["hover","focus","active"]){
     if(state==="focus")await dismissNews.focus();
     if(state==="active")await page.mouse.down();
     const [x,y]=await geometry();
     assert.ok(Math.abs(x)<.6&&Math.abs(y)<.6,`${id} news icon ${scale} ${state}: ${x}, ${y}`);
     if(state==="active"){await page.mouse.move(1,1);await page.mouse.up();}
    }
   }
   await workspace.evaluate(el=>el.style.removeProperty("--editor-ui-scale"));
   const scroll=await news.evaluate(el=>{
    el.style.maxHeight="360px";
    const body=el.querySelector(".ui-editor-news-body"),header=el.firstElementChild,footer=el.lastElementChild;
    const before=[header.getBoundingClientRect().top,footer.getBoundingClientRect().bottom];
    body.scrollTop=body.scrollHeight;
    const result={moved:body.scrollTop,outer:el.scrollTop,before,after:[header.getBoundingClientRect().top,footer.getBoundingClientRect().bottom]};
    el.style.removeProperty("max-height");
    return result;
   });
   assert.ok(scroll.moved>0,`${id} news content scroll`);
   assert.equal(scroll.outer,0);
   assert.deepEqual(scroll.after,scroll.before);
   await check("What's New");
   await menu("Help","Editor settings");
   await check("Editor settings",{close:false});
   if(id==="en-dark-1366"){
    const settings=panel("Editor settings"),before=await settings.boundingBox();
    const grip=await settings.locator('[data-edge="se"]').boundingBox();
    await page.mouse.move(grip.x+grip.width-5,grip.y+grip.height-5);
    await page.mouse.down();
    await page.mouse.move(grip.x+grip.width-37,grip.y+grip.height-5,{steps:5});
    await page.mouse.up();
    const after=await settings.boundingBox();
    assert.ok(Math.abs(before.width-after.width-32)<2,"Outer corner resizes the dialog");
   }
   if(locale!=="en")assert.ok(await panel("Editor settings").getByLabel(label("Density"),{exact:true}).isVisible());
   await button("Toolbar",panel("Editor settings")).click();
   await button("Customize Toolbar",panel("Editor settings")).click();
   if(locale!=="en")assert.ok(await button("Apply",panel("Customize Toolbar")).isVisible());
   await check("Customize Toolbar",{closeName:"Cancel"});
   await button("Properties",panel("Editor settings")).click();
   await button("Customize Properties",panel("Editor settings")).click();
   await check("Customize Properties",{closeName:"Cancel"});
   await button("Close",panel("Editor settings")).click();
   for(const name of ["Object templates","Insert object","Roblox Toolbox","RoProfile Assets Library"]){
    await menu("Insert",name);await check(name);
   }
   if([390,1366].includes(width)){
    await menu("View","Animation Editor");await check("Animation Editor");
    await menu("View","Visual Logic Editor");await check("Visual Logic Editor");
   }
   await menu("Help","Desktop shortcuts");await check("Desktop shortcuts");
   await workspace.locator(".ui-editor-tree-root").click();await check("ScreenGui");
   await workspace.locator(".ui-editor-usage-trigger").click();await check("Project Usage");
   await toolbar("Responsive UI Toolkit");await check("Responsive UI Toolkit",{close:false});
   await button("Compare device previews",panel("Responsive UI Toolkit")).click();
   await check("Compare device previews");await check("Responsive UI Toolkit",{capture:false});
   await menu("File","Rename project");await check("Rename project",{closeName:"Cancel"});
   await workspace.locator('#ui-editor-tree [data-node="1"]').click();
   await menu("Edit","Rename object");await check("Rename object",{closeName:"Cancel"});
   const inspector=workspace.locator("#ui-editor-inspector");
   await inspector.getByText("FontFace",{exact:true}).click();
   await button("Font picker",inspector).click();await check("Font picker");
   await workspace.locator('#ui-editor-tree [data-node="2"]').click();
   await button("Gradient editor",workspace.locator(".ui-editor-component-inspector")).click();
   await check("Gradient editor",{close:false});
   await button("Stop color",panel("Gradient editor")).click();
   const picker=workspace.locator(".ui-editor-color-picker[open]");
   await picker.waitFor();
   const bounds=await picker.boundingBox();
   assert.ok(bounds.x>=-1&&bounds.y>=-1&&bounds.x+bounds.width<=width+1&&bounds.y+bounds.height<=height+1,
    `${id} Color picker bounds ${JSON.stringify(bounds)}`);
   if([390,1366].includes(width))await picker.screenshot({path:resolve(output,`${id}-Color-picker.png`),animations:"disabled"});
   await picker.getByRole("button",{name:label("Cancel"),exact:true}).click();
   await check("Gradient editor",{capture:false});
   assert.deepEqual(errors,[]);
   console.log("Window matrix passed:",id);
  }catch(error){console.error(id,error.message);results.push(Error(id+": "+error.message,{cause:error}));}
  finally{await page.close();}
 }
 for(let i=0;i<cases.length;i+=4)await Promise.all(cases.slice(i,i+4).map(audit));
 if(results.length)throw new AggregateError(results,"Window matrix failed");
 console.log("Editor windows:",cases.length,"locale/theme/viewport combinations passed.");
}finally{
 await browser?.close();
 server.kill();
}
