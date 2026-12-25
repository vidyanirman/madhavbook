const CACHE_NAME="madhav-admin-pwa-v1";
const BASE="/madhavbook/";
const APP_SHELL=[BASE+"admin.html",BASE+"manifest.webmanifest",BASE+"admin-icon.svg",BASE+"admin-icon-maskable.svg"];
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{const cache=await caches.open(CACHE_NAME);await Promise.allSettled(APP_SHELL.map(url=>cache.add(url)));await self.skipWaiting();})());
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(key=>key.startsWith("madhav-admin-pwa-")&&key!==CACHE_NAME).map(key=>caches.delete(key)));await self.clients.claim();})());
});
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET"||new URL(request.url).origin!==self.location.origin)return;
 const url=new URL(request.url);
 if(request.mode==="navigate"&&url.pathname===BASE+"admin.html"){
  event.respondWith((async()=>{try{const response=await fetch(request);if(response.ok){const cache=await caches.open(CACHE_NAME);cache.put(BASE+"admin.html",response.clone());}return response;}catch(error){return (await caches.match(BASE+"admin.html"))||Response.error();}})());
 }
});