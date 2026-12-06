// Stable keys belong to the caller. Draft edits are isolated until Apply.
export function openLayoutSettings({host,title,tr,action,control,groups,items,current,apply,preview}){
 const dialog=document.createElement("dialog"),heading=document.createElement("h2"),body=document.createElement("div");
 dialog.className="rp-color-dialog ui-editor-layout-settings";
 heading.textContent=tr(title);dialog.setAttribute("aria-label",heading.textContent);
 let draft,drag,committed=false;
 function reset(value){
  draft=items.map(item=>({...item,...value?.find(entry=>entry.id===item.id)}))
   .sort((a,b)=>(value?.findIndex(x=>x.id===a.id)??0)-(value?.findIndex(x=>x.id===b.id)??0));
 }
 reset(current);
 function refresh(){preview?.(draft);render();}
 function render(){
  body.replaceChildren();
  for(const [group,label] of groups){
   const section=document.createElement("fieldset"),legend=document.createElement("legend");
   legend.textContent=tr(label);section.append(legend);
   for(const item of draft.filter(item=>item.group===group)){
    const row=document.createElement("div");
    row.className="ui-editor-layout-row";row.draggable=true;
    const [name,shown]=control(item.id,item.label,"checkbox");
    shown.checked=!item.hidden;shown.onchange=()=>{item.hidden=!shown.checked;preview?.(draft);};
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
   section.ondragover=event=>{if(drag)event.preventDefault();};
   section.ondrop=event=>{if(!drag||event.defaultPrevented)return;event.preventDefault();drag.group=group;drag=null;refresh();};
   body.append(section);
  }
 }
 dialog.append(heading,body,action("Reset to defaults","Refresh",()=>{reset(null);refresh();}),
  action("Cancel","Close",()=>dialog.close()),action("Apply","Check",()=>{committed=true;apply(draft.map(({id,group,hidden})=>({id,group,hidden:Boolean(hidden)})));dialog.close();}));
 dialog.addEventListener("close",()=>{if(!committed)preview?.(current);dialog.remove();},{once:true});
 host.append(dialog);render();dialog.showModal();
}
