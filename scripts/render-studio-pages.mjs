// Generate static, indexable Studio pages from the shared landing page and route metadata.
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {studioRoutes,studioPath} from "../docs/assets/studio-routes.mjs";
const root=new URL("../docs/studio/",import.meta.url);
const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const guideCopy=JSON.parse(readFileSync(new URL("./studio-guide-copy.json",import.meta.url),"utf8"));
export function renderStudioGuide(id,lang="en"){
 const i={en:0,uk:1,ru:2}[lang],rows=guideCopy.tools[id],h=guideCopy.headings;
 if(i===undefined||!rows||rows.length!==5)throw Error("Missing Studio guide "+id);
 const v=row=>esc(row[i]);
 return '<div class="rp-tool-depth" id="studio-tool-guide"><h3>'+v(h[0])+'</h3><p>'+v(rows[0])+'</p><h3>'+v(h[1])+'</h3><details><summary>'+v(rows[1])+'</summary><p>'+v(rows[2])+'</p></details><details><summary>'+v(rows[3])+'</summary><p>'+v(rows[4])+'</p></details></div>';
}
export function renderStudioPage(template,t){
 const url="https://roprofile.fun"+studioPath(t.id),title=t.heading+" | RoProfile";
 const graph={"@context":"https://schema.org","@graph":[{"@type":"WebPage","@id":url+"#page",url,name:title,description:t.description,inLanguage:"en",isPartOf:{"@id":"https://roprofile.fun/#website"},breadcrumb:{"@id":url+"#breadcrumb"},mainEntity:{"@id":url+"#app"}},{"@type":"WebApplication","@id":url+"#app",name:t.name,url,description:t.description,applicationCategory:"DeveloperApplication",operatingSystem:"Any",browserRequirements:"Requires JavaScript for interactive features",isAccessibleForFree:true,offers:{"@type":"Offer",price:"0",priceCurrency:"USD"},publisher:{"@id":"https://roprofile.fun/#project"}},{"@type":"BreadcrumbList","@id":url+"#breadcrumb",itemListElement:[{"@type":"ListItem",position:1,name:"Home",item:"https://roprofile.fun/"},{"@type":"ListItem",position:2,name:"Developer Studio",item:"https://roprofile.fun/studio/"},{"@type":"ListItem",position:3,name:t.name,item:url}]}]};
 let h=template.replace(/<title>[^<]*<\/title>/,"<title>"+esc(title)+"</title>").replace(/(<link rel="canonical" href=")[^"]+/,"$1"+url);
 for(const [key,value] of [["description",t.description],["og:title",title],["og:description",t.description],["og:url",url],["twitter:title",title],["twitter:description",t.description]])h=h.replace(new RegExp('(<meta (?:name|property)="'+key+'" content=")[^"]*'),(_,prefix)=>prefix+esc(value));
 h=h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,"<script type=\"application/ld+json\">"+JSON.stringify(graph).replaceAll("<","\\u003c")+"</script>");
 h=h.replace(/<h1 class="page-title">[\s\S]*?<\/h1>/,'<h1 class="page-title">'+esc(t.name)+'</h1>').replace(/<p class="page-lead">[\s\S]*?<\/p>/,'<p class="page-lead">'+esc(t.description)+'</p>');
 h=h.replace('id="studio-tool"','id="studio-tool" data-initial-tool="'+t.id+'"').replace(/<div id="studio-heading">[\s\S]*?<\/div>/,'<div id="studio-heading"><h2>'+esc(t.name)+'</h2></div>');
 h=h.replace(/<section class="st-panel st-about">[\s\S]*?<\/section>/,'<section class="st-panel st-about"><h2>How to use '+esc(t.name)+'</h2><p>'+esc(t.instructions)+'</p><h3>Example</h3><pre class="st-output"><code>'+esc(t.example)+'</code></pre><h3>Important notes</h3><p>'+esc(t.limit)+'</p><p>Processing takes place locally in your browser. No sign-in or API key is required.</p><p><a href="/studio/">All Developer Studio tools</a> · <a href="/catalog/">Tool catalog</a></p>'+renderStudioGuide(t.id)+'</section>');
 h=h.replace('<span aria-current="page">Developer Studio</span>','<a href="/studio/">Developer Studio</a><span aria-hidden="true">/</span><span aria-current="page">'+esc(t.name)+'</span>');
 return h
}
if(process.argv[1]&&new URL("file://"+process.argv[1]).href===import.meta.url){const template=readFileSync(new URL("index.html",root),"utf8");for(const t of studioRoutes){const dir=new URL(t.slug+"/",root);mkdirSync(dir,{recursive:true});writeFileSync(new URL("index.html",dir),renderStudioPage(template,t))}}
