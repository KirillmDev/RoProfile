import {bounds,componentSchemas,isText,isImage,isComponent} from "./studio-editor-core.mjs?v=24";

export const animationProperties={
 Position:["xScale","x","yScale","y"],
 Size:["widthScale","width","heightScale","height"],
 Rotation:["rotation"],AnchorPoint:["anchorX","anchorY"],
 BackgroundColor3:["color"],BackgroundTransparency:["transparency"],
 TextColor3:["textColor"],TextTransparency:["textTransparency"],
 TextStrokeColor3:["textStrokeColor"],TextStrokeTransparency:["textStrokeTransparency"],TextSize:["textSize"],
 ImageColor3:["imageColor"],ImageTransparency:["imageTransparency"],
 GroupTransparency:["groupTransparency"],CanvasPosition:["canvasPositionX","canvasPositionY"]
};
const modifierProperties={UIScale:["Scale"],UIStroke:["Color","Thickness","Transparency"],UIGradient:["Rotation","Offset"]};
export const easingStyles=["Linear","Quad","Cubic","Quart","Quint","Sine","Circular","Exponential","Back","Bounce","Elastic"];
export const easingDirections=["In","Out","InOut"];
export function animationOptions(node){
 return isComponent(node?.kind)?modifierProperties[node.kind]??[]:Object.keys(animationProperties).filter(property=>animationFields(node,property));
}
export function animationValues(node,property){
 if(isComponent(node.kind)){
  const value=node.props[property];
  return Array.isArray(value)?[...value]:[value];
 }
 return animationFields(node,property).map(field=>node[field]);
}
const rgb=value=>typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value);
export function animationFields(node,property){
 if(!node)return null;
 if(isComponent(node.kind)){
  if(!modifierProperties[node.kind]?.includes(property))return null;
  return property==="Offset"?["X","Y"]:[property];
 }
 if(!Object.hasOwn(animationProperties,property))return null;
 if(property.startsWith("Text")&&!isText(node.kind)||property.startsWith("Image")&&!isImage(node.kind))return null;
 if(property==="GroupTransparency"&&node.kind!=="CanvasGroup"||property==="CanvasPosition"&&node.kind!=="ScrollingFrame")return null;
 return animationProperties[property];
}

export function normalizeAnimations(raw,nodes){
 if(!Array.isArray(raw)||raw.length>64)return null;
 const objects=new Map(nodes.map(node=>[node.id,node])),ids=new Set(),result=[];
 for(const clip of raw){
  if(typeof clip?.id!=="string"||!/^[a-f\d-]{36}$/i.test(clip.id)||ids.has(clip.id)||
     typeof clip.name!=="string"||!clip.name.trim()||clip.name.length>80||typeof clip.group!=="string"||clip.group.length>80||
     !Number.isInteger(clip.duration)||clip.duration<1||clip.duration>120000||
     !Array.isArray(clip.tracks)||clip.tracks.length>128)return null;
  if(clip.timing!==undefined&&(!clip.timing||!Number.isInteger(clip.timing.delay)||clip.timing.delay<0||clip.timing.delay>30000||
   !Number.isInteger(clip.timing.repeats)||clip.timing.repeats<0||clip.timing.repeats>20||typeof clip.timing.yoyo!=="boolean"))return null;
  ids.add(clip.id);
  const tracks=[],targets=new Set();
  for(const track of clip.tracks){
   if(!track||!Number.isSafeInteger(track.target))return null;
   const node=objects.get(track.target),fields=animationFields(node,track.property),key=track.target+":"+track.property;
   if(!fields||targets.has(key)||!Array.isArray(track.keys)||!track.keys.length||track.keys.length>256)return null;
   targets.add(key);
   let previous=-1;
   const keys=[];
   for(const frame of track.keys){
    if(!Number.isInteger(frame?.time)||frame.time<=previous||frame.time>clip.duration||
       !Array.isArray(frame.values)||frame.values.length!==fields.length)return null;
    if(!fields.every((field,i)=>{
     const value=frame.values[i];
     const spec=componentSchemas[node.kind]?.[track.property];
     const range=spec?.type==="Vector2"?[-10000,10000]:spec?.min!==undefined?[spec.min,spec.max]:spec?null:bounds[field];
     return range?Number.isFinite(value)&&value>=range[0]&&value<=range[1]:rgb(value);
    }))return null;
    if(frame.style!==undefined&&!easingStyles.includes(frame.style)||frame.direction!==undefined&&!easingDirections.includes(frame.direction))return null;
    previous=frame.time;
    keys.push({time:frame.time,values:[...frame.values],...(frame.style?{style:frame.style}:{}),...(frame.direction?{direction:frame.direction}:{})});
   }
   tracks.push({target:track.target,property:track.property,keys});
  }
  result.push({id:clip.id,name:clip.name,group:clip.group,duration:clip.duration,tracks,...(clip.timing?{timing:clip.timing}:{})});
 }
 return result;
}

function interpolate(a,b,t){
 if(typeof a==="number")return a+(b-a)*t;
 return "#"+[1,3,5].map(i=>{
  const start=parseInt(a.slice(i,i+2),16),end=parseInt(b.slice(i,i+2),16);
  return Math.max(0,Math.min(255,Math.round(start+(end-start)*t))).toString(16).padStart(2,"0");
 }).join("");
}

export function animationEase(t,style,direction){
 function bounceOut(v){
  if(v<1/2.75)return 7.5625*v*v;
  if(v<2/2.75)return 7.5625*(v-1.5/2.75)**2+.75;
  if(v<2.5/2.75)return 7.5625*(v-2.25/2.75)**2+.9375;
  return 7.5625*(v-2.625/2.75)**2+.984375;
 }
 const power={Quad:2,Cubic:3,Quart:4,Quint:5}[style];
 const input=v=>{
  if(v===0||v===1)return v;
  if(power)return v**power;
  switch(style){
   case "Sine":return 1-Math.cos(v*Math.PI/2);
   case "Circular":return 1-Math.sqrt(1-v*v);
   case "Exponential":return 2**(10*v-10);
   case "Back":return 2.70158*v**3-1.70158*v*v;
   case "Bounce":return 1-bounceOut(1-v);
   case "Elastic":return -(2**(10*v-10))*Math.sin((10*v-10.75)*2*Math.PI/3);
   default:return v;
  }
 };
 if(direction==="Out")return 1-input(1-t);
 if(direction==="InOut")return t<=.5?input(t*2)/2:1-input(2-2*t)/2;
 return input(t);
}
export function sampleAnimation(nodes,clip,time){
 const patches=new Map(),objects=new Map(nodes.map(node=>[node.id,node]));
 for(const track of clip.tracks){
  const node=objects.get(track.target),fields=animationFields(node,track.property);
  if(!fields)continue;
  const next=track.keys.findIndex(frame=>frame.time>time);
  const base={time:0,values:animationValues(node,track.property)};
  const before=next<0?track.keys.at(-1):track.keys[next-1]??base;
  const after=next<0?before:track.keys[next];
  const fraction=after.time===before.time?0:(time-before.time)/(after.time-before.time);
  const patch=patches.get(node.id)??{};
  const progress=animationEase(fraction,after.style,after.direction);
  const values=fields.map((_,i)=>interpolate(before.values[i],after.values[i],progress));
  if(isComponent(node.kind)){
   patch.props??={...node.props};
   patch.props[track.property]=fields.length===1?values[0]:values;
  }else fields.forEach((field,i)=>{patch[field]=values[i];});
  patches.set(node.id,patch);
 }
 return nodes.map(node=>patches.has(node.id)?{...node,...patches.get(node.id)}:node);
}

function luauValue(property,values){
 if(property==="Position"||property==="Size")return "UDim2.new("+values.join(", ")+")";
 if(property==="AnchorPoint"||property==="CanvasPosition"||property==="Offset")return "Vector2.new("+values.join(", ")+")";
 if(typeof values[0]==="string")return 'Color3.fromHex("'+values[0].slice(1)+'")';
 return String(values[0]);
}

export function animationClock(clip,elapsed,reverse=false){
 const {delay=0,repeats=0,yoyo=false}=clip.timing??{},duration=clip.duration, legs=(repeats+1)*(yoyo?2:1);
 const progress=Math.max(0,elapsed-delay),done=progress>=duration*legs;
 const leg=Math.min(legs-1,Math.floor(progress/duration));
 const step=done?duration:progress-leg*duration;
 const backwards=Boolean(reverse)!==(yoyo&&leg%2===1);
 return {time:backwards?duration-step:step,done};
}

export function interactiveAnimationLuau(clips,reference=id=>"element"+id){
 const lines=['local TweenService = game:GetService("TweenService")','local RunService = game:GetService("RunService")','local clips = {}'];
 for(const clip of clips){
  const {delay=0,repeats=0,yoyo=false}=clip.timing??{};
  lines.push('clips["'+clip.id+'"] = {duration = '+clip.duration/1000+', delay = '+delay/1000+', repeats = '+repeats+', yoyo = '+yoyo+', tracks = {');
  for(const track of clip.tracks){
   lines.push('    {target = '+reference(track.target)+', property = "'+track.property+'", keys = {');
   for(const key of track.keys){
    lines.push("        {time = "+key.time/1000+", value = "+luauValue(track.property,key.values)+", style = Enum.EasingStyle."+(key.style??"Linear")+", direction = Enum.EasingDirection."+(key.direction??"In")+"},");
   }
   lines.push("    }},");
  }
  lines.push("}}");
 }
 return lines.join("\n")+`
local playing = {}
local animationCallbacks = {}
local heartbeat
local function onAnimationComplete(id, callback)
    animationCallbacks[id] = animationCallbacks[id] or {}
    table.insert(animationCallbacks[id], callback)
end
local function waitAnimation(id)
    local playback = playing[id]
    while playback and playing[id] == playback do
        RunService.Heartbeat:Wait()
    end
end
local function animateTracks(clip, state, time)
    for index, track in ipairs(clip.tracks) do
        local previous = {time = 0, value = state.initial[index]}
        local value = previous.value
        for _, key in ipairs(track.keys) do
            if time < key.time then
                local alpha = TweenService:GetValue((time - previous.time) / (key.time - previous.time), key.style, key.direction)
                if type(value) == "number" then
                    value += (key.value - value) * alpha
                else
                    value = value:Lerp(key.value, alpha)
                end
                break
            end
            previous, value = key, key.value
        end
        track.target[track.property] = value
    end
end
local function tickAnimations(delta)
    for id, state in pairs(playing) do
        if state.paused then continue end
        local clip = clips[id]
        state.elapsed += delta
        if state.elapsed < clip.delay then continue end
        local progress = state.elapsed - clip.delay
        local legs = (clip.repeats + 1) * (clip.yoyo and 2 or 1)
        local done = progress >= clip.duration * legs
        local leg = math.min(legs - 1, math.floor(progress / clip.duration))
        local step = done and clip.duration or progress - leg * clip.duration
        local reverse = state.reverse ~= (clip.yoyo and leg % 2 == 1)
        animateTracks(clip, state, reverse and clip.duration - step or step)
        if done then
            playing[id] = nil
            for _, callback in ipairs(animationCallbacks[id] or {}) do task.defer(callback) end
        end
    end
    if next(playing) == nil then heartbeat:Disconnect(); heartbeat = nil end
end
local function controlAnimation(command, id)
    local clip, state = clips[id], playing[id]
    if not clip then return end
    if command == "stop" then playing[id] = nil; return end
    if command == "pause" then if state then state.paused = true end; return end
    if state then
        if command == "reverse" then
            if state.elapsed >= clip.delay then
                local progress = state.elapsed - clip.delay
                state.elapsed = clip.delay + math.floor(progress / clip.duration) * clip.duration
                    + math.min(clip.duration - 0.000001, clip.duration - progress % clip.duration)
            end
            state.reverse = not state.reverse
        end
        state.paused = false
        return
    end
    local initial = {}
    for index, track in ipairs(clip.tracks) do initial[index] = track.target[track.property] end
    playing[id] = {reverse = command == "reverse", elapsed = 0, initial = initial}
    if not heartbeat then heartbeat = RunService.Heartbeat:Connect(tickAnimations) end
end
`;
}

export function animationLuau(clips){
 if(!clips.length)return "";
 const lines=['local TweenService = game:GetService("TweenService")','local animations = {}'];
 for(const clip of clips){
  lines.push("",'animations["'+clip.id+'"] = {');
  for(const track of clip.tracks){
   lines.push('    { target = element'+track.target+', property = "'+track.property+'", keys = {');
   for(const key of track.keys){
    lines.push("        {time = "+key.time/1000+", value = "+luauValue(track.property,key.values)+", style = Enum.EasingStyle."+(key.style??"Linear")+", direction = Enum.EasingDirection."+(key.direction??"In")+"},");
   }
   lines.push("    } },");
  }
  lines.push("}");
 }
 return lines.join("\n")+`

local activeTracks = setmetatable({}, {__mode = "k"})
local function playAnimation(id)
    for _, track in ipairs(animations[id] or {}) do
        local target, property = track.target, track.property
        local properties = activeTracks[target] or {}
        activeTracks[target] = properties
        local previous = properties[property]
        local playback = {}
        properties[property] = playback
        if previous and previous.tween then
            previous.tween:Cancel()
        end
        task.spawn(function()
            local time = 0
            for _, key in ipairs(track.keys) do
                if properties[property] ~= playback or not target.Parent then
                    break
                end
                local duration = key.time - time
                if duration == 0 then
                    target[property] = key.value
                else
                    local tween = TweenService:Create(target, TweenInfo.new(duration, key.style, key.direction), {
                        [property] = key.value,
                    })
                    playback.tween = tween
                    tween:Play()
                    local state = tween.Completed:Wait()
                    if state ~= Enum.PlaybackState.Completed then
                        break
                    end
                end
                time = key.time
            end
            if properties[property] == playback then
                properties[property] = nil
            end
        end)
    end
end

-- Call playAnimation with an animation ID from the table above.
`;
}
