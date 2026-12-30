const version='riceworld-5'
const files=['./','./index.html','./404.html','./style.css','./icon.svg','./app.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','./map.webp','./rice.webp',
  ...['main','words/en','i18n','names','page','missing','atlas','terrain','grains','storage','photos','scatter','draw','map-file','engraving','palettes','collection'].map(s=>'./src/'+s+'.js')]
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
