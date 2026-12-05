import {createServer} from "node:http";
import {readFile,stat} from "node:fs/promises";
import {extname,resolve,sep} from "node:path";
import {fileURLToPath} from "node:url";
import worker from "../worker/src/index.js";
import {createLimiter} from "../worker/src/traffic.js";

const port=Number(process.env.ROPROFILE_PREVIEW_PORT??8080);
const origin="http://127.0.0.1:"+port;
const root=fileURLToPath(new URL("../docs",import.meta.url));
const admit=createLimiter();
const guard={fetch:async(_url,options)=>Response.json(admit(JSON.parse(options.body)))};
const env={TRAFFIC_GUARD:{idFromName:name=>name,get:()=>guard}};
const routes=new Set(["/api/creator-store-images","/api/asset-thumbnails"]);
const mime={
 ".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",
 ".css":"text/css; charset=utf-8",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",
 ".webp":"image/webp",".jpg":"image/jpeg",".xml":"application/xml",".woff2":"font/woff2",
 ".ttf":"font/ttf",".otf":"font/otf",".webmanifest":"application/manifest+json"
};

createServer(async(req,res)=>{
 try{
  if(req.headers.host!==new URL(origin).host||req.method!=="GET"||!req.url.startsWith("/")){
   res.writeHead(403).end();
   return;
  }
  const url=new URL(req.url,origin);
  if(url.origin!==origin){res.writeHead(403).end();return;}
  if(routes.has(url.pathname)){
   const response=await worker.fetch(new Request(url,{headers:{"CF-Connecting-IP":"127.0.0.1"}}),env);
   res.writeHead(response.status,Object.fromEntries(response.headers));
   res.end(Buffer.from(await response.arrayBuffer()));
   return;
  }
  let path=resolve(root,"."+decodeURIComponent(url.pathname));
  if(path!==root&&!path.startsWith(root+sep)){res.writeHead(403).end();return;}
  if((await stat(path)).isDirectory())path=resolve(path,"index.html");
  const data=await readFile(path);
  res.writeHead(200,{"Content-Type":mime[extname(path)]??"application/octet-stream"}).end(data);
 }catch(error){
  if(error.code==="ENOENT"||error.code==="ENOTDIR"){res.writeHead(404).end();return;}
  console.error(error);
  res.writeHead(500).end();
 }
}).listen(port,"127.0.0.1",()=>console.log(origin+"/studio/ui-editor/?localApi=1"));
