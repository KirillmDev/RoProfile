import {classify} from "./search-core.mjs";
const forms=document.querySelectorAll(".rp-universal-search");
for(const form of forms){
 const input=form.elements.query,select=form.elements.kind,status=form.querySelector("[role=status]"),button=form.querySelector("button[type=submit]");
 const tr=s=>window.rpTranslate?.(s)||s;
 function update(){if(!input.value.trim()){status.textContent=tr("Enter a username, ID or Roblox link.");return;}const d=classify(input.value,select.value);status.textContent=tr(d.error|| (d.ambiguous?"Select the type of Roblox ID.":"Detected:"))+(d.kind?" "+tr(select.querySelector('option[value="'+d.kind+'"]').textContent):"");}
 input.addEventListener("input",update);select.addEventListener("change",update);
 form.addEventListener("submit",e=>{e.preventDefault();const d=classify(input.value,select.value);if(d.error||d.ambiguous){update();if(d.ambiguous)select.focus();return;}const p=new URLSearchParams(d.username?{username:d.username}:{id:d.id});const href="/explorer/"+d.kind+"/?"+p;location.href=window.rpLocaleNavigation?.localHref(href)||href;});
 update();
}
