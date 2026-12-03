import {comparisonInput,validateExperience,metrics,metricValue,rating} from "./experience-compare-core.mjs?v=1";
import {tr as translate} from "./locales.mjs?v=2.4.14";
const $=s=>document.querySelector(s),tr=s=>translate(document.documentElement.lang,s),form=$("#compare-form"),status=$("#compare-status"),results=$("#compare-results"),cancel=$("#compare-cancel"),submit=form.querySelector('[type="submit"]');
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
results.setAttribute("data-no-translate","");
const fmt=v=>v===null?"—":v.toLocaleString(document.documentElement.lang,{maximumFractionDigits:1});
let revision=0,controller=null;
function message(s){status.textContent=tr(s)}
function busy(v){submit.disabled=v;cancel.disabled=!v;form.setAttribute("aria-busy",String(v));for(const field of form.querySelectorAll("input,select"))field.disabled=v}
function render(rows){
 results.replaceChildren();if(!rows.length)return;
 const unique=new Set(),valid=rows.filter(r=>{if(!r.data)return true;if(unique.has(r.data.id))return false;unique.add(r.data.id);return true});
 const grid=make("div",null,"rp-compare-grid");
 for(const row of valid){const card=make("article",null,"calc-panel rp-compare-card");
  if(!row.data){card.append(make("h2",tr("Experience")+" "+row.slot),make("p",tr(row.error||"Unavailable")));grid.append(card);continue}
  const d=row.data,f=d.fields,head=make("div",null,"rp-compare-head"),img=make("img");img.alt="";img.width=56;img.height=56;
  try{const url=new URL(d.image);if(url.protocol==="https:"&&url.hostname.endsWith(".rbxcdn.com")&&!url.username&&!url.password&&!url.port){img.src=url.href;img.onerror=()=>img.remove();head.append(img)}}catch{}
  const text=make("div");text.append(make("h2",d.name),make("p",tr("Universe ID")+": "+d.id));head.append(text);card.append(head);
  const dl=make("dl");for(const k of metrics){const v=metricValue(f[k]);const item=make("div");item.append(make("dt",tr(k)),make("dd",fmt(v)));dl.append(item)}
  const score=rating(f),item=make("div");item.append(make("dt",tr("Positive rating")),make("dd",score===null?"—":fmt(score)+"%"));dl.append(item);card.append(dl);
  const time=Date.parse(d.cache?.updatedAt);card.append(make("p",tr("Observation time")+": "+(Number.isFinite(time)?new Date(time).toLocaleString(document.documentElement.lang):"—"),"muted"));if(d.cache?.stale)card.append(make("p",tr("Cached data"),"muted"));if(d.cache?.partial)card.append(make("p",tr("Some fields temporarily unavailable"),"muted"));
  const link=make("a",tr("Game Explorer"),"button button-outline");link.href="/explorer/game/?universeId="+d.id;card.append(link);grid.append(card);
 }
 results.append(grid);if(valid.length<rows.length)results.append(make("p",tr("Duplicate experiences were merged."),"muted"));
}
cancel.onclick=()=>{revision++;controller?.abort();busy(false);message("Cancelled.")};
$("#compare-clear").onclick=()=>{cancel.onclick();form.reset();results.replaceChildren();message("")};
form.onsubmit=async e=>{
 e.preventDefault();const current=++revision;controller?.abort();controller=new AbortController();const signal=controller.signal;results.replaceChildren();const inputs=[],seen=new Set();
 try{for(let n=1;n<=4;n++){const value=comparisonInput($("#compare-"+n).value,$("#compare-type-"+n).value);if(!value)continue;const key=value.type+":"+value.id;if(!seen.has(key)){seen.add(key);inputs.push({...value,slot:n})}}if(inputs.length<2)throw Error("Enter at least two distinct identifiers.");}
 catch(e){message(e.message);busy(false);return}
 busy(true);message("Loading Roblox information…");const rows=[];
 try{for(const input of inputs){if(signal.aborted)return;const p=new URLSearchParams(input.type==="universe"?{universeId:input.id}:{id:input.id});
  try{const response=await fetch("https://api.roprofile.fun/api/game?"+p,{signal:AbortSignal.any([signal,AbortSignal.timeout(25000)])});if(current!==revision)return;
   if(response.status===429){rows.push({slot:input.slot,error:"Request limit reached."});render(rows);const wait=Number(response.headers.get("Retry-After"));message(Number.isFinite(wait)&&wait>0?"Temporarily rate limited. Try again in "+Math.ceil(wait)+" seconds.":"Request limit reached.");return}
   if(!response.ok)throw Error(response.status===404?"Resource not found. Check the ID or URL.":"Resource lookup failed");
   const data=validateExperience(await response.json(),input);if(current!==revision)return;rows.push({slot:input.slot,data});
  }catch(e){if(current!==revision||signal.aborted)return;rows.push({slot:input.slot,error:e.name==="TimeoutError"?"Request timed out. Try again.":e.message})}
  render(rows);
 }message(rows.every(r=>!r.data)?"No experience data available.":rows.some(r=>!r.data)?"Comparison complete with unavailable results.":"Comparison complete.");}finally{if(current===revision)busy(false)}
};
