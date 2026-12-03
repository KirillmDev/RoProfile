// Workspace-only data quality helpers. No network or storage access.
export const SLOT=1800000,DAY=86400000;
export function observation(v){if(typeof v==="string"&&/^\d+(?:\.\d+)?$/.test(v.trim()))v=Number(v);return typeof v==="number"&&Number.isFinite(v)&&v>=0?v:null}
export function normalizeObservations(rows,daily=false){
 const key=daily?"day":"bucket",step=daily?DAY:SLOT,fields=daily?["sample_count","peak","average_ccu","low","last_playing","first_visits","last_visits","last_favorites"]:["playing","visits","favorites"],map=new Map();
 for(const row of Array.isArray(rows)?rows:[]){
  const t=typeof row?.[key]==="string"?Date.parse(row[key]):NaN;if(!Number.isFinite(t)||t%step!==0)continue;
  const clean={[key]:daily?new Date(t).toISOString().slice(0,10):new Date(t).toISOString()};
  for(const field of fields)clean[field]=observation(row[field]);
  if(daily&&(!Number.isInteger(clean.sample_count)||clean.sample_count<1||clean.sample_count>48))clean.sample_count=null;
  if(map.has(t)){const previous=map.get(t);for(const field of fields)if(previous[field]!==clean[field])previous[field]=null}else map.set(t,clean)
 }return [...map.entries()].sort((a,b)=>a[0]-b[0]).map(([,v])=>v)
}
export function analyticsWindow(period,now=Date.now()){
 const daily=period==="720",step=daily?DAY:SLOT;
 const end=Math.floor(now/step)*step;
 const count=daily?30:period==="24"?48:336,start=end-(count-1)*step;
 return {start,end,step,count,daily,queryStart:period==="24"?start-48*SLOT:start}
}
export function withinWindow(rows,window,previous=false){
 const start=previous?window.start-window.count*window.step:window.start,end=previous?window.start-window.step:window.end,key=window.daily?"day":"bucket";
 return normalizeObservations(rows,window.daily).filter(r=>{const t=Date.parse(r[key]);return t>=start&&t<=end})
}
export function coverage(rows,window){
 const observed=withinWindow(rows,window).filter(r=>observation(window.daily?r.average_ccu:r.playing)!==null).length;
 return {observed,expected:window.count,missing:window.count-observed,percent:Math.round(100*observed/window.count)}
}
export function workspaceStats(rows,daily=false){
 const r=normalizeObservations(rows,daily),key=daily?"day":"bucket",playing=daily?"average_ccu":"playing";
 const valid=r.filter(x=>x[playing]!==null);if(!valid.length)return null;
 const first=valid[0],last=valid.at(-1),step=daily?DAY:SLOT;
 const values=k=>valid.map(x=>x[k]).filter(x=>x!==null);
 const peaks=values(daily?"peak":"playing"),lows=values(daily?"low":"playing");
 const weighted=valid.filter(x=>!daily||x.sample_count!==null),count=weighted.reduce((n,x)=>n+(daily?x.sample_count:1),0);
 const diff=(a,b)=>a===null||b===null?null:b-a;
 const later=valid.length>1,firstVisits=daily?first.first_visits:first.visits,lastVisits=daily?last.last_visits:last.visits;
 return {count,peak:peaks.length?Math.max(...peaks):null,low:lows.length?Math.min(...lows):null,avg:count?weighted.reduce((n,x)=>n+x[playing]*(daily?x.sample_count:1),0)/count:null,latest:daily?last.last_playing:last.playing,visits:lastVisits,favorites:daily?last.last_favorites:last.favorites,ccuChange:later?diff(daily?first.last_playing:first.playing,daily?last.last_playing:last.playing):null,visitsChange:later||daily&&first.sample_count>1?diff(firstVisits,lastVisits):null,favoritesChange:later?diff(daily?first.last_favorites:first.favorites,daily?last.last_favorites:last.favorites):null,lastAt:Date.parse(last[key]),firstAt:Date.parse(first[key]),missing:valid.slice(1).reduce((n,x,i)=>n+Math.max(0,Math.round((Date.parse(x[key])-Date.parse(valid[i][key]))/step)-1),0),points:valid.length}
}
export function portfolioSummary(items,now=Date.now()){
 const games=items.filter(x=>x.kind==="game"),known=new Map();let unresolved=0;
 for(const game of games){
  const id=observation(game.fields?.["Universe ID"]);if(!Number.isSafeInteger(id)||id<=0){unresolved++;continue}
  const raw=Date.parse(game.updated),time=Number.isFinite(raw)&&raw<=now?raw:-Infinity,old=known.get(id);
  if(!old||time>old.time||time===old.time&&old.game.stale&&!game.stale)known.set(id,{game,time})
 }
 const sum=key=>{let value=0,loaded=0,cached=0;for(const {game,time} of known.values()){const n=observation(game.fields?.[key]);if(n===null)continue;value+=n;loaded++;if(game.stale||now-time>86400000)cached++}return {value:loaded?value:null,loaded,cached,total:known.size,unresolved}};
 return {games:games.length,unique:known.size,unresolved,playing:sum("Playing"),visits:sum("Visits")}
}
export function collectionName(value){const name=typeof value==="string"?value.trim():"";return name.length>0&&name.length<=80?name:null}
export function moveCandidates(items,target){return [...new Set(items.filter(x=>typeof x.rowId==="string"&&x.rowId&& (x.collectionId??null)!==target).map(x=>x.rowId))]}
