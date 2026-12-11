import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {activitySnapshot,initActivity,pruneActivity,recordActivity,validActivity} from "../src/editor-activity.js";

test("editor activity validates bounded anonymous batches and retains lifetime totals after pruning",()=>{
 const db=new DatabaseSync(":memory:");
 const storage={
  sql:{exec(query,...args){
   const statement=db.prepare(query);
   if(/^SELECT|RETURNING/.test(query)||query.includes("RETURNING"))return {toArray:()=>statement.all(...args)};
   statement.run(...args);
  }},
  transactionSync(run){
   db.exec("BEGIN");
   try{run();db.exec("COMMIT");}catch(error){db.exec("ROLLBACK");throw error;}
  }
 };
 const now=Date.UTC(2026,11,11,12);
 const batch={id:"e301cae4-272d-4c7d-8a43-f557b52b3a43",counts:[1,1,2,1,0,1]};
 assert.ok(validActivity(batch));
 assert.ok(!validActivity({...batch,project:"private"}));
 assert.ok(!validActivity({...batch,counts:[9,0,0,0,0,0]}));
 initActivity(storage.sql,now);
 assert.deepEqual(activitySnapshot(storage.sql,now).hourly,[]);
 recordActivity(storage,batch,now);
 recordActivity(storage,batch,now);
 assert.deepEqual(activitySnapshot(storage.sql,now).hourly,[[now,...batch.counts]]);
 const later=now+31*86400000;
 pruneActivity(storage.sql,later);
 const snapshot=activitySnapshot(storage.sql,later);
 assert.deepEqual(snapshot.total,batch.counts);
 assert.deepEqual(snapshot.hourly,[]);
 assert.equal(snapshot.since,now);
 db.close();
});
