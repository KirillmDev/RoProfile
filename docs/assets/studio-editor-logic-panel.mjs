import {logicEvents,logicFields,validateLogic} from "./studio-editor-logic.mjs?v=1";

const groups={
 Actions:{set:"Set property",toggle:"Toggle visibility",call:"Run procedure",wait:"Wait"},
 Animations:{play:"Play animation",stop:"Stop animation",pause:"Pause animation",reverse:"Reverse animation",waitAnimation:"Wait for animation"},
 Conditions:{if:"If / Else",repeat:"Repeat"},
 Variables:{variable:"Set variable"}
};
const eventLabels={start:"When preview starts",activated:"When activated",mouseEnter:"When the pointer enters",mouseLeave:"When the pointer leaves",
 mouseDown:"When pressed",mouseUp:"When released",inputBegan:"When input begins",inputEnded:"When input ends",
 focused:"When focused",focusLost:"When focus is lost",textChanged:"When text changes",propertyChanged:"When a property changes",animationCompleted:"When an animation completes"};
const literal=value=>({kind:"literal",value});
const uuid=()=>crypto.randomUUID();

export function createLogicPanel({tr,action,getNodes,getAnimations,getProcedures,commit,sourceFor}){
 const dialog=document.createElement("dialog");
 dialog.className="rp-color-dialog ui-logic-editor";
 dialog.setAttribute("aria-label",tr("Visual Logic Editor"));
 const title=document.createElement("h2");title.textContent=tr("Visual Logic Editor");
 const library=document.createElement("div"),catalog=document.createElement("aside"),board=document.createElement("div"),body=document.createElement("div");
 const status=document.createElement("p");status.setAttribute("role","status");
 library.className="ui-logic-library";body.className="ui-logic-body";board.className="ui-logic-board";
 let current,owner,objectFilter,drag,clipboard,query="";
 const positions=new Map();
 try{for(const [id,point] of Object.entries(JSON.parse(localStorage.getItem("roprofile.logic.positions")??"{}"))){
  if(Array.isArray(point)&&point.length===2&&point.every(Number.isFinite))positions.set(id,point);
 }}catch{}
 const eventName=type=>tr(eventLabels[type]??type);
 const nodes=()=>getNodes().filter(node=>!node.props);
 const options=()=>nodes().map(node=>[node.id,node.name+" · #"+node.id]);
 const fieldsFor=id=>[...logicFields].filter(field=>field!=="text"||/^Text/.test(nodes().find(node=>node.id===id)?.kind??""));
 function field(parent,label,control){
  const wrapper=document.createElement("label"),caption=document.createElement("span");
  caption.textContent=tr(label);control.setAttribute("aria-label",tr(label));wrapper.append(caption,control);parent.append(wrapper);
  return control;
 }
 function pick(parent,label,items,value,change){
  const control=document.createElement("select");control.className="rp-tool-field";
  for(const [id,name] of items)control.add(new Option(name,id));
  control.value=value??"";
  control.onchange=()=>change(control.value);
  return field(parent,label,control);
 }
 function input(parent,label,value,change,type="text"){
  const control=document.createElement("input");control.className="rp-tool-field";control.type=type;control.value=value;
  control.onchange=()=>change(type==="number"?control.valueAsNumber:control.value);
  return field(parent,label,control);
 }
 function update(change){
  const list=structuredClone(getProcedures());
  change(list,list.find(proc=>proc.id===current));
  if(!validateLogic(list,getNodes(),getAnimations())){
   render();status.textContent=tr("Check the procedure parameters and references.");return;
  }
  commit(list);status.textContent="";render();
 }
 function copyBlock(block){
  const copy=structuredClone(block);
  function renew(item){
   item.id=uuid();
   for(const branch of [item.then,item.else,item.body])if(branch)branch.forEach(renew);
  }
  renew(copy);
  return copy;
 }
 const defaultEvent=type=>type==="start"?{type}:type==="animationCompleted"?{type,animation:getAnimations()[0]?.id}:
  {type,target:nodes().find(node=>node.id===objectFilter&&logicEvents(node).includes(type))?.id??nodes().find(node=>logicEvents(node).includes(type))?.id,...(type==="propertyChanged"?{field:"visible"}:{})};
 function makeBlock(type){
  const id=uuid(),target=nodes()[0]?.id,animation=getAnimations()[0]?.id;
  const block={id,type};
  switch(type){
   case "if":return {...block,test:literal(true),then:[],else:[]};
   case "repeat":return {...block,count:2,body:[]};
   case "set":return {...block,target,field:"visible",value:literal(true)};
   case "toggle":return {...block,target};
   case "variable":return {...block,name:"flag",value:literal(true)};
   case "call":return {...block,procedure:current};
   case "wait":return {...block,ms:250};
   default:return {...block,animation};
  }
 }
 function listAt(proc,path){return path.reduce((list,[index,key])=>list[index][key],proc.blocks);}
 function expression(parent,expr,change,conditional=false,depth=0){
  const kinds=["literal","variable",...(nodes().length?["property"]:[]),...(conditional?["equals","notEquals","greater","less","and","or","not"]:[])];
  const defaults={literal:literal(true),variable:{kind:"variable",name:"flag"},property:{kind:"property",target:nodes()[0]?.id,field:"visible"}};
  if(depth<10)pick(parent,"Value type",kinds.map(kind=>[kind,tr(kind)]),expr.kind,kind=>{
   change(defaults[kind]??(kind==="not"?{kind,value:literal(true)}:{kind,left:literal(true),right:literal(true)}));
  });
  if(expr.kind==="literal"){
   const value=expr.value;
   pick(parent,"Literal type",["boolean","number","string"].map(type=>[type,tr(type)]),typeof value,type=>change(literal(type==="boolean"?true:type==="number"?0:"")));
   if(typeof value==="boolean")pick(parent,"Value",[["true",tr("True")],["false",tr("False")]],String(value),value=>change(literal(value==="true")));
   else input(parent,"Value",value,value=>change(literal(value)),typeof value==="number"?"number":"text");
  }else if(expr.kind==="variable")input(parent,"Variable",expr.name,name=>change({...expr,name}));
  else if(expr.kind==="property"){
   pick(parent,"Object",options(),expr.target,value=>change({...expr,target:Number(value),field:"visible"}));
   pick(parent,"Property",fieldsFor(expr.target).map(key=>[key,tr(key)]),expr.field,value=>change({...expr,field:value}));
  }else for(const side of expr.kind==="not"?["value"]:["left","right"]){
   const nested=document.createElement("fieldset"),legend=document.createElement("legend");legend.textContent=tr(side);
   nested.append(legend);parent.append(nested);
   expression(nested,expr[side],value=>change({...expr,[side]:value}),["and","or","not"].includes(expr.kind),depth+1);
  }
 }
 let pan;
 board.addEventListener("pointerdown",event=>{
  if(event.button!==1)return;
  event.preventDefault();
  pan={id:event.pointerId,x:event.clientX,y:event.clientY,left:board.scrollLeft,top:board.scrollTop};
  board.setPointerCapture(event.pointerId);
 });
 board.addEventListener("pointermove",event=>{
  if(pan?.id===event.pointerId)board.scrollTo(pan.left+pan.x-event.clientX,pan.top+pan.y-event.clientY);
 });
 board.addEventListener("lostpointercapture",()=>{pan=null;});
 function lane(parent,blocks,path,label,procedure=current){
  const lane=document.createElement("section");lane.className="ui-logic-lane";
  if(label){const heading=document.createElement("strong");heading.textContent=tr(label);lane.append(heading);}
  const canInsert=item=>item&&(item.type||item.procedure!==procedure||
   !path.some(([at],depth)=>depth===item.path.length&&(at===item.index||item.sequence&&at>=item.index)&&
    JSON.stringify(path.slice(0,depth))===JSON.stringify(item.path)));
  const dropAt=(container,index)=>{
   container.ondragover=event=>{if(canInsert(drag)){
    event.preventDefault();event.stopPropagation();container.classList.add("is-drop-target");
   }};
   container.ondragleave=event=>{if(!container.contains(event.relatedTarget))container.classList.remove("is-drop-target");};
   container.ondrop=event=>{
    container.classList.remove("is-drop-target");
    if(!canInsert(drag))return;
    event.preventDefault();event.stopPropagation();const item=drag;drag=null;
    current=procedure;
    if(item.type){update((_,proc)=>listAt(proc,path).splice(index,0,makeBlock(item.type)));return;}
    update((list,proc)=>{
     const source=listAt(list.find(proc=>proc.id===item.procedure),item.path),target=listAt(proc,path);
     const count=item.sequence?source.length-item.index:1;
     const moving=source.splice(item.index,count);
     const insertion=source===target&&item.index<index?Math.max(item.index,index-count):index;
     target.splice(insertion,0,...moving);
    });
   };
  };
  blocks.forEach((block,index)=>{
   const card=document.createElement("article"),head=document.createElement("header"),params=document.createElement("div");
   card.className="ui-logic-block";params.className="ui-logic-params";
   const [category,entries]=Object.entries(groups).find(([,entries])=>entries[block.type]);
   card.dataset.category=category.toLowerCase();head.draggable=true;
   head.ondragstart=event=>{drag={path,index,procedure,sequence:event.shiftKey};event.dataTransfer.setData("text/plain",block.id);};
   head.ondragend=()=>{drag=null;};
   const caption=document.createElement("strong");caption.textContent="⠿ "+tr(entries[block.type]);
   const patch=(key,value)=>{current=procedure;update((_,proc)=>{listAt(proc,path)[index][key]=value;});};
   const menu=document.createElement("details"),toggle=document.createElement("summary"),commands=document.createElement("div");
   menu.className="ui-logic-block-menu";toggle.textContent="⋯";toggle.setAttribute("aria-label",tr("Block actions"));
   menu.append(toggle,commands);head.append(caption,menu);
   head.oncontextmenu=event=>{event.preventDefault();menu.open=!menu.open;};
   commands.append(...[-1,1].map(delta=>{
    const button=action(delta<0?"Move up":"Move down",delta<0?"ChevronUp":"ChevronDown",()=>update((_,proc)=>{
     const list=listAt(proc,path);[list[index],list[index+delta]]=[list[index+delta],list[index]];
    }));
    button.disabled=!blocks[index+delta];return button;
   }),action("Copy block","Copy",()=>{clipboard=structuredClone(block);render();}),
   action("Delete block","Trash",()=>update((_,proc)=>listAt(proc,path).splice(index,1))));
   dropAt(head,index);card.append(head,params);lane.append(card);
   if("target" in block)pick(params,"Object",options(),block.target,value=>update((_,proc)=>{
    const item=listAt(proc,path)[index];item.target=Number(value);if(item.field&&!fieldsFor(item.target).includes(item.field))item.field="visible";
   }));
   if(block.type==="set")pick(params,"Property",fieldsFor(block.target).map(key=>[key,tr(key)]),block.field,value=>update((_,proc)=>{
    const item=listAt(proc,path)[index];
    item.field=value;item.value=literal(value==="text"?"":value==="color"?"#ffffff":["rotation","transparency"].includes(value)?0:true);
   }));
   if(block.type==="variable")input(params,"Variable",block.name,value=>patch("name",value));
   if(block.value)expression(params,block.value,value=>patch("value",value));
   if("animation" in block)pick(params,"Animation",getAnimations().map(a=>[a.id,a.name]),block.animation,value=>patch("animation",value));
   if(block.type==="call")pick(params,"Procedure",getProcedures().map(proc=>[proc.id,proc.name]),block.procedure,value=>patch("procedure",value));
   if(block.type==="wait")input(params,"Duration (ms)",block.ms,value=>patch("ms",value),"number");
   if(block.type==="repeat"){
    input(params,"Repeat count",block.count,value=>patch("count",value),"number");
    laneBlock("body","Repeat");
   }
   if(block.type==="if"){
    expression(params,block.test,value=>patch("test",value),true);
    laneBlock("then","Then");laneBlock("else","Else");
   }
   function laneBlock(key,label){laneFn(card,block[key]??[],[...path,[index,key]],label,procedure);}
  });
  const add=document.createElement("div");add.className="ui-logic-drop";
  pick(add,"Add block",[["",tr("Drop a block here")],...Object.values(groups).flatMap(items=>Object.entries(items).map(([key,label])=>[key,tr(label)]))],"",type=>{
   if(type)update((_,proc)=>listAt(proc,path).push(makeBlock(type)));
  });
  if(clipboard)add.append(action("Paste block","Plus",()=>update((_,proc)=>listAt(proc,path).push(copyBlock(clipboard)))));
  dropAt(add,blocks.length);lane.append(add);parent.append(lane);
 }
 const laneFn=lane;
 function render(){
  const list=getProcedures().filter(proc=>(owner===undefined||proc.owner===owner)&&
   (objectFilter===undefined||proc.event.target===objectFilter));
  const proc=list.find(proc=>proc.id===current)??list[0];
  current=proc?.id;
  library.replaceChildren();catalog.replaceChildren();board.replaceChildren();
  pick(library,"Filter by event object",[["",tr("All objects")],...options()],objectFilter,value=>{
   objectFilter=value?Number(value):undefined;current=undefined;render();
  });
  pick(library,"Procedure",[["",tr("Select procedure")],...list.map(proc=>[proc.id,proc.name])],current,value=>{current=value;render();});
  library.append(action("New procedure","Plus",()=>{
   const id=uuid();
   current=id;update(list=>list.push({id,name:tr("New procedure"),...(owner===undefined?{}:{owner}),event:objectFilter===undefined?{type:"start"}:{type:"mouseEnter",target:objectFilter},blocks:[]}));
  }));
  if(!proc){
   const empty=document.createElement("p");empty.textContent=tr("Create a procedure to connect an event to blocks.");board.append(empty);return;
  }
  const procedures=document.createElement("nav");procedures.className="ui-logic-procedures";
  for(const item of list){
   const jump=action(item.name,"Code",()=>{current=item.id;render();});
   jump.setAttribute("aria-pressed",String(item.id===current));jump.title=eventName(item.event.type);
   procedures.append(jump);
  }
  const zoomControls=document.createElement("div");zoomControls.className="ui-logic-zoom";
  function scale(delta){
   const current=Number(board.style.getPropertyValue("--logic-scale"))||1;
   board.style.setProperty("--logic-scale",Math.max(.6,Math.min(1.6,current+delta)));
  }
  zoomControls.append(action("Zoom out","Minus",()=>scale(-.1)),action("Zoom in","Plus",()=>scale(.1)));
  board.append(zoomControls,procedures);
  input(library,"Name",proc.name,name=>update((_,proc)=>{proc.name=name.trim();}));
  library.append(action("Delete procedure","Trash",()=>update(list=>{
   list.splice(list.findIndex(item=>item.id===current),1);
   function removeCalls(blocks){
    for(let i=blocks.length-1;i>=0;i--){
     const block=blocks[i];
     if(block.type==="call"&&block.procedure===current){blocks.splice(i,1);continue;}
     for(const branch of [block.then,block.else,block.body])if(branch)removeCalls(branch);
    }
   }
   list.forEach(item=>removeCalls(item.blocks));
  })));
  const filter=document.createElement("input");
  filter.className="rp-tool-field";filter.type="search";filter.value=query;filter.placeholder=tr("Search blocks…");
  filter.setAttribute("aria-label",tr("Search blocks…"));
  catalog.append(filter);
  const entries=document.createElement("div");entries.className="ui-logic-palette";
  catalog.append(entries);
  function renderPalette(){
   entries.replaceChildren();
   for(const [category,items] of Object.entries(groups)){
    const matches=Object.entries(items).filter(([type,label])=>(tr(label)+" "+tr(category)+" "+type).toLocaleLowerCase().includes(query));
    if(!matches.length)continue;
    const heading=document.createElement("h3");heading.textContent=tr(category);entries.append(heading);
    for(const [type,label] of matches){
     const button=action(label,"Plus",()=>update((_,proc)=>proc.blocks.push(makeBlock(type))));
     button.draggable=true;button.ondragstart=event=>{drag={type};event.dataTransfer.setData("text/plain",type);};
     button.ondragend=()=>{drag=null;};entries.append(button);
    }
   }
  }
  filter.oninput=()=>{query=filter.value.trim().toLocaleLowerCase();renderPalette();};
  renderPalette();
  const multi=dialog.classList.contains("is-workspace-pane"),surface=document.createElement("div");
  surface.className=multi?"ui-logic-surface":"ui-logic-single";
  board.append(surface);
  const visible=multi?list:[proc];
  const stacks=new Map();
  visible.forEach((procedure,index)=>{
   const position=positions.get(procedure.id)??[20+(index%3)*360,20+Math.floor(index/3)*420];
   const stack=document.createElement("article");
   stack.className="ui-logic-stack";stack.dataset.procedure=procedure.id;
   if(multi){stack.style.left=position[0]+"px";stack.style.top=position[1]+"px";}
   stack.onfocusin=stack.onpointerdown=()=>{current=procedure.id;};
   surface.append(stack);stacks.set(procedure.id,stack);
   renderStack(procedure,stack,position,multi);
  });
  if(multi){
   const map=document.createElement("nav");map.className="ui-logic-map";map.setAttribute("aria-label",tr("Procedure map"));
   const center=id=>stacks.get(id)?.scrollIntoView({block:"center",inline:"center"});
   for(const procedure of visible)map.append(action(procedure.name,"Code",()=>center(procedure.id)));
   zoomControls.append(action("Center procedure","EditorSelect",()=>center(current)));
   zoomControls.after(map);
  }
  function renderStack(proc,stack,position,multi){
  const event=proc.event,eventCard=document.createElement("header");eventCard.className="ui-logic-event";stack.append(eventCard);
  const heading=document.createElement("strong");heading.className="ui-logic-stack-heading";heading.textContent=proc.name;
  eventCard.prepend(heading);
  if(multi){
   let origin;
   heading.onpointerdown=event=>{
    if(event.button!==0)return;heading.setPointerCapture(event.pointerId);
    origin=[event.clientX,event.clientY,...(positions.get(proc.id)??position)];
   };
   heading.onpointermove=event=>{
    if(!origin)return;
    const scale=Number(board.style.getPropertyValue("--logic-scale"))||1;
    const point=[Math.max(0,origin[2]+(event.clientX-origin[0])/scale),Math.max(0,origin[3]+(event.clientY-origin[1])/scale)];
    positions.set(proc.id,point);stack.style.left=point[0]+"px";stack.style.top=point[1]+"px";
   };
   heading.onlostpointercapture=()=>{
    origin=null;
    try{localStorage.setItem("roprofile.logic.positions",JSON.stringify(Object.fromEntries(positions)));}catch{}
   };
  }

  const eventTypes=new Set(["start",...nodes().flatMap(logicEvents)]);
  if(getAnimations().length)eventTypes.add("animationCompleted");else eventTypes.delete("animationCompleted");
  pick(eventCard,"Event",[...eventTypes].map(type=>[type,eventName(type)]),event.type,type=>update((_,proc)=>{proc.event=defaultEvent(type);}));
  if(event.target)pick(eventCard,"Object",options().filter(([id])=>logicEvents(nodes().find(node=>node.id===id)).includes(event.type)),event.target,value=>update((_,proc)=>{proc.event.target=Number(value);if(event.field)proc.event.field="visible";}));
  if(event.field)pick(eventCard,"Property",fieldsFor(event.target).map(key=>[key,tr(key)]),event.field,value=>update((_,proc)=>{proc.event.field=value;}));
  if(event.animation)pick(eventCard,"Animation",getAnimations().map(clip=>[clip.id,clip.name]),event.animation,value=>update((_,proc)=>{proc.event.animation=value;}));
  lane(stack,proc.blocks,[],undefined,proc.id);
  }
  const source=document.createElement("details"),heading=document.createElement("summary"),text=document.createElement("textarea");
  heading.textContent=tr("Generated Luau");text.readOnly=true;text.className="rp-tool-field";
  text.setAttribute("aria-label",heading.textContent);
  source.ontoggle=()=>{if(source.open)text.value=sourceFor();};
  source.append(heading,text);board.append(source);
 }
 body.append(catalog,board);dialog.append(title,library,status,body);
 return {dialog,render,select(script,object){owner=script;objectFilter=object;current=undefined;status.textContent="";render();}};
}
