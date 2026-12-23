'use strict';
const prefix = 'thunder-wing-' + self.registration.scope + '-';
const cacheKey = prefix + 'v2.0.0';
const resources = [
  './','index.html','manifest.webmanifest','install.html',
  'assets/cover.png','assets/sky1.png','assets/sky2.png','assets/sky3.png','assets/title.svg',
  'assets/icon-180.png','assets/icon-192.png','assets/icon-512.png',
  'src/style.css','src/panels.css','src/campaign.js','src/craft.js','src/ground.js',
  'src/view.js','src/sky.js','src/app.js','src/sound.js','src/web.js'
];
const urls = new Set(resources.map(path => new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheKey);
    await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for (const name of await caches.keys())
      if(name.startsWith(prefix) && name!==cacheKey)await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const u=new URL(event.request.url); u.search=''; u.hash='';
  if(!urls.has(u.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheKey);
    return (await cache.match(u.href)) || fetch(event.request);
  })());
});
