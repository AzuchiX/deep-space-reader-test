// The test and production sites have one origin. Only manage this app's cache.
const PREFIX='dsr-test@'+self.registration.scope+'::';
const CACHE=PREFIX+'1.3.1-resume';
const SHELL=['./','./index.html','./icon.svg','./manifest.webmanifest','./version.json'];
const ENGINE=['https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js','https://cdn.jsdelivr.net/npm/epubjs@0.3.93/dist/epub.min.js'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(SHELL.map(path=>new Request(path,{cache:'reload'})));
  await Promise.allSettled(ENGINE.map(url=>cache.add(url)));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(!req.url.startsWith(self.registration.scope) && !ENGINE.includes(req.url))return;
  if(url.pathname.endsWith('/version.json'))return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(req.mode==='navigate'){
      try{
        const response=await fetch(req,{cache:'no-cache'});
        if(response.ok)return response;
      }catch{}
      return (await cache.match('./index.html'))||Response.error();
    }
    return (await cache.match(req))||fetch(req);
  })());
});

