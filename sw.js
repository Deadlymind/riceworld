const version='riceworld-3'
const files=['./','./index.html','./404.html','./style.css','./icon.svg','./map.webp','./rice.webp',
  ...['main','en','atlas','terrain','grains','storage','photos','scatter','draw'].map(s=>'./src/'+s+'.js')]
self.addEventListener('install',e=>e.waitUntil(caches.open(version)
  .then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for (const key of await caches.keys()) if (key.startsWith('riceworld-') && key!==version) await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET' || new URL(e.request.url).origin!==location.origin) return
  e.respondWith(caches.open(version).then(async cache=>
    (await cache.match(e.request,{ignoreSearch:true})) || fetch(e.request)))
})
