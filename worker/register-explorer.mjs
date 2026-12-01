import {explorerCommands} from "./src/explorer.js";
const token=process.env.DISCORD_BOT_TOKEN;if(!token)throw Error("Set DISCORD_BOT_TOKEN in your local environment.");
for(const command of explorerCommands){
 const r=await fetch("https://discord.com/api/v10/applications/1576901721110609971/commands",{method:"POST",headers:{Authorization:"Bot "+token,"Content-Type":"application/json"},body:JSON.stringify(command),redirect:"manual"});if(!r.ok)throw Error(command.name+": HTTP "+r.status);console.log("Registered /"+command.name);
}
