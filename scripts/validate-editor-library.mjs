import assert from "node:assert/strict";
import {readFile,readdir,writeFile} from "node:fs/promises";
import {dirname,join} from "node:path";

const root="docs/assets/editor-library";
const json=async path=>JSON.parse(await readFile(path,"utf8"));
async function exact(base,path){
 for(const part of path.split("/")){
  assert.match(part,/^[A-Za-z0-9_. -]+$/);
  assert.ok(part!=="."&&part!==".."&&(await readdir(base)).includes(part),join(base,part));
  base=join(base,part);
 }
 return readFile(base,"utf8");
}
const index=await json(join(root,"index.json"));
assert.equal(index.schemaVersion,1);
const packages=new Set(),robloxIds=new Set(),offline=["/assets/editor-library/index.json"];
for(const path of index.packages){
 await exact(root,path);
 const manifest=await json(join(root,path)),base=join(root,dirname(path));
 assert.equal(manifest.schemaVersion,1);
 assert.ok(!packages.has(manifest.id));
 packages.add(manifest.id);
 for(const key of ["name","author","license","version","description"])assert.ok(manifest[key]?.trim(),key);
 await exact(base,manifest.licenseFile);
 assert.ok((await readdir(base)).includes(manifest.cover));
 offline.push("/assets/editor-library/"+path,...[manifest.cover,manifest.licenseFile].map(file=>"/assets/editor-library/"+dirname(path)+"/"+file));
 assert.equal(manifest.totalAssets,manifest.assets.length);
 const ids=new Set(),files=new Set();
 for(const asset of manifest.assets){
  assert.match(asset.robloxAssetId,/^[1-9]\d{0,17}$/);
  assert.ok(!ids.has(asset.id)&&!files.has(asset.file)&&!robloxIds.has(asset.robloxAssetId),asset.id);
  ids.add(asset.id);files.add(asset.file);robloxIds.add(asset.robloxAssetId);
  assert.equal(asset.file.split("/").at(-1),asset.originalName+".svg");
  offline.push("/assets/editor-library/"+dirname(path)+"/"+asset.file);
  assert.match(await exact(base,asset.file),/<svg[\s>]/);
 }
 console.log(manifest.name+" · "+ids.size+" assets");
}
const workerPath="docs/service-worker.js";
const worker=await readFile(workerPath,"utf8");
const block="// EDITOR-LIBRARY:START\nfor(const path of "+JSON.stringify(offline.map(path=>path.split("/").map(encodeURIComponent).join("/")))+")ASSETS.add(path);\n// EDITOR-LIBRARY:END";
const generated=worker.replace(/\/\/ EDITOR-LIBRARY:START[\s\S]*?\/\/ EDITOR-LIBRARY:END/,block);
if(process.argv.includes("--write"))await writeFile(workerPath,generated);
else assert.equal(worker,generated,"Run node scripts/validate-editor-library.mjs --write");
