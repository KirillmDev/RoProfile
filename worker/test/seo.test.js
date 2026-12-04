import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync,existsSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../../docs/",import.meta.url)),host="https://roprofile.fun";
const pages=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?pages(join(dir,e.name)):e.name==="index.html"?[join(dir,e.name)]:[]);
const sitemap=readFileSync(join(root,"sitemap.xml"),"utf8");
const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
const meta=(s,attr,key)=>[...s.matchAll(/<meta\b[^>]*>/gi)].filter(m=>m[0].includes(attr+'="'+key+'"')).map(m=>m[0].match(/content="([^"]*)"/)?.[1]);
test("every public page has unique, consistent metadata and valid JSON-LD",()=>{
 const names=new Set(),descriptions=new Set(),found=[];
 for(const path of pages(root)){
 const html=readFileSync(path,"utf8"),head=html.match(/<head>[\s\S]*?<\/head>/i)?.[0];assert.ok(head,path);
 const rel=path.slice(root.length).replaceAll("\\","/").replace(/index\.html$/,"");const url=host+"/"+rel;found.push(url);
 const lang=rel.match(/^(uk|ru)\//)?.[1]??"en";
 const route=lang==="en"?rel:rel.slice(3);
 assert.equal(html.match(/<html lang="([^"]+)"/)?.[1],lang,path);
 const title=head.match(/<title>([^<]+)<\/title>/)?.[1];assert.ok(title&&!names.has(lang+":"+title),path);names.add(lang+":"+title);assert.match(title,/^[^\p{Cc}]+$/u,path);
 const desc=meta(head,"name","description");assert.equal(desc.length,1,path);assert.ok(desc[0]&&!descriptions.has(lang+":"+desc[0]),path);descriptions.add(lang+":"+desc[0]);
 assert.deepEqual(meta(head,"property","og:title"),[title],path);assert.deepEqual(meta(head,"name","twitter:title"),[title],path);
 assert.deepEqual(meta(head,"property","og:description"),desc,path);assert.deepEqual(meta(head,"name","twitter:description"),desc,path);
 assert.deepEqual(meta(head,"property","og:url"),[url],path);
 assert.deepEqual(meta(head,"name","robots"),["index,follow,max-image-preview:large"],path);
 const canonical=[...head.matchAll(/<link\b[^>]*rel="canonical"[^>]*>/g)];assert.equal(canonical.length,1,path);assert.ok(canonical[0][0].includes('href="'+url+'"'),path);
 const img=meta(head,"property","og:image");assert.equal(img.length,1,path);assert.ok(img[0].startsWith(host+"/")&&existsSync(join(root,img[0].slice(host.length+1))),path);assert.deepEqual(meta(head,"name","twitter:image"),img,path);
 const blocks=[...head.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];assert.equal(blocks.length,1,path);
 const data=JSON.parse(blocks[0][1]);assert.equal(data["@context"],"https://schema.org");const graph=data["@graph"];assert.ok(graph.some(n=>n.url===url&&(route==="about/"?n["@type"]==="AboutPage":["WebPage","CollectionPage"].includes(n["@type"]))),path);
 if(route){const crumbs=graph.find(n=>n["@type"]==="BreadcrumbList");assert.ok(crumbs,path);assert.equal(crumbs.itemListElement.at(-1).item,url,path);assert.match(html,/<nav class="rp-seo-breadcrumb" aria-label="[^"]+">/,path);for(const [i,c] of crumbs.itemListElement.entries()){assert.equal(c.position,i+1);assert.ok(urls.includes(c.item),path)}}
 else{assert.ok(graph.some(n=>n["@type"]==="WebSite"));assert.ok(graph.some(n=>n["@type"]==="Organization"))}
 if(/^(tools|explorer)\/[^/]+\//.test(route)){assert.ok(graph.some(n=>n["@type"]==="WebApplication"),path);assert.match(html,/<section class="rp-seo-guide"/,path)}
 }
 assert.equal(new Set(urls).size,urls.length);assert.deepEqual(found.sort(),urls.sort());
});
