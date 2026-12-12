export const robloxFields={visible:"Visible",text:"Text",color:"BackgroundColor3",interactable:"Interactable",transparency:"BackgroundTransparency",rotation:"Rotation"};
const signals={mouseEnter:"MouseEnter",mouseLeave:"MouseLeave",activated:"Activated",mouseDown:"MouseButton1Down",mouseUp:"MouseButton1Up",
 inputBegan:"InputBegan",inputEnded:"InputEnded",focused:"Focused",focusLost:"FocusLost"};
const quote=value=>'"'+String(value).replace(/["\\\x00-\x1f]/g,char=>{
 if(char==='"'||char==="\\")return "\\"+char;
 return "\\"+String(char.charCodeAt(0)).padStart(3,"0");
 })+'"';

export function logicLuau(procedures,nodes,reference=id=>"element"+id){
 const enabled=procedures.filter(proc=>!proc.owner||!nodes.find(node=>node.id===proc.owner)?.props.Disabled);
 if(!enabled.length)return "";
 const lines=["local procedures = {}","local variables = {}","local runningEvents = 0","local eventWindow = 0","local eventCount = 0",
  'local function colorValue(value)\n    if type(value) ~= "string" or not string.match(value, "^#%x%x%x%x%x%x$") then return nil end\n    return Color3.fromHex(string.sub(value, 2))\nend',
  'local function compare(left, right, greater)\n    if type(left) ~= "number" or type(right) ~= "number" then return false end\n    if greater then return left > right end\n    return left < right\nend',
  'local function truthy(value)\n    return value ~= nil and value ~= false and value ~= "" and value ~= 0\nend'];
 function expression(expr){
  if(expr.kind==="literal")return typeof expr.value==="string"?quote(expr.value):String(expr.value);
  if(expr.kind==="variable")return "variables["+quote(expr.name)+"]";
  if(expr.kind==="property")return expr.field==="color"?'("#" .. '+reference(expr.target)+'.BackgroundColor3:ToHex())':reference(expr.target)+"."+robloxFields[expr.field];
  if(expr.kind==="not")return "not truthy("+expression(expr.value)+")";
  const left=expression(expr.left),right=expression(expr.right);
  if(expr.kind==="greater"||expr.kind==="less")return "compare("+left+", "+right+", "+String(expr.kind==="greater")+")";
  if(expr.kind==="and"||expr.kind==="or")return "(truthy("+left+") "+expr.kind+" truthy("+right+"))";
  return "("+left+(expr.kind==="equals"?" == ":" ~= ")+right+")";
 }
 const consume="budget.remaining -= 1; if budget.remaining < 0 then return end";
 function blocks(items,indent){
  const add=source=>lines.push(indent+source);
  for(const block of items){
   add(consume);
   const target=reference(block.target),clip=quote(block.animation);
   switch(block.type){
    case "set":{
     const property=robloxFields[block.field],expr=expression(block.value);
     add("do");
     add("    local value = "+(block.field==="color"?"colorValue("+expr+")":expr));
     add("    if typeof(value) == typeof("+target+"."+property+") then "+target+"."+property+" = value end");
     add("end");break;
    }
    case "toggle":add(target+".Visible = not "+target+".Visible");break;
    case "variable":add("variables["+quote(block.name)+"] = "+expression(block.value));break;
    case "wait":add("task.wait("+block.ms/1000+")");break;
    case "play":case "reverse":case "stop":case "pause":add("controlAnimation("+quote(block.type)+", "+clip+")");break;
    case "waitAnimation":add("waitAnimation("+clip+")");break;
    case "call":add("if procedures["+quote(block.procedure)+"] then procedures["+quote(block.procedure)+"](budget, depth + 1) end");break;
    case "if":
     add("if truthy("+expression(block.test)+") then");blocks(block.then,indent+"    ");
     if(block.else?.length){add("else");blocks(block.else,indent+"    ");}
     add("end");break;
    case "repeat":
     add("for _ = 1, "+block.count+" do");add("    "+consume);
     blocks(block.body,indent+"    ");add("end");break;
   }
  }
 }
 for(const proc of enabled){
  lines.push("procedures["+quote(proc.id)+"] = function(budget, depth)","    if depth > 24 then return end");
  blocks(proc.blocks,"    ");lines.push("end");
 }
 lines.push(`local function dispatch(callback)
    local now = os.clock()
    if now - eventWindow >= 1 then eventWindow, eventCount = now, 0 end
    if runningEvents >= 32 or eventCount >= 128 then return end
    runningEvents += 1
    eventCount += 1
    task.spawn(function()
        local ok, failure = pcall(callback, {remaining = 1000}, 0)
        runningEvents -= 1
        if not ok then warn(failure) end
    end)
end`);
 for(const proc of enabled){
  const event=proc.event,target=reference(event.target),callback="function() dispatch(procedures["+quote(proc.id)+"]) end";
  if(event.type==="start")lines.push("task.defer("+callback+")");
  else if(event.type==="animationCompleted")lines.push("onAnimationComplete("+quote(event.animation)+", "+callback+")");
  else if(event.type==="textChanged"||event.type==="propertyChanged"){
   lines.push(target+":GetPropertyChangedSignal("+quote(event.type==="textChanged"?"Text":robloxFields[event.field])+"):Connect("+callback+")");
  }else lines.push(target+"."+signals[event.type]+":Connect("+callback+")");
 }
 return lines.join("\n");
}
