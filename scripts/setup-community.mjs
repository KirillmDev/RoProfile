import {createInterface} from "node:readline/promises";
import {setTimeout as sleep} from "node:timers/promises";
const guild=process.argv[2], apply=process.argv.includes("--apply"), token=process.env.DISCORD_BOT_TOKEN?.trim();
if(!/^\d{17,20}$/.test(guild||"")||!token||!/^\S+$/.test(token)){console.error("Usage: set DISCORD_BOT_TOKEN securely, then node scripts/setup-community.mjs GUILD_ID [--apply]");process.exit(1);}
const base="https://discord.com/api/v10", root="/guilds/"+guild;
async function api(path,method="GET",body){for(let n=0;n<5;n++){const r=await fetch(base+path,{method,headers:{Authorization:"Bot "+token,"Content-Type":"application/json","X-Audit-Log-Reason":"RoProfile community setup"},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(20000)});if(r.status===429){const j=await r.json();await sleep(Math.ceil(Number(j.retry_after||1)*1000)+200);continue;}if(!r.ok)throw Error(method+" "+path+": HTTP "+r.status);return r.status===204?null:r.json();}throw Error("Rate limit; rerun later.");}
const rolesSpec=[["Founder",0x7299ff],["Developer",0xa78bfa],["Administrator",0xef6464],["Moderator",0xf0b65b],["Support Team",0x45c9c0],["Contributor",0xe7a9ff],["Beta Tester",0x68c98c],["Member",0xb5bac1]];
const spec=[["INFORMATION",["welcome","rules","announcements","changelog","official-links"]],["COMMUNITY",["general","roblox","media","bot-commands"]],["SUPPORT & FEEDBACK",["support","bug-reports","suggestions","known-issues"]],["DEVELOPMENT",["development-updates","roadmap","sneak-peeks"]],["STAFF",["staff-chat","moderation-logs","bot-logs"]]];
const view=1024n, send=2048n, history=65536n, threads=34359738368n, createThreads=68719476736n, publicThreads=34359738368n; 
const readonly=(send|2048n| (1n<<35n)|(1n<<36n)|(1n<<38n)).toString();
const ow=(id,type,allow,deny)=>({id,type,allow:String(allow),deny:String(deny)});
async function main(){
const [me,g,roles,channels]=await Promise.all([api("/users/@me"),api(root),api(root+"/roles"),api(root+"/channels")]);
if(me.id!=="1576901721110609971")throw Error("Wrong bot token: expected RoProfile.");
const member=await api(root+"/members/"+me.id);
const perms=roles.filter(r=>r.id===guild||member.roles.includes(r.id)).reduce((a,r)=>a|BigInt(r.permissions),0n);
if(!(perms&8n)&&((perms&16n)===0n||(perms&(1n<<28n))===0n))throw Error("Bot needs Manage Channels and Manage Roles in this server.");
const community=g.features.includes("COMMUNITY");
console.log("Target: "+g.name+" ("+g.id+")\nCommunity: "+community+"\nMode: "+(apply?"APPLY":"PREVIEW"));
console.log("Roles (no elevated permissions assigned): "+rolesSpec.map(x=>x[0]).join(", "));
for(const [category,names] of spec)console.log(category+": "+names.join(", "));
console.log("Existing roles/channels are left unchanged. Staff category must be new or already private; existing categories are skipped if unsafe.");
if(!apply)return;
const rl=createInterface({input:process.stdin,output:process.stdout});const answer=await rl.question("Type server ID to confirm: ");rl.close();if(answer!==guild)throw Error("Confirmation mismatch.");
const staff=[];for(const [name,color] of rolesSpec){const matches=roles.filter(x=>x.name===name&&!x.managed);if(matches.length>1)throw Error("Duplicate role: "+name);let role=matches[0];if(!role){role=await api(root+"/roles","POST",{name,color,permissions:"0",mentionable:false,hoist:name!=="Member"});roles.push(role);console.log("Created role "+name);}if(["Founder","Developer","Administrator","Moderator","Support Team"].includes(name))staff.push(role.id);}
const privateOW=[ow(guild,0,0,view),ow(me.id,1,view|send|history,0),...staff.map(id=>ow(id,0,view|send|history,0))];
const readOW=[ow(guild,0,0,readonly),ow(me.id,1,view|send|history,0),...staff.map(id=>ow(id,0,view|send|history,0))];
const messages={welcome:"Welcome to RoProfile Community! Explore our Roblox tools at https://roprofile.fun/ and use #bot-commands to try RoProfile.",rules:"1. Be respectful. No harassment or discrimination.\n2. No spam, scams, or misleading links.\n3. Never share passwords, tokens, private information or personal contact details.\n4. Keep content appropriate for all members and follow Discord rules.\n5. Use the support channels for help; report concerns to moderators.", "official-links":"Website: https://roprofile.fun/\nCalculators: https://roprofile.fun/tools/\nCommands: https://roprofile.fun/commands/\nGitHub: https://github.com/KirillmDev/RoProfile"};
for(const [category,names] of spec){
const isPrivate=category==="STAFF", readOnly=["INFORMATION","DEVELOPMENT"].includes(category);
const found=channels.filter(c=>c.type===4&&c.name===category);if(found.length>1)throw Error("Duplicate category: "+category);
let cat=found[0];if(cat&&isPrivate){console.log("Skipping existing STAFF category; verify permissions manually.");continue;}
if(!cat){cat=await api(root+"/channels","POST",{name:category,type:4,...(isPrivate?{permission_overwrites:privateOW}:readOnly?{permission_overwrites:readOW}:{})});channels.push(cat);}
for(const name of names){if(channels.some(c=>c.parent_id===cat.id&&c.name===name)){console.log("Skip existing "+name);continue;}
const forum=community&&["support","bug-reports","suggestions"].includes(name);
const payload={name,type:forum?15:0,parent_id:cat.id,...(isPrivate?{permission_overwrites:privateOW}:readOnly||name==="known-issues"?{permission_overwrites:readOW}:{}),...(forum?{topic:"Keep posts relevant. Never share private data or credentials.",available_tags:["Question","Bug","Suggestion","Resolved"].map(name=>({name,moderated:false}))}:{})};
const ch=await api(root+"/channels","POST",payload);channels.push(ch);console.log("Created #"+name);
if(messages[name])await api("/channels/"+ch.id+"/messages","POST",{content:messages[name],allowed_mentions:{parse:[]}});
}}
console.log("Finished. Review roles, private channels and Community settings. Remove temporary bot permissions.");
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
