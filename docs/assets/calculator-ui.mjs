import {calculate,definitions,rateLabels} from "./calculators.mjs?v=1.8.0";
import {attachNumber,calculatorValue} from "./calculator-number.mjs?v=1.1";
const form=document.querySelector("#calculator");
if(form){
 const key=form.dataset.calculator,d=definitions[key],inputs=document.querySelector("#calc-inputs"),results=document.querySelector("#calc-results"),note=document.querySelector("#calc-note"),copy=document.querySelector("#calc-copy"),message=document.querySelector("#calc-message");let last="";
 for(const [name,label,initial,min,max] of d.inputs){
 const wrap=document.createElement("label");wrap.className="calc-field";const title=document.createElement("span");title.textContent=label;wrap.append(title);let input;
 if(Array.isArray(min)){input=document.createElement("select");for(const v of min)input.append(new Option(rateLabels[v],v,v===initial,v===initial))}
 else{input=document.createElement("input");attachNumber(input,initial,min,max)}
 input.name=name;wrap.append(input);inputs.append(wrap)
 }
 const icon=(name)=>{const img=document.createElement("img");img.src="/assets/icons/"+name+".svg";img.alt="";img.width=20;img.height=20;return img};
 let renderedRows=[];
 function render(){message.textContent="";try{const values=Object.fromEntries([...inputs.querySelectorAll("input,select")].map(el=>[el.name,calculatorValue(el)]));const r=calculate(key,values);
 if(renderedRows.length!==r.rows.length||renderedRows.some((row,i)=>row.key!==r.rows[i][0])){results.replaceChildren();renderedRows=r.rows.map(([k,v],i)=>{const row=document.createElement("div");row.className="calc-result"+(i===0?" calc-result-primary":"");const label=document.createElement("span"),value=document.createElement("strong");label.textContent=k;value.textContent=v;row.append(label,value);results.append(row);window.rpMotion?.enter(row,i*35);return{key:k,label,value}})}
 else for(const [i,[k,v]] of r.rows.entries()){const target=renderedRows[i].value;if(target.textContent!==v){target.textContent=v;window.rpMotion?.value(target,i*25)}}
 note.textContent=r.note;last=r.title+"\n"+r.rows.map(x=>x.join(": ")).join("\n")+"\n"+r.note;copy.disabled=false}
 catch(e){renderedRows=[];results.replaceChildren();const error=document.createElement("p");error.className="calc-error";error.textContent=e.message;results.append(error);note.textContent="";last="";copy.disabled=true}}
 form.addEventListener("submit",e=>{e.preventDefault();render();if(last)window.roprofileTrack?.("calculator_used",key)});
 form.addEventListener("input",render);form.addEventListener("change",render);form.addEventListener("reset",()=>setTimeout(()=>{for(const input of inputs.querySelectorAll("input")){input.setCustomValidity("");input.setAttribute("aria-invalid","false")}render()},0));
 copy.prepend(icon("Copy"));copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(last);window.roprofileTrack?.("result_copied",key);message.textContent="Copied!"}catch{message.textContent="Could not copy. Select the result text instead."}});render()
}
