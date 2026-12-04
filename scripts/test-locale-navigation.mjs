import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const script=readFileSync(new URL("../docs/assets/locale-navigation.js",import.meta.url),"utf8");
function runtime(locale,route,pathname,search="?id=111262527555232",hash="#main"){
 const assigned=[],window={};
 runInNewContext(script,{window,document:{currentScript:{dataset:{locale,route}}},location:{pathname,search,hash,assign:url=>assigned.push(url)}});
 return {nav:window.rpLocaleNavigation,assigned};
}
test("explicit locale URL wins and manual navigation preserves query and hash",()=>{
 const {nav,assigned}=runtime("uk","/explorer/game/","/uk/explorer/game/");
 assert.equal(nav.language,"uk");
 assert.equal(nav.target("ru"),"/ru/explorer/game/?id=111262527555232#main");
 assert.equal(nav.target("en"),"/explorer/game/?id=111262527555232#main");
 assert.equal(nav.navigate("uk"),true);
 assert.deepEqual(assigned,[]);
 assert.equal(nav.navigate("ru"),true);
 assert.deepEqual(assigned,["/ru/explorer/game/?id=111262527555232#main"]);
 assert.equal(nav.navigate("fr"),false);
});
test("root, invalid routes and mismatched paths",()=>{
 assert.equal(runtime("ru","/","/ru/","","").nav.target("en"),"/");
 for(const args of [["uk","/explorer/game/","/explorer/game/"],["uk","//evil.com/","/uk//evil.com/"],["uk","/ru/","/uk/ru/"],["fr","/","/fr/"],["uk","/../","/uk/../"]])assert.equal(runtime(...args).nav,undefined);
});
