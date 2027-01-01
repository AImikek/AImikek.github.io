const CACHE='mikek-alarm-v1'
const assets=['./','./app.js','./style.css','./icon.png','./manifest.webmanifest'].map(p=>new URL(p,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!assets.includes(e.request.url))return
  e.respondWith(fetch(e.request).then(r=>{
    if(r.ok&&!r.redirected){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{})}
    return r
  }).catch(()=>caches.match(e.request)))
})
