export const kinds=["profile","game","group","asset","limited","bundle","badge","gamepass","universe"];
const prefixes={users:"profile",games:"game",communities:"group",groups:"group",catalog:"asset",library:"asset",bundles:"bundle",badges:"badge","game-pass":"gamepass"};
export function classify(input,selected="auto"){
 const q=String(input??"").trim();
 if(!q||q.length>500||!(selected==="auto"||kinds.includes(selected)))return {error:"Enter a valid Roblox username, ID or link."};
 if(/^\d+$/.test(q)){if(!Number.isSafeInteger(Number(q))||Number(q)<=0)return {error:"Invalid Roblox ID."};return selected==="auto"?{ambiguous:true,id:q}:{kind:selected,id:q};}
 if(/^@?[A-Za-z0-9_]{1,20}$/.test(q)){return ["auto","profile"].includes(selected)?{kind:"profile",username:q.replace(/^@/,"")}:{error:"This tool requires a numeric ID or matching link."};}
 let u;try{u=new URL(q);}catch{return {error:"Enter a valid Roblox username, ID or link."};}
 if(u.protocol!=="https:"||!["roblox.com","www.roblox.com","create.roblox.com"].includes(u.hostname)||u.username||u.password||u.port)return {error:"Use an official Roblox HTTPS link."};
 if(u.hostname==="create.roblox.com"){const match=u.pathname.match(/^\/store\/asset\/(\d+)(?:\/|$)/);if(!match||!Number.isSafeInteger(Number(match[1]))||Number(match[1])<=0)return {error:"Unsupported Roblox link."};if(!["auto","asset","limited"].includes(selected))return {error:"The link does not match the selected tool.",suggestion:{kind:"asset",id:match[1]}};return {kind:selected==="limited"?"limited":"asset",id:match[1]};}
 const m=u.pathname.match(/^\/([^/]+)\/(\d+)(?:\/|$)/);if(!m||!prefixes[m[1]]||!Number.isSafeInteger(Number(m[2]))||Number(m[2])<=0)return {error:"Unsupported Roblox link."};
 const kind=prefixes[m[1]],resolved=selected==="auto"?kind:selected;
 if(resolved!==kind&&!(kind==="asset"&&resolved==="limited")&&!(kind==="game"&&resolved==="universe"))return {error:"The link does not match the selected tool.",suggestion:{kind,id:m[2]}};
 return {kind:resolved,id:m[2]};
}
