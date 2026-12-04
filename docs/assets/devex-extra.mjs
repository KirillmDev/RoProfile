import {mixedDevex,reverseDevex,formatUSD} from "./devex-extra-core.mjs?v=1";
import {attachNumber,calculatorValue} from "./calculator-number.mjs?v=1.2";
const root=document.querySelector("#devex-extra");
if(root){
 const forms=[...root.querySelectorAll("form")];
 for(const form of forms){
  const fields=[...form.querySelectorAll("input")],error=form.querySelector("[data-devex-error]"),out=form.querySelector("[data-devex-output]");
  if(form.id==="devex-mixed")for(const input of fields)attachNumber(input,input.value,0,999999999999,()=>error.textContent);
  function render(){
   try{
    if(form.id==="devex-mixed"){
     const result=mixedDevex(Object.fromEntries(fields.map(el=>[el.name,calculatorValue(el)])));
     out.querySelector('[data-value="robux"]').textContent=result.robux.toLocaleString("en-US")+" R$";
     out.querySelector('[data-value="usd"]').textContent=formatUSD(result.cents);
     out.querySelector('[data-minimum="yes"]').hidden=!result.meetsMinimum;
     out.querySelector('[data-minimum="no"]').hidden=result.meetsMinimum;
    }else{
     const result=reverseDevex(fields[0].value);
     for(const [key,value] of Object.entries(result))out.querySelector('[data-value="'+key+'"]').textContent=value.toLocaleString("en-US")+" R$";
    }
    out.hidden=false;error.hidden=true;
   }catch{out.hidden=true;error.hidden=false;}
  }
  form.addEventListener("input",render);
  form.addEventListener("submit",e=>{e.preventDefault();render()});
  render();
 }
}
