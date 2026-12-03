import test from "node:test";
import assert from "node:assert/strict";
import {makePreferenceSnapshot} from "../docs/assets/preferences-sync-core.mjs";
import {LOCAL_KEYS,readDevice,restoreDevice,preferenceController,preferenceService} from "../docs/assets/preferences-sync-service.mjs";
const id="00000000-0000-4000-8000-000000000001",other="00000000-0000-4000-8000-000000000002";
const a=makePreferenceSnapshot({theme:"dark",language:"en"},"USD",["/tools/devex/"]),b=makePreferenceSnapshot({theme:"light",language:"uk"},"UAH",["/studio/#json"]);
const revision=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
function memory(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}
function service(remote=null){let n=1;const calls=[];return {calls,get remote(){return remote},set remote(v){remote=v},read:async()=>{calls.push("read");return remote},save:async(snapshot,rev)=>{calls.push("save");if((remote?.revision??null)!==rev)throw Error("conflict");return remote={snapshot,revision:revision(++n),updatedAt:"2026-12-03T00:00:00Z"}},remove:async rev=>{calls.push("remove");if(remote?.revision!==rev)throw Error("conflict");remote=null;return true},dispose:()=>calls.push("dispose")}}
test("device snapshot accesses only three allowlisted local keys",()=>{
 const s=memory();s.setItem("roprofile.auth.v1","private-token");s.setItem("roprofile.explorer-history.v1","private-history");s.setItem("analytics","deny");
 restoreDevice(s,b);assert.deepEqual(readDevice(s),b);assert.equal(s.getItem("roprofile.auth.v1"),"private-token");assert.equal(s.getItem("roprofile.explorer-history.v1"),"private-history");assert.equal(s.getItem("analytics"),"deny");
 assert.throws(()=>restoreDevice(s,{...b,token:"bad"}),/invalid-snapshot/);
});
test("failed device restoration rolls back already written preferences",()=>{
 const s=memory();restoreDevice(s,a);let failed=false;const set=s.setItem;s.setItem=(k,v)=>{if(k===LOCAL_KEYS.currency&&!failed){failed=true;throw Error("quota")}set(k,v)};
 assert.throws(()=>restoreDevice(s,b),/storage-unavailable/);assert.deepEqual(readDevice(s),a);
});
test("no automatic reads or writes, save and delete require reviewed state",async()=>{
 const s=memory();restoreDevice(s,a);const remote=service(),ctl=preferenceController(remote,s);assert.deepEqual(ctl.state(),{state:"unchecked"});assert.deepEqual(remote.calls,[]);
 await assert.rejects(ctl.upload(),/check-first/);assert.equal((await ctl.check()).state,"empty-cloud");assert.equal((await ctl.upload()).state,"identical");
 assert.equal((await ctl.remove()).state,"empty-cloud");assert.deepEqual(readDevice(s),a);assert.deepEqual(remote.calls,["read","save","remove"]);
 ctl.dispose();await assert.rejects(ctl.check(),/session-changed/);
});
test("conflicts never overwrite device or cloud without a fresh explicit choice",async()=>{
 const s=memory();restoreDevice(s,a);const remote=service({snapshot:b,revision:revision(1),updatedAt:"2026-12-03T00:00:00Z"}),ctl=preferenceController(remote,s);
 assert.equal((await ctl.check()).state,"conflict");assert.deepEqual(readDevice(s),a);
 remote.remote={...remote.remote,revision:revision(2)};
 await assert.rejects(ctl.download(),/conflict/);assert.deepEqual(readDevice(s),a);
 await ctl.check();restoreDevice(s,makePreferenceSnapshot({theme:"system"},"EUR",[]));await assert.rejects(ctl.upload(),/device-changed/);
 restoreDevice(s,a);await ctl.check();assert.equal((await ctl.download()).state,"identical");assert.deepEqual(readDevice(s),b);
});
test("late response after disposal never restores local preferences",async()=>{
 const s=memory();restoreDevice(s,a);let release;const remote=service({snapshot:b,revision:revision(1),updatedAt:"2026-12-03T00:00:00Z"});const ctl=preferenceController(remote,s);
 await ctl.check();remote.read=()=>new Promise(r=>release=r);const op=ctl.download();ctl.dispose();release(remote.remote);await assert.rejects(op,/session-changed/);assert.deepEqual(readDevice(s),a);
});
function fakeClient(){let session=id,callback,reply={data:null,error:null};const calls=[];const q={select(v){calls.push(["select",v]);return q},eq(k,v){calls.push(["eq",k,v]);return q},insert(v){calls.push(["insert",v]);return q},update(v){calls.push(["update",v]);return q},delete(){calls.push(["delete"]);return q},maybeSingle:async()=>reply};return {calls,set reply(v){reply=v},switchTo(v){session=v;callback?.("SIGNED_IN",{user:{id:v}})},auth:{getUser:async()=>({data:{user:{id:session}}}),onAuthStateChange(fn){callback=fn;return {data:{subscription:{unsubscribe(){}}}}}},from(t){calls.push(["from",t]);return q}}}
test("cloud service binds all reads and conditional writes to verified account",async()=>{
 const c=fakeClient(),svc=preferenceService(c,id);
 assert.equal(await svc.read(),null);assert.deepEqual(c.calls,[["from","account_preferences"],["select","snapshot,revision,updated_at"],["eq","user_id",id]]);
 c.reply={data:{snapshot:a,revision:revision(2),updated_at:"2026-12-03T00:00:00Z"},error:null};c.calls.length=0;
 await svc.save(a,revision(1));assert.deepEqual(c.calls,[["from","account_preferences"],["update",{snapshot:a}],["eq","user_id",id],["eq","revision",revision(1)],["select","snapshot,revision,updated_at"]]);
 c.reply={data:null,error:null};await assert.rejects(svc.remove(revision(2)),/conflict/);
 c.switchTo(other);const n=c.calls.length;await assert.rejects(svc.read(),/session-changed/);assert.equal(c.calls.length,n);
});
test("malformed cloud response and duplicate insert do not become successful writes",async()=>{
 const c=fakeClient(),svc=preferenceService(c,id);
 c.reply={data:{snapshot:{...a,token:"bad"},revision:revision(1),updated_at:"2026-12-03T00:00:00Z"},error:null};await assert.rejects(svc.read(),/invalid-cloud/);
 c.reply={data:null,error:{code:"23505"}};await assert.rejects(svc.save(a,null),/conflict/);
});

test("first insert explicitly binds account even during token transitions",async()=>{const c=fakeClient(),svc=preferenceService(c,id);c.reply={data:{snapshot:a,revision:revision(1),updated_at:"2026-12-03T00:00:00Z"},error:null};await svc.save(a,null);assert.deepEqual(c.calls,[["from","account_preferences"],["insert",{user_id:id,snapshot:a}],["select","snapshot,revision,updated_at"]])});
