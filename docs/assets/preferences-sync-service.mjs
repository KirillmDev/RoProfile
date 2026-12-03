import {makePreferenceSnapshot,validatePreferenceSnapshot,reconcilePreferences,samePreferences,localOnlyFavorites} from "./preferences-sync-core.mjs?v=1";
const TABLE="account_preferences",FIELDS="snapshot,revision,updated_at";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const LOCAL_KEYS=Object.freeze({appearance:"roprofile.appearance.v1",currency:"roprofile.currency.v1",favorites:"roprofile.favorite-tools.v1"});
export function readDevice(storage){
 const parse=(key,fallback)=>{try{return JSON.parse(storage.getItem(key))??fallback}catch{return fallback}};
 return makePreferenceSnapshot(parse(LOCAL_KEYS.appearance,{}),storage.getItem(LOCAL_KEYS.currency),parse(LOCAL_KEYS.favorites,[]));
}
export function restoreDevice(storage,value){
 const snapshot=validatePreferenceSnapshot(value);if(!snapshot)throw Error("invalid-snapshot");
 let local=[];try{local=localOnlyFavorites(JSON.parse(storage.getItem(LOCAL_KEYS.favorites)||"[]"))}catch{}
 const entries=[[LOCAL_KEYS.appearance,JSON.stringify(snapshot.appearance)],[LOCAL_KEYS.currency,snapshot.currency],[LOCAL_KEYS.favorites,JSON.stringify([...snapshot.favorites,...local])]];
 const previous=entries.map(([key])=>[key,storage.getItem(key)]);
 try{for(const [k,v] of entries)storage.setItem(k,v)}catch{
  let rollbackFailed=false;for(const [k,v] of previous){try{v===null?storage.removeItem(k):storage.setItem(k,v)}catch{rollbackFailed=true}}
  throw Error(rollbackFailed?"storage-rollback-failed":"storage-unavailable");
 }
}
function row(value){
 if(!value||!uuid.test(value.revision)||typeof value.updated_at!=="string"||!Number.isFinite(Date.parse(value.updated_at)))throw Error("invalid-cloud");
 const snapshot=validatePreferenceSnapshot(value.snapshot);if(!snapshot)throw Error("invalid-cloud");
 return {snapshot,revision:value.revision,updatedAt:value.updated_at};
}
export function preferenceService(client,owner){
 if(!uuid.test(owner))throw Error("invalid-account");
 let disposed=false,epoch=0,pending=false;
 const active=()=>{if(disposed)throw Error("session-changed")};
 const subscription=client.auth.onAuthStateChange?.((event,session)=>{
  if(event==="SIGNED_OUT"||!session?.user||session.user.id!==owner){disposed=true;epoch++}
 });
 async function perform(operation){
  active();if(pending)throw Error("busy");pending=true;const start=epoch;
  try{
   const verified=await client.auth.getUser();active();if(verified.error||verified.data?.user?.id!==owner)throw Error("session-changed");
   const result=await operation();active();if(epoch!==start)throw Error("session-changed");return result;
  }finally{pending=false}
 }
 const resultOf=async q=>{const result=await q;if(result.error){if(result.error.code==="23505")throw Error("conflict");throw Error("cloud-unavailable")}return result.data};
 return {
  read:()=>perform(async()=>{const value=await resultOf(client.from(TABLE).select(FIELDS).eq("user_id",owner).maybeSingle());return value===null?null:row(value)}),
  save:(snapshot,revision)=>perform(async()=>{
   const clean=validatePreferenceSnapshot(snapshot);if(!clean)throw Error("invalid-snapshot");
   if(revision!==null&&!uuid.test(revision))throw Error("invalid-revision");
   const q=revision===null?client.from(TABLE).insert({user_id:owner,snapshot:clean}):client.from(TABLE).update({snapshot:clean}).eq("user_id",owner).eq("revision",revision);
   const value=await resultOf(q.select(FIELDS).maybeSingle());if(value===null)throw Error("conflict");return row(value)
  }),
  remove:revision=>perform(async()=>{if(!uuid.test(revision))throw Error("invalid-revision");const result=await resultOf(client.from(TABLE).delete().eq("user_id",owner).eq("revision",revision).select("revision").maybeSingle());if(!result)throw Error("conflict");return true}),
  dispose:()=>{disposed=true;epoch++;subscription?.data?.subscription?.unsubscribe()}
 }
}
export function preferenceController(service,storage){
 let observed=undefined,deviceAtRead=null,disposed=false,busy=false;
 const active=()=>{if(disposed)throw Error("session-changed")};
 async function perform(fn){active();if(busy)throw Error("busy");busy=true;try{return await fn()}finally{busy=false}}
 function state(){active();if(observed===undefined)return {state:"unchecked"};return {...reconcilePreferences(readDevice(storage),observed?.snapshot??null),updatedAt:observed?.updatedAt??null}}
 function reviewed(){active();if(observed===undefined)throw Error("check-first");const device=readDevice(storage);if(!samePreferences(device,deviceAtRead))throw Error("device-changed");return device}
 return {
  state,
  check:()=>perform(async()=>{observed=undefined;deviceAtRead=null;const current=await service.read();active();deviceAtRead=readDevice(storage);observed=current;return state()}),
  upload:()=>perform(async()=>{const local=reviewed();const revision=observed?.revision??null;observed=undefined;const saved=await service.save(local,revision);active();observed=saved;deviceAtRead=local;return state()}),
  download:()=>perform(async()=>{reviewed();if(!observed)throw Error("empty-cloud");const previous=observed;const fresh=await service.read();active();if(!fresh||fresh.revision!==previous.revision){observed=undefined;throw Error("conflict")}reviewed();restoreDevice(storage,fresh.snapshot);deviceAtRead=fresh.snapshot;observed=fresh;return state()}),
  remove:()=>perform(async()=>{reviewed();if(!observed)throw Error("empty-cloud");const revision=observed.revision;observed=undefined;await service.remove(revision);active();observed=null;deviceAtRead=readDevice(storage);return state()}),
  dispose:()=>{disposed=true;observed=undefined;deviceAtRead=null;service.dispose?.()}
 }
}
