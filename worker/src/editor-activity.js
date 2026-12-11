export const activityMetrics=["sessions","created","imported","rbxmx","luau","rpui"];
const hour=3600000;
const limits=[1,8,8,12,12,12];

export function validActivity(input){
 return typeof input?.id==="string"&&/^[a-f0-9-]{36}$/.test(input.id)&&
  Array.isArray(input.counts)&&input.counts.length===limits.length&&
  input.counts.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=limits[i])&&input.counts.some(Boolean)&&
  Object.keys(input).length===2;
}

export function initActivity(sql,now=Date.now()){
 sql.exec("CREATE TABLE IF NOT EXISTS editor_activity(bucket INTEGER PRIMARY KEY, sessions INTEGER, created INTEGER, imported INTEGER, rbxmx INTEGER, luau INTEGER, rpui INTEGER)");
 sql.exec("CREATE TABLE IF NOT EXISTS editor_activity_meta(id INTEGER PRIMARY KEY, started INTEGER)");
 sql.exec("CREATE TABLE IF NOT EXISTS editor_activity_batch(id TEXT PRIMARY KEY, expires INTEGER)");
 sql.exec("INSERT OR IGNORE INTO editor_activity_meta VALUES(1,?)",now);
}

export function recordActivity(storage,input,now=Date.now()){
 const {sql}=storage;
 storage.transactionSync(()=>{
  const inserted=sql.exec("INSERT OR IGNORE INTO editor_activity_batch VALUES(?,?) RETURNING id",input.id,now+86400000).toArray();
  if(!inserted.length)return;
  for(const bucket of [-1,Math.floor(now/hour)]){
   sql.exec(`INSERT INTO editor_activity VALUES(?,?,?,?,?,?,?) ON CONFLICT(bucket) DO UPDATE SET ${activityMetrics.map(k=>k+"="+k+"+excluded."+k).join(",")}`,bucket,...input.counts);
  }
 });
}

export function activitySnapshot(sql,now=Date.now()){
 const current=Math.floor(now/hour);
 const since=sql.exec("SELECT started FROM editor_activity_meta WHERE id=1").toArray()[0].started;
 const rows=sql.exec("SELECT * FROM editor_activity WHERE bucket>=? ORDER BY bucket",current-719).toArray();
 const total=sql.exec("SELECT * FROM editor_activity WHERE bucket=-1").toArray()[0];
 return {since,updatedAt:now,total:activityMetrics.map(k=>total?.[k]??0),
  hourly:rows.map(row=>[row.bucket*hour,...activityMetrics.map(k=>row[k])])};
}

export function pruneActivity(sql,now=Date.now()){
 sql.exec("DELETE FROM editor_activity WHERE bucket>=0 AND bucket<?",Math.floor(now/hour)-719);
 sql.exec("DELETE FROM editor_activity_batch WHERE expires<=?",now);
}
