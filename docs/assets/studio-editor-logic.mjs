// Serialized procedures are data. A host supplies the effects and an abort signal.
const identifier=value=>typeof value==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(value);
const primitive=value=>typeof value==="boolean"||typeof value==="number"&&Number.isFinite(value)||
 typeof value==="string"&&value.length<=1000;
const events=new Set(["start","mouseEnter","mouseLeave","activated","mouseDown","mouseUp","inputBegan","inputEnded",
 "textChanged","focused","focusLost","propertyChanged","animationCompleted"]);
const buttons=new Set(["TextButton","ImageButton"]);
const textboxEvents=new Set(["textChanged","focused","focusLost"]);
const buttonEvents=new Set(["activated","mouseDown","mouseUp"]);
export const logicFields=new Set(["visible","text","color","interactable","transparency","rotation"]);

export function logicEvents(node){
 return [...events].filter(event=>event==="start"||event==="animationCompleted"||
  Boolean(node)&&(!textboxEvents.has(event)||node.kind==="TextBox")&&(!buttonEvents.has(event)||buttons.has(node.kind)));
}

export function validateLogic(procedures,nodes,animations){
 if(!Array.isArray(procedures)||procedures.length>64||!Array.isArray(animations))return false;
 const byId=new Map(nodes.filter(node=>!node.props).map(node=>[node.id,node]));
 const owners=new Set(nodes.filter(node=>node.kind==="LocalScript").map(node=>node.id));
 const clipIds=new Set(animations.map(clip=>clip?.id)),procedureIds=new Set(procedures.map(proc=>proc?.id));
 const blockIds=new Set();
 let count=0;
 const target=(node,field)=>Object.hasOwn(byId.get(node)??{},field)&&
  (field!=="text"||["TextLabel","TextButton","TextBox"].includes(byId.get(node)?.kind));
 const valueOf=expr=>{
  if(!expr||typeof expr!=="object")return false;
  if(expr.kind==="literal")return primitive(expr.value);
  if(expr.kind==="variable")return identifier(expr.name);
  return expr.kind==="property"&&logicFields.has(expr.field)&&target(expr.target,expr.field);
 };
 function condition(expr,depth){
  if(!expr||depth>12||++count>512)return false;
  if(expr.kind==="not")return condition(expr.value,depth+1);
  if(expr.kind==="and"||expr.kind==="or")return condition(expr.left,depth+1)&&condition(expr.right,depth+1);
  if(["equals","notEquals","greater","less"].includes(expr.kind))return valueOf(expr.left)&&valueOf(expr.right);
  return valueOf(expr);
 }
 function blocks(items,depth){
  return Array.isArray(items)&&depth<=12&&items.every(block=>{
   if(!block||++count>512||!identifier(block.id)||blockIds.has(block.id))return false;
   blockIds.add(block.id);
   switch(block.type){
    case "set":return logicFields.has(block.field)&&target(block.target,block.field)&&valueOf(block.value);
    case "toggle":return target(block.target,"visible");
    case "variable":return identifier(block.name)&&valueOf(block.value);
    case "wait":return Number.isInteger(block.ms)&&block.ms>=0&&block.ms<=30000;
    case "play":case "stop":case "pause":case "reverse":case "waitAnimation":return clipIds.has(block.animation);
    case "call":return procedureIds.has(block.procedure);
    case "if":return condition(block.test,depth+1)&&blocks(block.then,depth+1)&&blocks(block.else??[],depth+1);
    case "repeat":return Number.isInteger(block.count)&&block.count>=1&&block.count<=100&&blocks(block.body,depth+1);
    default:return false;
   }
  });
 }
 return procedureIds.size===procedures.length&&procedures.every(proc=>{
  if(!proc||!identifier(proc.id)||typeof proc.name!=="string"||!proc.name.trim()||proc.name.length>80)return false;
  if(proc.owner!==undefined&&!owners.has(proc.owner))return false;
  const {event}=proc;
  if(!events.has(event?.type))return false;
  if(event.type==="animationCompleted"){
   if(!clipIds.has(event.animation))return false;
  }else if(event.type!=="start"){
   const node=byId.get(event.target);
   if(!node||!logicEvents(node).includes(event.type))return false;
   if(event.type==="propertyChanged"&&(!logicFields.has(event.field)||!target(event.target,event.field)))return false;
  }
  return blocks(proc.blocks,0);
 });
}

export function runLogic(procedures,id,host,{signal,variables=new Map(),limit=1000}={}){
 const byId=new Map(procedures.map(proc=>[proc.id,proc]));
 let remaining=limit;
 const alive=()=>!signal?.aborted;
 function value(expr){
  if(expr.kind==="literal")return expr.value;
  if(expr.kind==="variable")return variables.get(expr.name);
  return host.read(expr.target,expr.field);
 }
 function test(expr){
  switch(expr.kind){
   case "not":return !test(expr.value);
   case "and":return test(expr.left)&&test(expr.right);
   case "or":return test(expr.left)||test(expr.right);
   case "equals":return value(expr.left)===value(expr.right);
   case "notEquals":return value(expr.left)!==value(expr.right);
   case "greater":case "less":{
    const a=value(expr.left),b=value(expr.right);
    return typeof a==="number"&&typeof b==="number"&&(expr.kind==="greater"?a>b:a<b);
   }
   default:return Boolean(value(expr));
  }
 }
 async function execute(items,depth){
  if(depth>24)throw Error("Procedure depth limit");
  for(const block of items){
   if(!alive())return;
   if(--remaining<0)throw Error("Procedure instruction limit");
   switch(block.type){
    case "set":host.write(block.target,block.field,value(block.value));break;
    case "toggle":host.write(block.target,"visible",!host.read(block.target,"visible"));break;
    case "variable":{
     const next=value(block.value);
     if(primitive(next))variables.set(block.name,next);
     break;
    }
    case "wait":await host.wait(block.ms,signal);break;
    case "play":case "stop":case "pause":case "reverse":host.animate(block.type,block.animation,signal);break;
    case "waitAnimation":await host.waitAnimation(block.animation,signal);break;
    case "call":await execute(byId.get(block.procedure)?.blocks??[],depth+1);break;
    case "if":await execute(test(block.test)?block.then:block.else??[],depth+1);break;
    case "repeat":
     for(let i=0;i<block.count&&alive();i++){
      if(--remaining<0)throw Error("Procedure instruction limit");
      await execute(block.body,depth+1);
     }
     break;
   }
  }
 }
 return execute(byId.get(id)?.blocks??[],0);
}

// Remove procedures whose dependencies were deleted, including callers.
export function reconcileLogic(procedures,nodes,animations){
 let remaining=procedures;
 while(true){
  const next=remaining.filter(proc=>validateLogic([
   proc,...remaining.filter(other=>other!==proc).map(other=>({id:other.id,name:other.name,event:{type:"start"},blocks:[]}))
  ],nodes,animations));
  if(next.length===remaining.length)return next;
  remaining=next;
 }
}
