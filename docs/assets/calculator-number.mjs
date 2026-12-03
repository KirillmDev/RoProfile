// Display grouped whole numbers without passing separators into the calculator engine.
export function digitsOf(value){const s=String(value??"").trim();if(/^\d+$/.test(s))return s;if(/^\d{1,3}(?:,\d{3})+$/.test(s)||/^\d{1,3}(?:[ \u00a0\u202f]\d{3})+$/.test(s))return s.replace(/[, \u00a0\u202f]/g,"");return null}
export function groupDigits(s){return String(s).replace(/\B(?=(\d{3})+(?!\d))/g,",")}
export function caretForDigits(s,count){if(count<=0)return 0;let n=0;for(let i=0;i<s.length;i++)if(/\d/.test(s[i])&&++n===count)return i+1;return s.length}
export function calculatorValue(input){return input.dataset.calcNumber==="true"?(digitsOf(input.value)??""):input.value}
export function attachNumber(input,initial,min,max,tr=s=>s){
 input.type="text";input.inputMode="numeric";input.autocomplete="off";input.spellcheck=false;input.required=true;input.dataset.calcNumber="true";input.classList.add("calc-number");input.maxLength=24;
 const initialDigits=digitsOf(initial);input.defaultValue=initialDigits===null?"":groupDigits(initialDigits);
 const validate=()=>{const s=digitsOf(input.value),n=s===null?NaN:Number(s);const ok=Number.isSafeInteger(n)&&n>=min&&n<=max;input.setCustomValidity(ok||!input.value?"":tr("Enter a whole number from {min} to {max}.").replace("{min}",groupDigits(min)).replace("{max}",groupDigits(max)));input.setAttribute("aria-invalid",String(!!input.value&&!ok));return ok};
 function format(edit=false){const s=input.value,at=input.selectionStart??s.length;let raw=digitsOf(s);if(edit&&/^[\d,]+$/.test(s))raw=s.replace(/,/g,"");if(raw!==null){const next=groupDigits(raw),count=(s.slice(0,at).match(/\d/g)||[]).length;if(next!==s){input.value=next;const pos=caretForDigits(next,count);input.setSelectionRange(pos,pos)}}validate()}
 let previouslyValid=true;
 input.addEventListener("input",e=>{const editing=previouslyValid&&(!e.inputType||e.inputType.startsWith("delete")||(e.inputType==="insertText"&&/^\d+$/.test(e.data??"")));format(editing);previouslyValid=digitsOf(input.value)!==null||input.value===""});
 input.addEventListener("blur",()=>{format();previouslyValid=digitsOf(input.value)!==null||input.value===""});
 input.addEventListener("paste",e=>{const text=e.clipboardData?.getData("text");if(text==null)return;const raw=digitsOf(text);if(raw===null){e.preventDefault();input.setCustomValidity(tr("Paste a whole number using digits or thousands separators."));input.reportValidity();return}e.preventDefault();const start=input.selectionStart??0,end=input.selectionEnd??start;input.setRangeText(raw,start,end,"end");format(true);input.dispatchEvent(new Event("input",{bubbles:true}))});
 input.addEventListener("keydown",e=>{const a=input.selectionStart,b=input.selectionEnd;if(a!==b||a==null)return;if(e.key==="Backspace"&&input.value[a-1]===","){e.preventDefault();input.setRangeText("",Math.max(0,a-2),a,"end");input.dispatchEvent(new Event("input",{bubbles:true}))}else if(e.key==="Delete"&&input.value[a]===","){e.preventDefault();input.setRangeText("",a,a+2,"end");input.dispatchEvent(new Event("input",{bubbles:true}))}});
 input.form?.addEventListener("reset",()=>queueMicrotask(()=>format()));
 validate();return input
}
