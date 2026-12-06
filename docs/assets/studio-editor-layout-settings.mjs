// Stable keys belong to the caller. Draft edits are isolated until Apply.
export function openLayoutSettings({host,title,tr,action,control,groups,items,current,apply,preview,groupControls=false}){
 const dialog=document.createElement("dialog"),heading=document.createElement("h2"),body=document.createElement("div");
 dialog.className="rp-color-dialog ui-editor-layout-settings";
 heading.textContent=tr(title);dialog.setAttribute("aria-label",heading.textContent);
 let draft,drag,dragGroup,order,separators,committed=false;
 function reset(value){
  order=[...groups].sort(([a],[b])=>groupPosition(a)-groupPosition(b));
  separators=new Map(groups.map(([id])=>[id,value?.find(entry=>entry.id==="$group:"+id)?.separator!==false]));
  function groupPosition(id){
   const position=value?.findIndex(entry=>entry.id==="$group:"+id)??-1;
   return position<0?Infinity:position;
  }
  draft=items.map(item=>({...item,...value?.find(entry=>entry.id===item.id)}))
   .sort((a,b)=>itemPosition(a.id)-itemPosition(b.id));
  function itemPosition(id){
   const position=value?.findIndex(entry=>entry.id===id)??-1;
   return position<0?Infinity:position;
  }
 }
 reset(current);
 function snapshot(){
  const commands=draft.map(({id,group,hidden})=>({id,group,hidden:Boolean(hidden)}));
  if(!groupControls)return commands;
  return [...order.map(([id])=>({id:"$group:"+id,separator:separators.get(id)})),...commands];
 }
 function refresh(){preview?.(snapshot());render();}
 function render(){
  body.replaceChildren();
  for(const [group,label] of order){
   const section=document.createElement("fieldset"),legend=document.createElement("legend");
   legend.textContent=tr(label);section.append(legend);
   if(groupControls){
    legend.draggable=true;
    legend.ondragstart=event=>{dragGroup=group;event.dataTransfer.setData("text/plain",group);};
    legend.ondragend=()=>{dragGroup=null;};
    const [label,separator]=control(group+"-separator","Show group separator","checkbox");
    separator.checked=separators.get(group);
    separator.onchange=()=>{separators.set(group,separator.checked);preview?.(snapshot());};
    section.append(label);
    const index=order.findIndex(([id])=>id===group);
    const move=(delta)=>{
     const [value]=order.splice(index,1);order.splice(index+delta,0,value);refresh();
    };
    const up=action("Move group up","ChevronUp",()=>move(-1)),down=action("Move group down","ArrowDown",()=>move(1));
    up.disabled=index===0;down.disabled=index===order.length-1;section.append(up,down);
   }
   for(const item of draft.filter(item=>item.group===group)){
    const row=document.createElement("div");
    row.className="ui-editor-layout-row";row.draggable=true;
    const [name,shown]=control(item.id,item.label,"checkbox");
    shown.checked=!item.hidden;shown.onchange=()=>{item.hidden=!shown.checked;preview?.(snapshot());};
    row.ondragstart=event=>{drag=item;event.dataTransfer.setData("text/plain",item.id);};
    row.ondragend=()=>{drag=null;};
    row.ondragover=event=>{if(drag)event.preventDefault();};
    row.ondrop=event=>{
     if(!drag||drag===item)return;
     event.preventDefault();
     draft.splice(draft.indexOf(drag),1);drag.group=item.group;
     draft.splice(draft.indexOf(item),0,drag);drag=null;refresh();
    };
    row.append(name);
    if(groups.length>1){
     const [wrapper,input]=control(item.id+"-group","Group","select");
     input.replaceChildren(...groups.map(([id,label])=>new Option(tr(label),id)));
     input.value=item.group;input.onchange=()=>{item.group=input.value;refresh();};row.append(wrapper);
    }
    section.append(row);
   }
   section.ondragover=event=>{if(drag||dragGroup!=null)event.preventDefault();};
   section.ondrop=event=>{
    if(event.defaultPrevented)return;
    if(dragGroup!=null){
     event.preventDefault();
     const target=order.findIndex(([id])=>id===group);
     const [value]=order.splice(order.findIndex(([id])=>id===dragGroup),1);
     order.splice(target,0,value);dragGroup=null;refresh();
    }else if(drag){event.preventDefault();drag.group=group;drag=null;refresh();}
   };
   body.append(section);
  }
 }
 dialog.append(heading,body,action("Reset to defaults","Refresh",()=>{reset(null);refresh();}),
  action("Cancel","Close",()=>dialog.close()),action("Apply","Check",()=>{committed=true;apply(snapshot());dialog.close();}));
 dialog.addEventListener("close",()=>{if(!committed)preview?.(current);dialog.remove();},{once:true});
 host.append(dialog);render();dialog.showModal();
}
