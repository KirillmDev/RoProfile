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

test("localized URL synchronizes old preferences and only translates existing public routes",()=>{
 const window={},writes=[],events={};
 const location={pathname:"/uk/explorer/game/",search:"?id=42",hash:"",href:"https://roprofile.fun/uk/explorer/game/?id=42",origin:"https://roprofile.fun",assign(){}};
 const localStorage={getItem:()=>JSON.stringify({language:"ru",theme:"light"}),setItem:(k,v)=>writes.push([k,JSON.parse(v)])};
 runInNewContext(script,{window,location,URL,localStorage,document:{currentScript:{dataset:{locale:"uk",route:"/explorer/game/",routes:"/ /explorer/game/ /studio/" }},addEventListener:(n,fn)=>{events[n]=fn}}});
 assert.equal(writes[0][1].language,"uk");assert.equal(writes[0][1].theme,"light");
 assert.equal(window.rpLocaleNavigation.localHref("/studio/?x=42#json"),"/uk/studio/?x=42#json");
 assert.equal(window.rpLocaleNavigation.localHref("/oauth/callback/"),"/oauth/callback/");
 assert.equal(window.rpLocaleNavigation.localHref("https://example.com/studio/"),"https://example.com/studio/");
 assert.equal(window.rpLocaleNavigation.localHref("/ru/studio/"),"/ru/studio/");
});
