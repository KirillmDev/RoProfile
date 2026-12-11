import {interactiveChart} from "./workspace-charts.mjs?v=1";
const hour=3600000,day=24*hour;

export function mountEditorStats(root,tr,locale){
 const note=root.querySelector("[data-editor-stat-note]");
 const cards=[...root.querySelectorAll("[data-editor-stat-value]")];
 const period=root.querySelector("[data-editor-stat-period]");
 const metric=root.querySelector("[data-editor-stat-metric]");
 const chart=root.querySelector("[data-editor-stat-chart]");
 const refresh=root.querySelector("[data-editor-stat-refresh]");
 let data,loading=false;
 function render(){
  if(!data)return;
  const hours=Number(period.value),current=Math.floor(data.updatedAt/hour)*hour;
  const start=Math.max(Math.floor(data.since/hour)*hour,current-((hours||720)-1)*hour);
  const rows=data.hourly.filter(([time])=>time>=start);
  const totals=hours?cards.map((_,i)=>rows.reduce((sum,row)=>sum+row[i+1],0)):data.total;
  for(const [i,card] of cards.entries())card.textContent=totals[i].toLocaleString(locale());
  const step=hours===24?hour:day;
  const points=new Map();
  for(let time=Math.floor(start/step)*step;time<=current;time+=step)points.set(time,0);
  for(const row of rows){
   const time=Math.floor(row[0]/step)*step;
   points.set(time,points.get(time)+row[Number(metric.value)+1]);
  }
  chart.replaceChildren(interactiveChart([...points].map(([t,v])=>({t,v})),{
   label:metric.selectedOptions[0].textContent,step,daily:step===day,style:"bars",translate:tr
  }));
 }
 async function load(){
  if(loading)return;
  loading=true;refresh.disabled=true;
  try{
   const response=await fetch("https://api.roprofile.fun/api/editor-activity",{
    credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(8000)
   });
   if(!response.ok)throw Error("Statistics unavailable");
   data=await response.json();
   render();
   note.textContent=tr("Recorded since")+" "+new Date(data.since).toLocaleString(locale())+" · "+
    tr("Editor activity counts consented operations. Sessions are workspace launches, not unique people. Periods are rounded to UTC hours and the chart shows up to 30 days.");
  }catch{
   note.textContent=tr(data?"Editor activity could not refresh. Showing the last response.":"Editor activity is temporarily unavailable.");
  }finally{loading=false;refresh.disabled=false;}
 }
 period.onchange=metric.onchange=render;
 refresh.onclick=load;
 void load();
}
