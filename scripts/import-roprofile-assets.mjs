import {readFileSync,writeFileSync} from "node:fs";
import {catalogFromLinks} from "../docs/assets/studio-editor-images.mjs";

const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error("Usage: node scripts/import-roprofile-assets.mjs links.txt catalog.json");
writeFileSync(output,JSON.stringify(catalogFromLinks(readFileSync(input,"utf8")),null,2)+"\n",{flag:"wx"});
