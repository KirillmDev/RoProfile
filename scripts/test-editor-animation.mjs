import test from "node:test";
import assert from "node:assert/strict";
import {makeNode} from "../docs/assets/studio-editor-core.mjs";
import {encodeProject,decodeProject,encodeLuauProject,decodeLuauProject} from "../docs/assets/studio-editor-projects.mjs";
import {sampleAnimation} from "../docs/assets/studio-editor-animation.mjs";

test("RPUI animation tracks use IDs and leave base nodes untouched",()=>{
 const node=makeNode(3,"Frame",null);
 const clip={id:"fe592331-ae24-4a4b-b6fd-cff59b9b2568",name:"Entry",group:"Menus",duration:1000,
  tracks:[{target:3,property:"Rotation",keys:[{time:0,values:[0]},{time:1000,values:[90]}]}]};
 assert.equal(JSON.parse(encodeProject("project","Legacy",[node])).version,9);
 const saved=encodeProject("project","Animated",[{...node,name:"Renamed"}],null,null,2,[clip]);
 const loaded=decodeProject(saved);
 assert.deepEqual(loaded.animations,[clip]);
 const luau=encodeLuauProject("Animated",[node],null,null,[clip]);
 assert.match(luau,/TweenService:Create/);
 assert.deepEqual(decodeLuauProject(luau).animations,[clip]);
 assert.equal(sampleAnimation(loaded.nodes,clip,500)[0].rotation,45);
 assert.equal(loaded.nodes[0].rotation,node.rotation);
 const invalid=JSON.parse(saved);
 invalid.animations[0].tracks[0].property="TextColor3";
 assert.equal(decodeProject(JSON.stringify(invalid)),null);
});

test("component tracks sample properties with easing and export Roblox value types",async()=>{
 const {makeComponent}=await import("../docs/assets/studio-editor-core.mjs");
 const root=makeNode(10,"Frame",null);
 const gradient=makeComponent(11,"UIGradient",10,{Offset:[0,0]});
 const clip={id:"fe592331-ae24-4a4b-b6fd-cff59b9b2568",name:"Glow",group:"",duration:1000,
  tracks:[{target:11,property:"Offset",keys:[{time:1000,values:[1,-1],style:"Quad",direction:"In"}]}]};
 const luau=encodeLuauProject("Animated",[root,gradient],null,null,[clip]);
 assert.match(luau,/Vector2.new\(1, -1\).*Enum.EasingStyle.Quad/);
 const project=decodeLuauProject(luau);
 assert.deepEqual(sampleAnimation(project.nodes,project.animations[0],500)[1].props.Offset,[.25,-.25]);
 assert.deepEqual(gradient.props.Offset,[0,0]);
});

test("manual scripts round-trip as inert source with stable hierarchy",async()=>{
 const {makeComponent,projectGui}=await import("../docs/assets/studio-editor-core.mjs");
 const {exportRbxmx}=await import("../docs/assets/studio-editor-rbxmx.mjs");
 const source='return "<&script>"\n';
 const nodes=[makeNode(1,"Frame",null),makeComponent(2,"LocalScript",1,{Source:source}),
  makeComponent(3,"ModuleScript",2,{Source:source})];
 const project=decodeProject(encodeProject("project","Scripts",nodes));
 assert.deepEqual(project.nodes,nodes);
 assert.equal(projectGui(nodes).length,1);
 const luau=encodeLuauProject("Scripts",nodes);
 assert.doesNotMatch(luau,/\.Source\s*=/);
 assert.deepEqual(decodeLuauProject(luau).nodes,nodes);
 const xml=exportRbxmx(nodes);
 assert.match(xml,/<Item class="LocalScript"/);
 assert.match(xml,/<ProtectedString name="Source">return &quot;&lt;&amp;script&gt;&quot;/);
});

test("typed visual procedures reject incompatible events and limit recursive execution",async()=>{
 const {validateLogic,runLogic}=await import("../docs/assets/studio-editor-logic.mjs");
 const button=makeNode(1,"TextButton",null);
 const input=[{id:"click",name:"Click",event:{type:"activated",target:1},blocks:[
  {id:"toggle",type:"toggle",target:1},
  {id:"repeat",type:"call",procedure:"click"}
 ]}];
 assert.ok(validateLogic(input,[button],[]));
 assert.equal(validateLogic(input,[makeNode(1,"Frame",null)],[]),false);
 const state={visible:true};
 const host={read:(_,key)=>state[key],write:(_,key,value)=>{state[key]=value;}};
 await assert.rejects(runLogic(input,"click",host,{limit:3}),/instruction limit/);
 assert.equal(state.visible,true);
 const controller=new AbortController();
 controller.abort();
 await runLogic(input,"click",host,{signal:controller.signal});
 assert.equal(state.visible,true);
});

test("visual demo survives RPUI and Luau, with event bindings and typed metadata in RBXMX",async()=>{
 const {interactiveDemo}=await import("../docs/assets/studio-editor-interactive-demo.mjs");
 const {exportRbxmx}=await import("../docs/assets/studio-editor-rbxmx.mjs");
 const {validateLogic}=await import("../docs/assets/studio-editor-logic.mjs");
 const {animationClock}=await import("../docs/assets/studio-editor-animation.mjs");
 const {name,nodes,animations,procedures}=interactiveDemo();
 assert.ok(validateLogic(procedures,nodes,animations));
 const timed={...animations[0],duration:100,timing:{delay:10,repeats:1,yoyo:true}};
 assert.deepEqual(animationClock(timed,160),{time:50,done:false});
 assert.deepEqual(animationClock(timed,410),{time:0,done:true});
 assert.deepEqual(animationClock(timed,10,true),{time:100,done:false});
 const loaded=decodeProject(encodeProject("project",name,nodes,[],undefined,2,animations,procedures));
 assert.deepEqual(loaded.procedures,procedures);
 const lua=encodeLuauProject(name,nodes,[],undefined,animations,procedures);
 assert.match(lua,/element1\.Activated:Connect/);
 assert.match(lua,/onAnimationComplete\(/);
 assert.deepEqual(decodeLuauProject(lua).procedures,procedures);
 const xml=exportRbxmx(nodes,undefined,animations,procedures);
 assert.match(xml,/<Ref name="Value">GUI1<\/Ref>/);
 assert.match(xml,/objects\[1\]\.Activated:Connect/);
 assert.match(xml,/RoProfile visual metadata:/);
});

test("interactive demo opens and closes its menu while leaving original nodes intact",async()=>{
 const {interactiveDemo}=await import("../docs/assets/studio-editor-interactive-demo.mjs");
 const {createInteractivePreview}=await import("../docs/assets/studio-editor-interactive.mjs");
 const demo=interactiveDemo();
 const queue=new Map();
 let time=0,next=0;
 const original={requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};
 globalThis.requestAnimationFrame=callback=>{queue.set(++next,callback);return next;};
 globalThis.cancelAnimationFrame=id=>queue.delete(id);
 const advance=ms=>{
  time+=ms;
  const callbacks=[...queue.values()];queue.clear();
  callbacks.forEach(callback=>callback(time));
 };
 try{
  const preview=createInteractivePreview({...demo,redraw:()=>{},now:()=>time});
  preview.emit("start");
  preview.emit("mouseEnter",1);advance(180);
  assert.equal(preview.snapshot().find(node=>node.id===1).rotation,-4);
  preview.emit("activated",1);advance(160);
  assert.equal(preview.snapshot().find(node=>node.id===2).visible,true);
  preview.emit("activated",4);advance(220);
  assert.equal(preview.snapshot().find(node=>node.id===2).visible,false);
  preview.dispose();
  assert.equal(queue.size,0);
  assert.equal(demo.nodes.find(node=>node.id===1).rotation,0);
  assert.equal(demo.nodes.find(node=>node.id===2).visible,false);
 }finally{Object.assign(globalThis,original);}
});

test("Explorer copy remaps clip, event, owner and nested procedure references",async()=>{
 const {copyLinkedEditorData}=await import("../docs/assets/studio-editor-linked-copy.mjs");
 const {makeComponent,duplicateBranch}=await import("../docs/assets/studio-editor-core.mjs");
 const {insertBranch,branchNodes}=await import("../docs/assets/studio-editor-projects.mjs");
 const root=makeNode(10,"TextButton",null),child=makeNode(11,"Frame",10);
 const script=makeComponent(12,"LocalScript",10);
 const nodes=[root,child,script];
 const id="d1111111-1111-4111-8111-111111111111";
 const source={animations:[{id,name:"Open",group:"",duration:250,tracks:[{target:11,property:"Rotation",keys:[{time:0,values:[15]}]}]}],
  procedures:[{id:"open",name:"Open",owner:12,event:{type:"activated",target:10},blocks:[
   {id:"if",type:"if",test:{kind:"property",target:11,field:"visible"},then:[{id:"play",type:"play",animation:id}]}
  ]}]};
 const copy=duplicateBranch(nodes,10);
 const linked=copyLinkedEditorData({source,ids:copy.ids,destination:source,nodes:copy.nodes,sameProject:true});
 assert.equal(linked.animations[1].tracks[0].target,copy.ids.get(11));
 assert.equal(linked.procedures[1].event.target,copy.ids.get(10));
 assert.equal(linked.procedures[1].owner,copy.ids.get(12));
 assert.equal(linked.procedures[1].blocks[0].test.target,copy.ids.get(11));
 assert.equal(linked.procedures[1].blocks[0].then[0].animation,linked.animations[1].id);
 assert.notEqual(linked.procedures[1].blocks[0].id,source.procedures[0].blocks[0].id);
 const foreign=insertBranch([makeNode(11,"Frame",null)],branchNodes(nodes,12),null);
 const copied=copyLinkedEditorData({source,ids:foreign.ids,destination:{animations:[],procedures:[]},nodes:foreign.nodes,sameProject:false});
 assert.deepEqual(copied.procedures,[]);assert.equal(copied.omitted,1);
});

test("Luau tokenizer preserves source and indents structural openers",async()=>{
 const {tokenizeLuau,luauIndent}=await import("../docs/assets/studio-editor-source.mjs");
 const source='--[=[note\n]=]\nlocal label = "if"\nlocal count = 0x10';
 const tokens=tokenizeLuau(source);
 assert.equal(tokens.map(token=>token.value).join(""),source);
 assert.ok(tokens.some(token=>token.kind==="comment"&&token.value.includes("note")));
 assert.ok(tokens.some(token=>token.kind==="string"&&token.value==='"if"'));
 assert.ok(tokens.some(token=>token.kind==="number"&&token.value==="0x10"));
 assert.equal(luauIndent("  if ready then"),"      ");
 assert.equal(luauIndent("  print('then') -- do"),"  ");
});

test("interactive preview dispatches property changes and pointer leave without mutating the project",async()=>{
 const {createInteractivePreview}=await import("../docs/assets/studio-editor-interactive.mjs");
 const node=makeNode(1,"TextButton",null);
 const original={requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};
 globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
 const set=(id,field,value)=>({id,type:"set",target:1,field,value:{kind:"literal",value}});
 const procedures=[
  {id:"enter",event:{type:"mouseEnter",target:1},blocks:[set("turn","rotation",20)]},
  {id:"leave",event:{type:"mouseLeave",target:1},blocks:[set("restore","rotation",0)]},
  {id:"change",event:{type:"propertyChanged",target:1,field:"rotation"},blocks:[set("notify","text","Rotation changed")]}
 ];
 try{
  const preview=createInteractivePreview({nodes:[node],procedures,animations:[],redraw:()=>{}});
  preview.emit("mouseEnter",1);
  assert.equal(preview.snapshot()[0].rotation,20);
  assert.equal(preview.snapshot()[0].text,"Rotation changed");
  preview.emit("mouseLeave",1);
  assert.equal(preview.snapshot()[0].rotation,0);
  preview.dispose();
  assert.notEqual(node.text,"Rotation changed");
 }finally{Object.assign(globalThis,original);}
});
