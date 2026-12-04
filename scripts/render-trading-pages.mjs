// Generate all static Trading Hub tool pages from the shared hub and route metadata.
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {tradingRoutes} from "../docs/assets/trading-routes.mjs";
const root=new URL("../docs/trading/",import.meta.url);
const guideCopy=JSON.parse(readFileSync(new URL("./trading-guide-copy.json",import.meta.url),"utf8"));
export function renderTradingGuide(id,lang="en"){
 const i={en:0,uk:1,ru:2}[lang],rows=guideCopy.tools[id],h=guideCopy.headings;
 if(i===undefined||!rows||rows.length!==5)throw Error("Missing Trading guide "+id);
 const v=row=>String(row[i]).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
 return '<div class="rp-tool-depth" id="trading-tool-guide"><h3>'+v(h[0])+'</h3><p>'+v(rows[0])+'</p><h3>'+v(h[1])+'</h3><details><summary>'+v(rows[1])+'</summary><p>'+v(rows[2])+'</p></details><details><summary>'+v(rows[3])+'</summary><p>'+v(rows[4])+'</p></details></div>';
}
export function renderTradingPage(template,t){
 const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
 const url="https://roprofile.fun/trading/"+t.slug+"/",title="Roblox "+t.name+" | RoProfile";
 const graph={"@context":"https://schema.org","@graph":[{"@type":"WebPage","@id":url+"#page",url,name:title,description:t.description,inLanguage:"en",isPartOf:{"@id":"https://roprofile.fun/#website"},breadcrumb:{"@id":url+"#breadcrumb"},mainEntity:{"@id":url+"#app"}},{"@type":"WebApplication","@id":url+"#app",name:t.name,url,description:t.description,applicationCategory:"UtilitiesApplication",operatingSystem:"Any",browserRequirements:"Requires JavaScript for interactive features",isAccessibleForFree:true,offers:{"@type":"Offer",price:"0",priceCurrency:"USD"},publisher:{"@id":"https://roprofile.fun/#project"}},{"@type":"BreadcrumbList","@id":url+"#breadcrumb",itemListElement:[{"@type":"ListItem",position:1,name:"Home",item:"https://roprofile.fun/"},{"@type":"ListItem",position:2,name:"Trading Hub",item:"https://roprofile.fun/trading/"},{"@type":"ListItem",position:3,name:t.name,item:url}]}]};
 let h=template.replace(/<title>[^<]*<\/title>/,"<title>"+esc(title)+"</title>").replace(/(<link rel="canonical" href=")[^"]+/,(_,p)=>p+url);
 for(const [key,value] of [["description",t.description],["og:title",title],["og:description",t.description],["og:url",url],["twitter:title",title],["twitter:description",t.description]])h=h.replace(new RegExp('(<meta (?:name|property)="'+key+'" content=")[^"]*'),(_,p)=>p+esc(value));
 h=h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,'<script type="application/ld+json">'+JSON.stringify(graph).replaceAll("<","\\u003c")+"</script>");
 h=h.replace(/<h1 class="page-title">[\s\S]*?<\/h1>/,'<h1 class="page-title">'+esc(t.name)+'</h1>').replace(/<p class="page-lead">[\s\S]*?<\/p>/,'<p class="page-lead">'+esc(t.description)+'</p>');
 h=h.replace('id="trade-host"','id="trade-host" data-initial-tool="'+t.id+'"').replace(/<h2 id="trade-heading">[\s\S]*?<\/h2>/,'<h2 id="trade-heading">'+esc(t.name)+'</h2>');
 h=h.replace(/<section class="st-panel st-about">[\s\S]*?<\/section>/,'<section class="st-panel st-about"><h2>How to use this tool</h2><p>'+esc(t.instructions)+'</p><h3>Important notes</h3><p>'+esc(t.limit)+'</p><p><a href="/trading/">All Trading Hub tools</a> · <a href="/catalog/">Tool catalog</a></p>'+renderTradingGuide(t.id)+'</section>');
 h=h.replace('<span aria-current="page">Trading Hub</span>','<a href="/trading/">Trading Hub</a><span aria-hidden="true">/</span><span aria-current="page">'+esc(t.name)+'</span>');return h
}
if(process.argv[1]&&new URL("file://"+process.argv[1]).href===import.meta.url){const template=readFileSync(new URL("index.html",root),"utf8");for(const t of tradingRoutes){const dir=new URL(t.slug+"/",root);mkdirSync(dir,{recursive:true});writeFileSync(new URL("index.html",dir),renderTradingPage(template,t))}}
