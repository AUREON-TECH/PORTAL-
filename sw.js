const CACHE='portal-v63';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon.svg?v=6','./apple-touch-icon.png'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(Promise.all([
    caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('portal-')&&k!==CACHE).map(k=>caches.delete(k)))),
    self.clients.claim()
  ]));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
  event.respondWith(caches.open(CACHE).then(async cache=>{
    const cached=await cache.match(request,{ignoreSearch:true});
    if(request.mode==='navigate'||request.url.endsWith('.html')||request.url.endsWith('/PORTAL-/')){
      try{const fresh=await fetch(request);if(fresh.ok)event.waitUntil(cache.put(request,fresh.clone()));return fresh;}catch(e){if(cached)return cached;throw e;}
    }
    const network=fetch(request).then(response=>{
      if(response.ok)event.waitUntil(cache.put(request,response.clone()));
      return response;
    }).catch(()=>null);
    if(cached){
      event.waitUntil(network);
      return cached;
    }
    return (await network)||Response.error();
  }));
});
