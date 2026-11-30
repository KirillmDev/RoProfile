import test from "node:test";
import assert from "node:assert/strict";
import {createLimiter,admission} from "../src/traffic.js";
test("actor limits and expiry",()=>{let now=0;const admit=createLimiter(()=>now);for(let i=0;i<5;i++)assert.equal(admit({lane:"discord",actor:"a"}).ok,true);assert.equal(admit({lane:"discord",actor:"a"}).ok,false);now=60000;assert.equal(admit({lane:"discord",actor:"a"}).ok,true);});
test("separate lane budgets",()=>{const admit=createLimiter(()=>0);for(let i=0;i<30;i++)assert.equal(admit({lane:"web",actor:"w"+i}).ok,true);assert.equal(admit({lane:"web",actor:"extra"}).ok,false);assert.equal(admit({lane:"discord",actor:"d"}).ok,true);});
test("guild cap and weighted comparison",()=>{const admit=createLimiter(()=>0);for(let i=0;i<12;i++)assert.equal(admit({lane:"discord",actor:"d"+i,guild:"g",cost:2}).ok,true);assert.equal(admit({lane:"discord",actor:"more",guild:"g",cost:2}).ok,false);assert.equal(admit({lane:"discord",actor:"more",guild:"other"}).ok,true);});
test("missing coordinator fails closed",async()=>assert.equal((await admission({},"web","test")).ok,false));
