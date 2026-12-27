const CACHE_NAME="madhav-admin-pwa-v12";
const BASE="/madhavbook/";
const APP_SHELL=[
 BASE+"index.html",
 BASE+"admin.html",
 BASE+"manifest.webmanifest",
 BASE+"customer-manifest.webmanifest",
 BASE+"logo.png?v=20261225-customer-app"
];
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  await Promise.allSettled(APP_SHELL.map(url=>cache.add(url)));
  await self.skipWaiting();
 })());
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith("madhav-admin-pwa-")&&key!==CACHE_NAME).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET"||new URL(request.url).origin!==self.location.origin)return;
 const url=new URL(request.url);
 const isCustomerHome=request.mode==="navigate"&&(url.pathname===BASE||url.pathname===BASE+"index.html");
 const isAdminHome=request.mode==="navigate"&&url.pathname===BASE+"admin.html";
 if(isCustomerHome||isAdminHome){
  event.respondWith((async()=>{
   const fallback=isCustomerHome?BASE+"index.html":BASE+"admin.html";
   try{
    const response=await fetch(request);
    if(response.ok){
     const cache=await caches.open(CACHE_NAME);
     await cache.put(fallback,response.clone());
    }
    return response;
   }catch(error){
    return (await caches.match(fallback))||Response.error();
   }
  })());
 }
});