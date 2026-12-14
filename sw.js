const nameKH='kh-schedule-20261214-v2';
const assets=['./','index.html','widget.html','widget.js','app.js','sync.js','cloud.js','style.css','widget.css','extras.css','events-data.js','calendar.webmanifest','calendar.svg'].map(x=>new URL(x,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{const cache=await caches.open(nameKH);await cache.addAll(assets.map(a=>new Request(a,{cache:'reload'})));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('kh-schedule-')&&k!==nameKH)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);u.search='';
 if(e.request.method!=='GET'||!assets.includes(u.href))return;
 e.respondWith((async()=>{
   const cache=await caches.open(nameKH);
   try{
     const r=await fetch(e.request,{cache:'no-cache'});
     if(r.ok)await cache.put(u.href,r.clone());
     return r;
   }catch(err){
     if(new URL(e.request.url).searchParams.has('t'))throw err;
     return (await cache.match(u.href))||Response.error();
   }
 })());
});