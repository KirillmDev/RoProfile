/* RoProfile offline tools: opt-in, exact static allowlist, no runtime caching. */
importScripts("/assets/offline-assets.js");
const prefix="roprofile-offline-",cacheName=prefix+self.RP_OFFLINE_VERSION,allowed=new Set(self.RP_OFFLINE_ASSETS);
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{const cache=await caches.open(cacheName);try{await cache.addAll([...allowed].map(path=>new Request(new URL(path,self.location.origin),{credentials:"omit",cache:"reload"})))}catch(e){await caches.delete(cacheName);throw e}})());
});
self.addEventListener("activate",event=>event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);await self.clients.claim()})()));
self.addEventListener("fetch",event=>{
 const req=event.request,url=new URL(req.url);if(req.method!=="GET"||url.origin!==self.location.origin||!allowed.has(url.pathname+url.search))return;
 event.respondWith((async()=>{try{return await fetch(req)}catch(error){const cached=await caches.match(req,{cacheName});if(cached)return cached;throw error}})());
});
