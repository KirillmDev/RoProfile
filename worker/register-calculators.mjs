// Run locally using a bot token in the environment; never commit the token.
import {calculatorCommands} from "./src/calculator-commands.js";
const token=process.env.DISCORD_BOT_TOKEN;
if(!token)throw Error("Set DISCORD_BOT_TOKEN in your local environment.");
const endpoint="https://discord.com/api/v10/applications/1576901721110609971/commands";
for(const command of calculatorCommands){
 const r=await fetch(endpoint,{method:"POST",headers:{Authorization:"Bot "+token,"Content-Type":"application/json"},body:JSON.stringify(command)});
 if(!r.ok)throw Error(command.name+": HTTP "+r.status+" "+(await r.text()).slice(0,500));
 console.log("Registered /"+command.name);
}
