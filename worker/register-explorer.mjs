import {localizeCommand} from "./src/command-localization.js";
import {explorerCommands} from "./src/explorer.js";
const token=process.env.DISCORD_BOT_TOKEN;
if(!token)throw Error("Set DISCORD_BOT_TOKEN in your local environment.");
const names=process.argv.slice(2);
if(names.some(n=>!explorerCommands.some(c=>c.name===n)))throw Error("Unknown command name.");
const selected=explorerCommands.filter(c=>!names.length||names.includes(c.name));
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
for(const command of selected){
 for(let attempt=0;;attempt++){
  const r=await fetch("https://discord.com/api/v10/applications/1576901721110609971/commands",{method:"POST",headers:{Authorization:"Bot "+token,"Content-Type":"application/json"},body:JSON.stringify(localizeCommand(command)),redirect:"manual",signal:AbortSignal.timeout(20000)});
  if(r.ok){console.log("Registered /"+command.name);break;}
  if(r.status!==429)throw Error(command.name+": HTTP "+r.status);
  const body=await r.json().catch(()=>({}));
  const delays=[body.retry_after,r.headers.get("Retry-After")].filter(v=>v!==null&&v!==undefined&&v!=="").map(Number).filter(v=>Number.isFinite(v)&&v>=0);
  const seconds=Math.max(1,...delays, ...(delays.length?[]:[60]));
  if(attempt>=3||seconds>120)throw Error(command.name+": rate limited. Retry after "+Math.ceil(seconds)+" seconds.");
  console.log("Discord rate limit: waiting "+Math.ceil(seconds+1)+" seconds before /"+command.name);
  await sleep(Math.ceil((seconds+1)*1000));
 }
}
