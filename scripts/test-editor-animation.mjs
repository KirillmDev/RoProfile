import test from "node:test";
import assert from "node:assert/strict";
import {makeNode} from "../docs/assets/studio-editor-core.mjs";
import {encodeProject,decodeProject,encodeLuauProject,decodeLuauProject} from "../docs/assets/studio-editor-projects.mjs";
import {sampleAnimation} from "../docs/assets/studio-editor-animation.mjs";

test("RPUI animation tracks use IDs and leave base nodes untouched",()=>{
 const node=makeNode(3,"Frame",null);
 const clip={id:"fe592331-ae24-4a4b-b6fd-cff59b9b2568",name:"Entry",group:"Menus",duration:1000,
  tracks:[{target:3,property:"Rotation",keys:[{time:0,values:[0]},{time:1000,values:[90]}]}]};
 assert.equal(JSON.parse(encodeProject("project","Legacy",[node])).version,9);
 const saved=encodeProject("project","Animated",[{...node,name:"Renamed"}],null,null,2,[clip]);
 const loaded=decodeProject(saved);
 assert.deepEqual(loaded.animations,[clip]);
 const luau=encodeLuauProject("Animated",[node],null,null,[clip]);
 assert.match(luau,/TweenService:Create/);
 assert.deepEqual(decodeLuauProject(luau).animations,[clip]);
 assert.equal(sampleAnimation(loaded.nodes,clip,500)[0].rotation,45);
 assert.equal(loaded.nodes[0].rotation,node.rotation);
 const invalid=JSON.parse(saved);
 invalid.animations[0].tracks[0].property="TextColor3";
 assert.equal(decodeProject(JSON.stringify(invalid)),null);
});
