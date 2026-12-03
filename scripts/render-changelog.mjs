import {readFileSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const escape=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const inline=s=>escape(s).replace(/\[([^\]]+)\]\((https:\/\/github\.com\/KirillmDev\/RoProfile\/commit\/[0-9a-f]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>').replace(/`([^`]+)`/g,"<code>$1</code>");
export function renderReleases(md){
 const releases=[];let current;
 for(const line of md.split(/\r?\n/)){
  if(line.startsWith("## ")){current={title:line.slice(3),items:[]};releases.push(current)}
  else if(current&&line.startsWith("- "))current.items.push(line.slice(2));
 }
 const ids=new Set();
 return releases.map((r,i)=>{let id=r.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"release";while(ids.has(id))id+="-"+i;ids.add(id);const date=r.title.match(/\d{4}-\d{2}-\d{2}/)?.[0];return '<article class="release-card" id="'+id+'"><div class="release-heading">'+(date?'<time datetime="'+date+'">'+date+'</time>':'')+'<h2><a href="#'+id+'">'+escape(r.title)+'</a></h2></div><ul>'+r.items.map(s=>"<li>"+inline(s)+"</li>").join("")+"</ul></article>"}).join("\n");
}
export function replaceReleaseBlock(html,md){const start="<!-- RELEASES:START -->",end="<!-- RELEASES:END -->";if(!html.includes(start)||!html.includes(end))throw Error("Release markers missing");return html.slice(0,html.indexOf(start)+start.length)+"\n"+renderReleases(md)+"\n"+html.slice(html.indexOf(end))}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const md=readFileSync(new URL("../CHANGELOG.md",import.meta.url),"utf8"),path=new URL("../docs/changelog/index.html",import.meta.url),html=readFileSync(path,"utf8"),next=replaceReleaseBlock(html,md);if(process.argv.includes("--check")){if(next!==html){console.error("Public changelog is outdated. Run node scripts/render-changelog.mjs.");process.exitCode=1}}else writeFileSync(path,next)}
