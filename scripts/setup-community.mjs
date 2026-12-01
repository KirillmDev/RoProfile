import {createInterface} from "node:readline/promises";
import {setTimeout as sleep} from "node:timers/promises";
const guild=process.argv[2],apply=process.argv.includes("--apply"),token=process.env.DISCORD_BOT_TOKEN?.trim();
if(!/^\d{17,20}$/.test(guild||"")||!token||!/^\S+$/.test(token)){console.error("Usage: node scripts/setup-community.mjs GUILD_ID [--apply] (securely set DISCORD_BOT_TOKEN first)");process.exit(1);}
const root="/guilds/"+guild;
async function api(path,method="GET",body){for(let n=0;n<5;n++){const r=await fetch("https://discord.com/api/v10"+path,{method,headers:{Authorization:"Bot "+token,"Content-Type":"application/json","X-Audit-Log-Reason":"RoProfile Community 2.0 setup"},body:body===undefined?undefined:JSON.stringify(body),redirect:"manual",signal:AbortSignal.timeout(20000)});if(r.status===429){const j=await r.json().catch(()=>({}));const delay=Math.max(1,Number(j.retry_after)||Number(r.headers.get("Retry-After"))||60);if(delay>120)throw Error("Rate limited; retry after "+Math.ceil(delay)+" seconds.");await sleep(Math.ceil(delay*1000)+1000);continue;}if(!r.ok)throw Error(method+" "+path+": HTTP "+r.status);return r.status===204?null:r.json();}throw Error("Rate limited; rerun later.");}
const roleSpecs=[["Founder",0xf5c542],["Developer",0x5865f2],["Administrator",0xed4245],["Moderator",0x57f287],["Support Team",0x3498db],["Beta Tester",0x9b59b6],["Supporter",0xeb459e],["Member",0x95a5a6],["Announcements",0x95a5a6],["Development Updates",0x95a5a6],["Beta Releases",0x95a5a6]];
const staffNames=new Set(["Founder","Developer","Administrator","Moderator","Support Team"]);
const spec=[
["01 — INFORMATION","INFORMATION","read",[["welcome","👋・welcome"],["rules","📜・rules"],["announcements","📢・announcements"],["changelog","✨・changelog"],["official-links","🔗・official-links"],["getting-started","🚀・getting-started"]]],
["02 — COMMUNITY","COMMUNITY","public",[["general","💬・general"],["roblox","🎮・roblox"],["media","📸・media"],["bot-commands","🤖・bot-commands"]]],
["03 — SUPPORT & FEEDBACK","SUPPORT & FEEDBACK","public",[["support","🛟・support",15],["bug-reports","🐛・bug-reports",15],["suggestions","💡・suggestions",15],["known-issues","⚠️・known-issues",0,"read"]]],
["04 — DEVELOPMENT","DEVELOPMENT","read",[["development-updates","🛠️・development"],["roadmap","🗺️・roadmap"],["sneak-peeks","👀・sneak-peeks"]]],
["05 — VOICE","Voice Channels","public",[["Lobby","☕・lounge",2],["Gaming","🎮・gaming",2]]],
["06 — STAFF","STAFF","private",[["staff-chat","💬・staff-chat"],["moderation-logs","📋・moderation-logs"],["bot-logs","🔧・bot-logs"]]]
];
const forumSpecs={
 support:{topic:"Ask one question per post. Describe your issue and include non-sensitive screenshots if useful. Never share tokens, passwords or personal details.",tags:[["Discord Bot","🤖"],["Website","🌐"],["API","🔌"],["Calculators","🧮"],["Localization","🌍"],["Resolved","✅",true]]},
 "bug-reports":{topic:"Include the affected tool, steps to reproduce, expected result and actual result. Remove private information from screenshots.",tags:[["Reported","🆕"],["Investigating","🔍",true],["In progress","🛠️",true],["Fixed","✅",true],["Duplicate","♻️",true],["Mobile","📱"],["Discord","🤖"],["Website","🌐"]]},
 suggestions:{topic:"Describe one feature or improvement per post, why it would help, and how it could work. Keep feedback constructive.",tags:[["Bot","🤖"],["Website","🌐"],["Design","🎨"],["New tool","🆕"],["Planned","📋",true],["Implemented","✅",true],["Declined","❌",true]]}
};
const messages={welcome:"## Welcome to RoProfile Community!\nYour home for Roblox tools, updates and support. Start with the rules and getting-started channels.",rules:"## Community rules\n1. Be respectful. No harassment, discrimination or threats.\n2. No spam, scams or misleading links.\n3. Never share passwords, tokens, private information or personal contact details.\n4. Keep content appropriate for all members and follow Discord rules.\n5. Use the support forums for help; report concerns to moderators.", "official-links":"## Official links\n• [Website](https://roprofile.fun/)\n• [Explorer](https://roprofile.fun/explorer/)\n• [Calculators](https://roprofile.fun/tools/)\n• [Commands](https://roprofile.fun/commands/)\n• [GitHub](https://github.com/KirillmDev/RoProfile)", "getting-started":"## Getting started\nTry /profile, /game, /universe or /help in bot-commands. Explorer reports support optional compact mode. RoProfile supports English, Ukrainian and Russian responses. No Roblox login required."};
const view=1n<<10n,send=1n<<11n,history=1n<<16n,connect=1n<<20n,speak=1n<<21n,threadSend=1n<<38n,readDeny=send|(1n<<35n)|(1n<<36n)|threadSend;
const ow=(id,type,allow,deny)=>({id,type,allow:String(allow),deny:String(deny)});
async function main(){
 const [me,g,roles,channels]=await Promise.all([api("/users/@me"),api(root),api(root+"/roles"),api(root+"/channels")]);
 if(me.id!=="1576901721110609971")throw Error("Wrong bot token: expected RoProfile.");
 if(!g.features?.includes("COMMUNITY"))throw Error("Enable Community before running this installer. No text fallback.");
 const member=await api(root+"/members/"+me.id),perms=roles.filter(r=>r.id===guild||member.roles.includes(r.id)).reduce((a,r)=>a|BigInt(r.permissions),0n);
 if(apply&&!(perms&8n)&&(!(perms&(1n<<4n))||!(perms&(1n<<28n))||!(perms&send)||!(perms&view)||!(perms&history)))throw Error("Temporary server permissions needed: Manage Channels, Manage Roles, View Channels, Send Messages, Read Message History.");
 const find=(arr,fn,label)=>{const x=arr.filter(fn);if(x.length>1)throw Error("Ambiguous existing "+label+"; resolve duplicates first.");return x[0];};
 const plan=[];
 for(const [name,old,mode,items] of spec){const cat=find(channels,c=>c.type===4&&(c.name===name||c.name===old),name);for(const [legacy,next,type=0,override] of items){const existing=cat&&find(channels,c=>c.parent_id===cat.id&&(c.name===legacy||c.name===next)&&c.type===type,next);plan.push({category:name,channel:next,type,action:existing?(mode==="private"?"Keep private channel; review manually":"Reuse / rename"):"Create"});}}
 console.log("Target: "+g.name+" ("+g.id+") | Community enabled | "+(apply?"APPLY":"PREVIEW"));console.table(plan);console.log("Existing channels are never deleted. Old text support channels remain separate from new forums. Existing role permissions are unchanged. Existing STAFF category and its children are skipped for safety.");
 if(!apply)return;
 const rl=createInterface({input:process.stdin,output:process.stdout});const answer=await rl.question("Type server ID to confirm: ");rl.close();if(answer!==guild)throw Error("Confirmation mismatch.");
 const staff=[];for(const [name,color] of roleSpecs){let role=find(roles,r=>r.name===name&&!r.managed,name);if(!role){role=await api(root+"/roles","POST",{name,color,permissions:"0",mentionable:false,hoist:staffNames.has(name)});roles.push(role);console.log("Created role "+name);}if(staffNames.has(name))staff.push(role.id);}
 const privateOW=[ow(guild,0,0,view),ow(me.id,1,view|send|history,0),...staff.map(id=>ow(id,0,view|send|history,0))];
 const readOW=[ow(guild,0,0,readDeny),ow(me.id,1,view|send|history,0),...staff.map(id=>ow(id,0,view|send|history,0))];
 for(const [name,old,mode,items] of spec){
 let cat=find(channels,c=>c.type===4&&(c.name===name||c.name===old),name);
 if(cat&&mode==="private"){console.log("Skipped existing STAFF; verify its privacy manually.");continue;}
 if(!cat){cat=await api(root+"/channels","POST",{name,type:4,...(mode==="private"?{permission_overwrites:privateOW}:mode==="read"?{permission_overwrites:readOW}:{})});channels.push(cat);}else if(cat.name!==name){await api("/channels/"+cat.id,"PATCH",{name});cat.name=name;}
 for(const [legacy,next,type=0,override] of items){
 const effective=override||mode;let ch=find(channels,c=>c.parent_id===cat.id&&(c.name===legacy||c.name===next)&&c.type===type,next);
 if(ch){if(ch.name!==next){await api("/channels/"+ch.id,"PATCH",{name:next});ch.name=next;}console.log("Reused "+next+" (existing permissions preserved)");continue;}
 const forum=forumSpecs[legacy];const payload={name:next,type,parent_id:cat.id,...(effective==="private"?{permission_overwrites:privateOW}:effective==="read"?{permission_overwrites:readOW}:{}),...(type===15?{topic:forum.topic,available_tags:forum.tags.map(([name,emoji_name,moderated=false])=>({name,emoji_name,moderated})),default_auto_archive_duration:1440,default_forum_layout:1,default_sort_order:0}:{})};
 ch=await api(root+"/channels","POST",payload);channels.push(ch);console.log("Created "+next);
 if(type===0&&messages[legacy])await api("/channels/"+ch.id+"/messages","POST",{content:messages[legacy],allowed_mentions:{parse:[]}});
 }}
 console.log("Finished. Review forum access, existing staff privacy, rules channel and category ordering. Remove temporary permissions.");
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
