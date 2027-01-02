const CACHE='portal-v265';
const ASSETS=['./','./index.html','./fama-x/','./palavra-x/','./manifest.webmanifest','./icon.svg?v=8','./icon-192.svg?v=8','./icon-512.svg?v=8','./artes/raio-x.svg','./artes/lx-strategic.svg','./artes/agenda-task.svg','./artes/pulso-x.svg','./artes/wetalk.svg','./artes/board.svg','./artes/diario-de-bordo.svg','./artes/capta-evolve.svg','./artes/atlas.svg','./artes/perfil-x.svg','./artes/comissao-x.svg','./artes/custo-de-brindes.svg','./artes/termometro-equipe.svg','./artes/arena-x1.svg','./artes/nexus.svg','./artes/multiproperty.svg','./artes/control.svg'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>Promise.all(ASSETS.map(u=>fetch(u,{cache:'reload'}).then(r=>{if(r.ok)return cache.put(u,r)}).catch(()=>{})))).then(()=>self.skipWaiting()));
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
      try{const fresh=await fetch(request,{cache:'no-store'});if(fresh.ok)event.waitUntil(cache.put(request,fresh.clone()));return fresh;}catch(e){if(cached)return cached;throw e;}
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
