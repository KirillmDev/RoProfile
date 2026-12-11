// A session is one consented workspace launch per tab, including reloads.
const url="https://api.roprofile.fun/api/editor-activity";
const metrics=["sessions","created","imported","rbxmx","luau","rpui"];
const limits=[1,8,8,12,12,12];
const empty=()=>metrics.map(()=>0);
const allowed=()=>window.rpAnalytics?.getState().choice==="allow";
let counts=empty(),timer,batch,batchTime,request,visited=false,workspace=false;
const sessionKey="roprofile.editor.activity-session";

function schedule(delay=60000){
 if(!timer)timer=setTimeout(flush,delay);
}
export function recordEditorActivity(metric){
 if(!allowed())return;
 const index=metrics.indexOf(metric);
 if(index<0)return;
 counts[index]=Math.min(counts[index]+1,limits[index]);
 schedule();
}
export function editorWorkspaceActivity(open){
 workspace=open;
 if(!open||visited||!allowed())return;
 visited=true;
 try{
  if(sessionStorage.getItem(sessionKey))return;
  sessionStorage.setItem(sessionKey,"1");
 }catch{}
 recordEditorActivity("sessions");
}
function flush(){
 clearTimeout(timer);timer=null;
 if(!allowed()||!navigator.onLine||request)return;
 if(batch&&Date.now()-batchTime>43200000)batch=null;
 if(!batch&&counts.some(Boolean)){
  batch={id:crypto.randomUUID(),counts};
  batchTime=Date.now();
  counts=empty();
 }
 if(!batch)return;
 const controller=new AbortController();
 request=controller;
 fetch(url,{method:"POST",body:JSON.stringify(batch),credentials:"omit",referrerPolicy:"no-referrer",keepalive:true,signal:controller.signal})
  .then(response=>{
   if(!allowed())return;
   if(response.ok||response.status<429)batch=null;
  }).catch(()=>{}).finally(()=>{
   request=null;
   if(allowed()&&(batch||counts.some(Boolean)))schedule();
  });
}
document.addEventListener("rp-analytics-change",()=>{
 if(allowed())editorWorkspaceActivity(workspace);
 else{
  clearTimeout(timer);timer=null;
  counts=empty();batch=null;request?.abort();
 }
});
window.addEventListener("online",()=>{if(batch||counts.some(Boolean))schedule();});
document.addEventListener("visibilitychange",()=>{if(document.hidden)flush();});
