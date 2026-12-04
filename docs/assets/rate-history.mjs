import {CURRENCIES,currencyName,validCurrency} from "./currency.mjs?v=1";
import {definitions,MAX,RATES,rateLabels} from "./calculators.mjs?v=1.8.0";
import {calculatorIntent} from "./connected-tools.mjs?v=1";
import {tr as translate} from "./locales.mjs?v=2.4.24";

const form=document.querySelector("#history-form");
const lang=document.documentElement.lang;
const tr=label=>translate(lang,label);
const {mode,amount,rate,currency,days}=form.elements;
const status=document.querySelector("#history-status");
const output=document.querySelector("#history-output");
const chart=document.querySelector("#history-chart");
const body=document.querySelector("#history-observations");
const incoming=calculatorIntent(location.search,definitions.devex,CURRENCIES);
for(const code of CURRENCIES)currency.add(new Option(currencyName(code,lang),code));
for(const [key,label] of Object.entries(rateLabels))rate.add(new Option(tr(label),key));
currency.value=incoming.currency??"UAH";
amount.max=MAX;
amount.value=incoming.values.amount??100000;
rate.value=incoming.values.rate??"standard";

const usd=new Intl.NumberFormat(lang,{style:"currency",currency:"USD"});
const count=new Intl.NumberFormat(lang);
const calculateUSD=(robux,key)=>Number((BigInt(robux)*BigInt(RATES[key])+50n)/100n)/100;
const estimates=[...document.querySelectorAll("[data-rate-estimate]")];
function updateEstimates(){
 const robux=amount.valueAsNumber;
 for(const row of estimates){
  row.textContent=Number.isSafeInteger(robux)&&robux>=0&&robux<=MAX
   ?tr("Estimate for {amount} Earned Robux: {value}").replace("{amount}",count.format(robux)).replace("{value}",usd.format(calculateUSD(robux,row.dataset.rateEstimate)))
   :"";
 }
}
amount.addEventListener("input",updateEstimates);
updateEstimates();

let controller;
let selected=null;
const cached=new Map();
function draw(){
 if(!selected)return;
 const {points,format}=selected;
 const {width,height}=chart.getBoundingClientRect();
 if(!width||!height)return;
 const ratio=devicePixelRatio||1;
 chart.width=Math.round(width*ratio);
 chart.height=Math.round(height*ratio);
 const ctx=chart.getContext("2d");
 ctx.scale(ratio,ratio);
 const style=getComputedStyle(chart);
 const values=points.map(point=>point.value);
 const min=Math.min(...values),max=Math.max(...values);
 const times=points.map(point=>Date.parse(point.date));
 const axis=new Intl.NumberFormat(lang,{notation:"compact",maximumFractionDigits:2});
 const left=64,right=12,top=14,bottom=30;
 const x=index=>left+(width-left-right)*(times.at(-1)===times[0]?0.5:(times[index]-times[0])/(times.at(-1)-times[0]));
 const y=value=>top+(height-top-bottom)*(max===min?0.5:(max-value)/(max-min));
 ctx.font="12px system-ui";
 ctx.fillStyle=style.color;
 ctx.strokeStyle=style.getPropertyValue("--panel-border");
 ctx.textBaseline="middle";
 for(const value of max===min?[min]:[max,(max+min)/2,min]){
  ctx.fillText(axis.format(value),0,y(value),left-8);
  ctx.beginPath();ctx.moveTo(left,y(value));ctx.lineTo(width-right,y(value));ctx.stroke();
 }
 ctx.textBaseline="bottom";
 ctx.fillText(points[0].date,left,height);
 if(points.length>1){ctx.textAlign="right";ctx.fillText(points.at(-1).date,width-right,height);}
 ctx.strokeStyle=ctx.fillStyle=style.getPropertyValue("--accent").trim()||style.color;
 ctx.lineWidth=2;
 ctx.beginPath();
 points.forEach((point,index)=>index?ctx.lineTo(x(index),y(point.value)):ctx.moveTo(x(index),y(point.value)));
 ctx.stroke();
 ctx.beginPath();ctx.arc(x(points.length-1),y(values.at(-1)),3,0,Math.PI*2);ctx.fill();
 chart.setAttribute("aria-label",format(values.at(-1))+" · "+points.at(-1).date);
}
new ResizeObserver(draw).observe(chart);
function updateMode(){
 const useRobux=mode.value==="devex";
 for(const input of [amount,rate]){
  input.closest("label").hidden=!useRobux;
  input.disabled=!useRobux;
 }
}
mode.addEventListener("change",updateMode);
form.addEventListener("submit",async event=>{
 event.preventDefault();
 controller?.abort();
 const request=new AbortController();
 controller=request;
 const quote=currency.value,period=days.value,useRobux=mode.value==="devex";
 const dollars=useRobux?calculateUSD(amount.valueAsNumber,rate.value):1;
 if(!validCurrency(quote)||!Number.isFinite(dollars))return;
 const key=quote+":"+period;
 output.hidden=true;
 selected=null;
 status.textContent=tr("Loading rate history…");
 try{
  let data=cached.get(key);
  if(!data){
   const url=new URL("https://api.roprofile.fun/api/exchange-history");
   url.search=new URLSearchParams({currency:quote,days:period});
   const response=await fetch(url,{signal:AbortSignal.any([request.signal,AbortSignal.timeout(15000)])});
   if(!response.ok)throw Error();
   data=await response.json();
   if(data.quote!==quote||!Array.isArray(data.points))throw Error();
   if(data.points.length&&!data.stale)cached.set(key,data);
  }
  if(request.signal.aborted)return;
  const points=data.points.map(({date,rate:fx})=>({date,fx,value:dollars*fx}));
  if(!points.length){status.textContent=tr("No observations for this period.");return;}
  const format=value=>new Intl.NumberFormat(lang,{style:"currency",currency:quote,...(!useRobux?{maximumFractionDigits:6}:{})}).format(value);
  const rateFormat=new Intl.NumberFormat(lang,{maximumFractionDigits:6});
  body.replaceChildren(...points.toReversed().map(point=>{
   const row=document.createElement("tr");
   for(const value of [point.date,rateFormat.format(point.fx),format(point.value)])row.insertCell().textContent=value;
   return row;
  }));
  document.querySelector("#history-latest").textContent=format(points.at(-1).value)+" · "+points.at(-1).date;
  document.querySelector("#history-usd").textContent=useRobux?usd.format(dollars):"";
  selected={points,format};
  status.textContent=data.stale?tr("Showing cached observations."): "";
  output.hidden=false;
  draw();
 }catch{
  if(!request.signal.aborted)status.textContent=tr("Rate history is unavailable. Try again.");
 }
});
updateMode();
form.requestSubmit();
