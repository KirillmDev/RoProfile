export function createEditorControls({tr,addIcon}){
function control(name,label,type,options=[]){
 const wrapper=document.createElement("label"),title=document.createElement("span");
 title.textContent=tr(label);
 const input=document.createElement(type==="select"?"select":"input");
 input.name=name;
 if(type==="select"){
  input.setAttribute("aria-label",tr(label));
  for(const option of options)input.add(new Option(tr((name==="fontWeight"||name==="fontStyle"||name==="gradientTarget"?"UI editor ":"")+option),option));
 }else input.type=type;
 if(type!=="checkbox")input.classList.add("rp-tool-field");
 if(type==="checkbox"){
  wrapper.classList.add("rp-check-label");
  input.classList.add("rp-check");
  wrapper.append(input,title);
 }else wrapper.append(title,input);
 return [wrapper,input];
}
function action(label,image,handler){
 const button=document.createElement("button");button.type="button";button.className="button button-outline";
 button.textContent=tr(label);addIcon(button,image);button.onclick=handler;return button;
}
function compactAction(button){
 const label=button.textContent.trim();
 button.setAttribute("aria-label",label);button.dataset.caption=label;
 button.classList.add("ui-editor-icon-action");
  for(const part of [...button.childNodes])if(part.nodeType===Node.TEXT_NODE)part.remove();
 const caption=document.createElement("span");caption.className="ui-editor-action-label";caption.textContent=label;button.append(caption);
}
return {action,control,compactAction};
}
