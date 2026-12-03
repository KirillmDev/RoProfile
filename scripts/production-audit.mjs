// Bounded, read-only production diagnostics. No credentials, private data, retries or load test.
import {writeFileSync,appendFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {CURRENCIES,normalizeRates} from "../docs/assets/currency.mjs";
import {validateExperience} from "../docs/assets/experience-compare-core.mjs";
const origin="https://roprofile.fun",api="https://api.roprofile.fun",status="https://status.roprofile.fun";
const checks=[
 {name:"Website",url:origin+"/",type:"html",validate:v=>v.includes('rel="canonical"')&&v.includes("RoProfile")},
 {name:"Localized changelog",url:origin+"/changelog/",type:"html",validate:v=>["en","uk","ru"].every(l=>v.includes('data-release-lang="'+l+'"'))},
 {name:"API health",url:api+"/health",type:"json",validate:v=>v?.name==="RoProfile"&&v.status==="online"},
 {name:"Exchange rates",url:api+"/api/exchange-rates",type:"json",cors:true,validate:v=>{
  if(v?.base!=="USD"||v.source!=="Frankfurter"||!v.rates||typeof v.cache?.stale!=="boolean"||!Number.isFinite(Date.parse(v.cache.updatedAt)))return false;
  const rates=normalizeRates(Object.entries(v.rates).map(([quote,row])=>({...row,base:"USD",quote})));
  return {valid:true,detail:"Currencies "+Object.keys(rates).length+"/"+(CURRENCIES.length-1)+"; stale="+v.cache.stale+"; UAH="+(rates.UAH?"present":"missing"),degraded:!rates.UAH||Object.keys(rates).length!==CURRENCIES.length-1||v.cache.stale};
 }},
 {name:"Profile",url:api+"/api/profile?id=1",type:"json",cors:true,validate:v=>v?.user?.id===1&&typeof v.user.username==="string"},
 {name:"Experience",url:api+"/api/game?id=1818",type:"json",cors:true,validate:v=>!!validateExperience(v,{type:"place",id:"1818"})},
 {name:"Playground validation",url:api+"/api/playground?endpoint=user&id=invalid",type:"json",cors:true,expected:400,validate:v=>typeof v?.error==="string"},
 {name:"Public platform statistics",url:api+"/api/platform-stats",type:"json",cors:true,validate:v=>Array.isArray(v?.daily)},
 {name:"Status HTML",url:status+"/",type:"html",validate:v=>v.includes("RoProfile Status")&&v.includes('rel="canonical"')},
 {name:"Status summary",url:status+"/api/summary",type:"json",cors:true,validate:v=>({valid:["operational","degraded","outage","unknown"].includes(v?.state)&&Object.hasOwn(v,"checkedAt"),detail:"Reported state: "+(["operational","degraded","outage","unknown"].includes(v?.state)?v.state:"invalid"),degraded:v?.state!=="operational"})},
 {name:"Status snapshot",url:status+"/api/status",type:"json",validate:v=>({valid:!!v&&Object.hasOwn(v,"checkedAt")&&!!v.services&&typeof v.services==="object",detail:v?.checkedAt?"Snapshot available":"Snapshot missing",degraded:!v?.checkedAt})}
];
export function classifyHTTP(code,expected=200){if(code===429)return "rate-limited";if(code===401||code===403)return "access-blocked";if(code!==expected)return "unexpected-http";return "inspect"}
export async function probe(check,fetcher=fetch){
 const begin=performance.now();let code=null;
 try{
  const res=await fetcher(check.url,{redirect:"manual",signal:AbortSignal.timeout(15000),headers:{Accept:check.type==="json"?"application/json":"text/html",...(check.cors?{Origin:origin}:{})}});
  code=res.status;
  const state=classifyHTTP(code,check.expected??200);
  if(state!=="inspect"){await res.body?.cancel();return {name:check.name,state,http:code,ms:Math.round(performance.now()-begin),detail:code===429?"No retry; further requests to this host skipped.":"Expected HTTP "+(check.expected??200)}}
  if(check.cors&&![origin,"*"].includes(res.headers.get("access-control-allow-origin"))){await res.body?.cancel();return {name:check.name,state:"cors-mismatch",http:code,ms:Math.round(performance.now()-begin),detail:"Public website origin not allowed"}}
  const kind=res.headers.get("content-type")||"";
  if(!(check.type==="json"?kind.includes("application/json"):kind.includes("text/html"))){await res.body?.cancel();throw Error("Unexpected content type")}
  let size=0;const chunks=[];const reader=res.body.getReader();
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2_000_000){await reader.cancel();throw Error("Response exceeds audit size limit")}chunks.push(value)}}finally{reader.releaseLock()}
  const raw=Buffer.concat(chunks).toString("utf8"),value=check.type==="json"?JSON.parse(raw):raw;
  let result;try{result=check.validate(value)}catch{result=false}
  const valid=typeof result==="object"?result?.valid:result;
  return {name:check.name,state:!valid?"schema-mismatch":result?.degraded?"degraded":"pass",http:code,ms:Math.round(performance.now()-begin),detail:valid&&typeof result==="object"?result.detail||"Validated":"Public response checked"};
 }catch(error){return {name:check.name,state:code===null?"network-error":"invalid-response",http:code,ms:Math.round(performance.now()-begin),detail:error?.name==="TimeoutError"?"Request timed out":"Request or response could not be validated"}}
}
export async function run(list=checks,fetcher=fetch,pause=()=>new Promise(r=>setTimeout(r,1200))){
 const blocked=new Set(),results=[];
 for(const check of list){const host=new URL(check.url).host;if(blocked.has(host)){results.push({name:check.name,state:"skipped",http:null,ms:null,detail:"Host rate-limited; no further requests"});continue}
  const result=await probe(check,fetcher);results.push(result);if(result.state==="rate-limited")blocked.add(host);await pause()
 }
 return results
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const rows=await run(),report={observedAt:new Date().toISOString(),results:rows};
 const md=["# Production smoke audit",report.observedAt,"","| Check | Result | HTTP | ms | Detail |","|---|---|---:|---:|---|",...rows.map(r=>"| "+[r.name,r.state,r.http??"—",r.ms??"—",r.detail].join(" | ")+" |"),"","Single sequential observations, not uptime or load metrics. Access-blocked/network-error are inconclusive. Authenticated Workspace, OAuth sign-in, Discord interactions and quota usage are not tested."].join("\n")+"\n";
 writeFileSync("production-audit.json",JSON.stringify(report,null,2)+"\n");writeFileSync("production-audit.md",md);console.log(md);if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,md);
 // Diagnostic workflow deliberately reports actual failures separately from source validation.
}
