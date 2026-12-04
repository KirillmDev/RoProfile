/* Explicitly enabled by localized static documents. Never auto-redirect visitors. */
(()=>{
"use strict";
const config=document.currentScript?.dataset;
const languages=new Set(["en","uk","ru"]),language=config?.locale,route=config?.route;
if(!languages.has(language)||typeof route!=="string"||!/^\/(?:[a-z0-9-]+\/)*$/.test(route)||/^\/(uk|ru)\//.test(route))return;
const pathFor=lang=>languages.has(lang)?(lang==="en"?route:"/"+lang+route):null;
if(location.pathname!==pathFor(language))return;
function target(next){const path=pathFor(next);return path?path+location.search+location.hash:null}
function navigate(next){const url=target(next);if(!url)return false;if(next!==language)location.assign(url);return true}
window.rpLocaleNavigation=Object.freeze({language,route,target,navigate});
})();
