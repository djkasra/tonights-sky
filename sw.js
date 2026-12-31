// Keeps the app opening without a signal. Forecasts always come from the network when there is one.
const NAME='tonights-sky-19',FILES=['./','index.html','astronomy.js','view.js','facts.js','sky3d.js','aim.js','guide.js','events.js','codes.js','align.js','cal.js','page.js','level.js','skycat.js','find.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('tonights-sky-')&&x!==NAME).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
/* the 3D library never changes, so keep one copy after its first use */
const LIB='https://cdn.jsdelivr.net/npm/three@0.128.0/';
self.addEventListener('fetch',e=>{if(e.request.url.startsWith(LIB))return e.respondWith(caches.open('sky-lib-1').then(async c=>{const h=await c.match(e.request);if(h)return h;const r=await fetch(e.request);if(r.ok)await c.put(e.request,r.clone());return r}));
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(NAME).then(x=>x.put(e.request,c)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
