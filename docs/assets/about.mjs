import {tr} from "./locales.mjs?v=2.4.22";
const main=document.querySelector(".rp-story"),lang=document.documentElement.lang;
if(["uk","ru"].includes(lang)){
 if(main){
 const walker=document.createTreeWalker(main,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest("code,[aria-hidden=true]")?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
 let n;while(n=walker.nextNode()){const key=n.nodeValue.trim();if(key)n.nodeValue=n.nodeValue.replace(key,tr(lang,key))}
 }
 for(const node of document.querySelectorAll('a[href="/about/"]'))node.textContent=tr(lang,"About RoProfile");
}
