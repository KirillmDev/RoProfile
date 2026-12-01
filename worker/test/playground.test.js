import test from "node:test";import assert from "node:assert/strict";import {endpointURL} from "../../docs/assets/playground-catalog.mjs";
test("fixed public endpoint URLs",()=>{assert.equal(endpointURL("game","123"),"https://games.roblox.com/v1/games?universeIds=123");assert.equal(endpointURL("user","1"),"https://users.roblox.com/v1/users/1");});
test("reject arbitrary endpoints and unsafe IDs",()=>{for(const [k,id] of [["__proto__","1"],["https://example.com","1"],["game","1&x=2"],["game","0"],["game","9007199254740992"]])assert.throws(()=>endpointURL(k,id));});
