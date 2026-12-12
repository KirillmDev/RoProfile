const token=/--\[(=*)\[[\s\S]*?(?:\]\1\]|$)|--[^\n]*|\[(=*)\[[\s\S]*?(?:\]\2\]|$)|"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?|`(?:\\[\s\S]|[^`\\])*`?|\b(?:0[xX][\da-fA-F_]+|0[bB][01_]+|\d[\d_]*(?:\.[\d_]*)?(?:[eE][+-]?[\d_]+)?)\b|[A-Za-z_]\w*|[^]/g;
const keywords=new Set("and break continue do else elseif end export false for function if in local nil not or repeat return then true type until while".split(" "));
const builtins=new Set("assert error ipairs pairs next print warn pcall require select tonumber tostring typeof type task game script workspace Enum Instance TweenInfo Vector2 UDim2 Color3".split(" "));
export function tokenizeLuau(source){
 const result=[];
 for(const match of source.matchAll(token)){
  const value=match[0],kind=value.startsWith("--")?"comment":/^["'`]/.test(value)||/^\[=*\[/.test(value)?"string":
   /^\d/.test(value)?"number":keywords.has(value)?"keyword":builtins.has(value)?"builtin":"";
  const last=result.at(-1);
  if(last?.kind===kind)last.value+=value;
  else result.push({kind,value});
 }
 return result;
}

export function luauIndent(line){
 const whitespace=line.match(/^\s*/)[0],code=line.slice(whitespace.length);
 const significant=tokenizeLuau(code).filter(part=>part.kind!=="comment"&&part.kind!=="string").map(part=>part.value).join("").trimEnd();
 return whitespace+(/(?:\b(?:then|do|repeat|else|function)\s*\)?|\bfunction\b.*\)|[({\[])$/.test(significant)?"    ":"");
}

export function createLuauSource({tr,action,limit,onEdit}){
 const root=document.createElement("section");root.className="ui-luau-source";
 const tools=document.createElement("div");tools.className="ui-luau-search";
 const search=document.createElement("input");search.type="search";search.className="rp-tool-field";
 search.placeholder=tr("Find in source");search.setAttribute("aria-label",search.placeholder);
 const status=document.createElement("span");status.setAttribute("role","status");
 const pane=document.createElement("div");pane.className="ui-luau-pane";
 const gutter=document.createElement("pre");gutter.className="ui-luau-gutter";gutter.setAttribute("aria-hidden","true");
 const code=document.createElement("pre");code.className="ui-luau-code";code.setAttribute("aria-hidden","true");
 const editor=document.createElement("textarea");editor.className="ui-luau-input";editor.wrap="off";editor.spellcheck=false;
 editor.maxLength=limit;editor.setAttribute("aria-label",tr("Luau source"));
 function scroll(){
  code.scrollTop=editor.scrollTop;code.scrollLeft=editor.scrollLeft;gutter.scrollTop=editor.scrollTop;
 }
 function render(){
  const fragment=document.createDocumentFragment();
  for(const {kind,value} of tokenizeLuau(editor.value)){
   if(kind){const span=document.createElement("span");span.dataset.token=kind;span.textContent=value;fragment.append(span);}
   else fragment.append(value);
  }
  fragment.append("\n");code.replaceChildren(fragment);
  gutter.textContent=Array.from({length:editor.value.split("\n").length},(_,i)=>i+1).join("\n")+"\n";
  scroll();
 }
 function setText(value,readOnly=false){
  editor.value=value;editor.readOnly=readOnly;editor.scrollTop=editor.scrollLeft=0;
  search.value="";status.textContent="";render();
 }
 function find(direction){
  const needle=search.value.trim();
  if(!needle){status.textContent="";return;}
  const text=editor.value;
  const from=direction>0?editor.selectionEnd:editor.selectionStart-1;
  let index=direction>0?text.indexOf(needle,from):from>=0?text.lastIndexOf(needle,from):-1;
  if(index<0)index=direction>0?text.indexOf(needle):text.lastIndexOf(needle);
  if(index<0){status.textContent=tr("No matches found.");return;}
  editor.focus();editor.setSelectionRange(index,index+needle.length);
  const line=text.slice(0,index).split("\n").length;
  editor.scrollTop=Math.max(0,(line-3)*parseFloat(getComputedStyle(editor).lineHeight));scroll();
  status.textContent=tr("Line")+" "+line;
 }
 editor.addEventListener("input",()=>{render();onEdit?.(editor.value);});
 editor.addEventListener("scroll",scroll);
 search.addEventListener("keydown",event=>{
  if(event.key!=="Enter")return;
  event.preventDefault();find(event.shiftKey?-1:1);
 });
 editor.addEventListener("keydown",event=>{
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="f"){
   event.preventDefault();search.focus();search.select();return;
  }
  if(editor.readOnly||event.isComposing||!["Enter","Tab"].includes(event.key))return;
  if(event.key==="Tab"&&(event.shiftKey||event.ctrlKey||event.metaKey))return;
  event.preventDefault();
  const line=editor.value.slice(0,editor.selectionStart).split("\n").at(-1);
  const replacement=event.key==="Tab"?"    ":"\n"+luauIndent(line);
  if(editor.value.length-(editor.selectionEnd-editor.selectionStart)+replacement.length>limit)return;
  // insertText preserves the native undo stack in Chromium.
  if(!document.execCommand("insertText",false,replacement)){
   editor.setRangeText(replacement,editor.selectionStart,editor.selectionEnd,"end");
   editor.dispatchEvent(new Event("input",{bubbles:true}));
  }
 });
 tools.append(search,action("Previous match","ArrowLeft",()=>find(-1)),action("Next match","ArrowRight",()=>find(1)),status);
 pane.append(gutter,code,editor);root.append(tools,pane);
 return {root,editor,setText};
}
