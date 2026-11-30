import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";
for(const origin of ["https://roprofile.fun","https://www.roprofile.fun","https://kirillmdev.github.io","https://untrusted.example"]){test("CORS: "+origin,async()=>{const response=await worker.fetch(new Request("https://api.roprofile.fun/api/profile",{method:"OPTIONS",headers:{Origin:origin}}),{},{});assert.equal(response.status,204);assert.equal(response.headers.get("Access-Control-Allow-Origin"),origin==="https://untrusted.example"?"null":origin);assert.equal(response.headers.get("Vary"),"Origin");});}
