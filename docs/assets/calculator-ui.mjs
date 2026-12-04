import {calculatorIntent,calculatorHref} from "./connected-tools.mjs?v=1";
import {calculate,definitions,rateLabels} from "./calculators.mjs?v=1.8.0";
import {attachNumber,calculatorValue} from "./calculator-number.mjs?v=1.2";
import {CURRENCIES,getCurrency,setCurrency,currencyName,getRates,equivalent,resultUSD} from "./currency.mjs?v=1";
import {tr as translate} from "./locales.mjs?v=2.4.19";
const lang=()=>{try{return JSON.parse(localStorage.getItem("roprofile.appearance.v1")||"{}").language||"en"}catch{return "en"}},tr=s=>translate(lang(),s);
const form=document.querySelector("#calculator");
if(form){
 const key=form.dataset.calculator,d=definitions[key],inputs=document.querySelector("#calc-inputs"),results=document.querySelector("#calc-results"),note=document.querySelector("#calc-note"),copy=document.querySelector("#calc-copy"),message=document.querySelector("#calc-message");let last="";const incoming=calculatorIntent(location.search,d,CURRENCIES);
 for(const [name,label,initial,min,max] of d.inputs){
 const wrap=document.createElement("label");wrap.className="calc-field";const title=document.createElement("span");title.textContent=tr(label);wrap.append(title);let input;
 if(Array.isArray(min)){input=document.createElement("select");for(const v of min)input.append(new Option(tr(rateLabels[v]),v,v===(incoming.values[name]??initial),v===(incoming.values[name]??initial)))}
 else{input=document.createElement("input");attachNumber(input,incoming.values[name]??initial,min,max,tr)}
 input.name=name;wrap.append(input);inputs.append(wrap)
 }
 const icon=(name)=>{const img=document.createElement("img");img.src="/assets/icons/"+name+".svg";img.alt="";img.width=20;img.height=20;return img};
 let renderedRows=[],lastResult=null,rates=null,rateRequest=null,rateError=false;
 const fx=document.createElement("section");fx.className="calc-fx";fx.setAttribute("data-no-translate","");const field=document.createElement("label");field.className="calc-field";const label=document.createElement("span");label.textContent=tr("Display currency");const currency=document.createElement("select");for(const v of CURRENCIES)currency.append(new Option(currencyName(v,lang()),v));currency.value=incoming.currency||getCurrency();field.append(label,currency);fx.append(field);
 const toggle=document.createElement("label"),check=document.createElement("input");toggle.className="calc-fx-toggle";check.type="checkbox";check.checked=key==="devex";toggle.append(check,document.createTextNode(tr("Show estimated DevEx equivalent")));if(key!=="devex")fx.append(toggle);
 const valuesBox=document.createElement("div"),rateNote=document.createElement("p"),retry=document.createElement("button");retry.type="button";retry.className="button button-outline calc-fx-retry";retry.textContent=tr("Retry exchange rates");retry.hidden=true;retry.onclick=()=>loadFX();valuesBox.setAttribute("aria-live","polite");rateNote.className="calc-note";rateNote.setAttribute("role","status");fx.append(valuesBox,rateNote,retry);results.after(fx);
 function renderFX(){
  valuesBox.replaceChildren();rateNote.replaceChildren();retry.hidden=true;currency.disabled=!check.checked;fx.setAttribute("aria-busy",String(!!rateRequest));if(!lastResult||!check.checked)return;
  const code=currency.value;if(key==="devex"&&code==="USD"){rateNote.textContent=tr("Select a currency to see an approximate conversion.");return;}
  if(code!=="USD"&&!rates){rateNote.textContent=tr(rateError?"Exchange rates unavailable. USD and Robux results remain available.":"Loading reference exchange rates…");retry.hidden=!rateError||!!rateRequest;return}
  const quote=rates?.rates?.[code];if(code!=="USD"&&!quote){rateNote.textContent=tr("Exchange rates unavailable. USD and Robux results remain available.");return}
  for(const [k,v] of lastResult.rows){if(key==="devex"&&k!=="Estimated gross USD")continue;const usd=resultUSD(v);if(usd===null)continue;const formatted=equivalent(usd,code,rates?.rates,lang());if(formatted===null)continue;const row=document.createElement("div"),name=document.createElement("span"),value=document.createElement("strong");row.className="calc-result calc-fx-result";name.textContent=tr(key==="devex"?"Estimated equivalent":k)+" · "+code;value.textContent=formatted;row.append(name,value);valuesBox.append(row)}
  if(key!=="devex"){rateNote.append(document.createTextNode(tr("Illustrative equivalent at the standard DevEx rate ($0.0038 per eligible Earned Robux). Robux balances and purchase prices are not cash.")));}
  if(code!=="USD"){if(rateError)retry.hidden=!!rateRequest;if(rateNote.textContent)rateNote.append(document.createTextNode(" "));const a=document.createElement("a");a.href="https://frankfurter.dev/";a.target="_blank";a.rel="noopener noreferrer";a.textContent="Frankfurter";rateNote.append(a,document.createTextNode(" · "+tr("Reference rate date")+": "+quote.date+" · 1 USD = "+quote.rate.toLocaleString(lang())+" "+code+((rateError||rates.cache?.stale||Date.now()-Date.parse(quote.date)>7*86400000)?" · "+tr("Stale reference rates"):"")+". "+tr("Approximate conversion; actual bank rates and fees may differ.")));}
 }
 function loadFX(){renderFX();if(currency.value==="USD"||!check.checked||rateRequest)return;rateError=false;rateRequest=getRates().then(v=>{rates=v;rateError=false},()=>{rateError=true}).finally(()=>{rateRequest=null;renderFX()});renderFX()}
 currency.onchange=()=>{setCurrency(currency.value);loadFX();updateHistory()};check.onchange=loadFX;document.addEventListener("rp-currency-change",e=>{currency.value=e.detail;loadFX();updateHistory()});
 function render(){message.textContent="";try{const values=Object.fromEntries([...inputs.querySelectorAll("input,select")].map(el=>[el.name,calculatorValue(el)]));const r=calculate(key,values);lastResult=r;
 if(renderedRows.length!==r.rows.length||renderedRows.some((row,i)=>row.key!==r.rows[i][0])){results.replaceChildren();renderedRows=r.rows.map(([k,v],i)=>{const row=document.createElement("div");row.className="calc-result"+(i===0?" calc-result-primary":"");const label=document.createElement("span"),value=document.createElement("strong");label.textContent=tr(k);value.textContent=tr(v);row.append(label,value);results.append(row);window.rpMotion?.enter(row,i*35);return{key:k,label,value}})}
 else for(const [i,[k,v]] of r.rows.entries()){const target=renderedRows[i].value;if(target.textContent!==tr(v)){target.textContent=tr(v);window.rpMotion?.value(target,i*25)}}
 renderFX();note.textContent=tr(r.note);last=tr(r.title)+"\n"+r.rows.map(x=>x.map(tr).join(": ")).join("\n")+"\n"+tr(r.note);copy.disabled=false;share.disabled=false;updateHistory()}
 catch(e){lastResult=null;renderFX();renderedRows=[];results.replaceChildren();const error=document.createElement("p");error.className="calc-error";error.textContent=tr(e.message);results.append(error);note.textContent="";last="";copy.disabled=true;share.disabled=true;updateHistory()}}
 form.addEventListener("submit",e=>{e.preventDefault();render();if(last)window.roprofileTrack?.("calculator_used",key)});
 form.addEventListener("input",render);form.addEventListener("change",render);form.addEventListener("reset",()=>setTimeout(()=>{for(const input of inputs.querySelectorAll("input")){input.setCustomValidity("");input.setAttribute("aria-invalid","false")}render()},0));
 const history=document.querySelector("[data-rate-history]");
 function updateHistory(){
  if(!history)return;
  const prefix=document.documentElement.lang==="en"?"":"/"+document.documentElement.lang;
  const path=prefix+"/tools/rate-history/";
  if(!last){history.href=path;return;}
  const values=Object.fromEntries([...inputs.querySelectorAll("input,select")].map(el=>[el.name,calculatorValue(el)]));
  history.href=path+new URL(calculatorHref(key,d,values,currency.value,CURRENCIES),location.origin).search;
 }
 const share=document.createElement("button");share.type="button";share.className="button button-outline";share.classList.add("calc-share");
 const shareLabel=tr("Copy calculator link");
 share.setAttribute("aria-label",shareLabel);
 share.dataset.tooltip=shareLabel;
 share.append(icon("Share"));
 share.addEventListener("keydown",event=>{if(event.key==="Escape")share.dataset.tooltipHidden=""});
 for(const event of ["pointerleave","blur"])share.addEventListener(event,()=>delete share.dataset.tooltipHidden);
 share.onclick=async()=>{if(!last)return;try{const values=Object.fromEntries([...inputs.querySelectorAll("input,select")].map(el=>[el.name,calculatorValue(el)]));await navigator.clipboard.writeText(new URL(calculatorHref(key,d,values,currency.value,CURRENCIES),location.origin).href);message.textContent=tr("Copied!")}catch{message.textContent=tr("Clipboard unavailable.")}};const actions=document.createElement("div");
 actions.className="calc-result-actions";
 copy.before(actions);
 actions.append(copy,share);
 copy.prepend(icon("Copy"));copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(last+(valuesBox.children.length?"\n"+[...valuesBox.children].map(row=>[...row.children].map(n=>n.textContent).join(": ")).join("\n")+"\n"+rateNote.textContent:""));window.roprofileTrack?.("result_copied",key);message.textContent=tr("Copied!")}catch{message.textContent=tr("Could not copy. Select the result text instead.")}});render();loadFX()
}
