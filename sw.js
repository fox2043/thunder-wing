'use strict';
const scope=self.registration.scope;
const prefix='thunder-wing-'+scope+'-';
const cacheKey=prefix+'v2.0.2';
const profile=new URL('packages/ThunderWing-iPad.mobileconfig',scope).href;
const resources=[
  './','index.html','manifest.webmanifest','install.html',
  'assets/cover.png','assets/sky1.png','assets/sky2.png','assets/sky3.png','assets/title.svg',
  'assets/icon-180.png','assets/icon-192.png','assets/icon-512.png',
  'src/style.css','src/panels.css','src/campaign.js','src/craft.js','src/ground.js',
  'src/view.js','src/sky.js','src/app.js','src/sound.js','src/web.js'
];
const urls=new Set(resources.map(s=>new URL(s,scope).href));
const pending=new Map();
const store=caches.open(cacheKey);
async function read(url) {
  const cache=await store;
  const cached=await cache.match(url);
  if(cached)return cached;
  if(!pending.has(url)){
    const request=(async()=>{
      const abort=new AbortController();
      const timer=setTimeout(()=>abort.abort(),30000);
      try{
        const res=await fetch(url,{signal:abort.signal,cache:url.includes('/assets/')?'default':'no-cache'});
        if(!res.ok)throw Error(res.statusText);
        await cache.put(url,res);
      } finally{clearTimeout(timer)}
    })().finally(()=>pending.delete(url));
    pending.set(url,request);
  }
  await pending.get(url);
  const response=await cache.match(url);
  if(!response)throw Error('Cache unavailable');
  return response;
}
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const u=new URL(event.request.url);u.search='';u.hash='';
  if(u.href===profile){
    // GitHub Pages uses a generic binary type. Safari needs Apple's profile MIME.
    event.respondWith((async()=>{
      const r=await read(profile).catch(()=>fetch(profile));
      if(!r.ok)return r;
      return new Response(await r.arrayBuffer(),{headers:{
        'Content-Type':'application/x-apple-aspen-config',
        'Content-Disposition':'inline; filename="ThunderWing-iPad.mobileconfig"',
        'Cache-Control':'no-store'
      }});
    })());
  }else if(urls.has(u.href)){
    event.respondWith(read(u.href).catch(()=>fetch(event.request)));
  }
});
let filling;
async function prepare() {
  // Enable the profile independently. Cache game artwork in small concurrent batches.
  const todo=Array.from(urls);
  async function load(){
    while(todo.length) {
      const url=todo.shift();
      try {await read(url)} catch {try{await read(url)}catch{}}
    }
  }
  await Promise.all([load(),load(),load(),load()]);
  const saved=new Set((await (await store).keys()).map(r=>r.url));
  const ready=Array.from(urls).every(url=>saved.has(url));
  if(ready){
    for(const name of await caches.keys())
      if(name.startsWith(prefix)&&name!==cacheKey)await caches.delete(name);
  }
  return ready;
}
self.addEventListener('message',event=>{
  if(event.data!=='cache-game')return;
  if(!filling)filling=prepare().catch(()=>false).finally(()=>{filling=null});
  event.waitUntil(filling.then(ready=>event.source?.postMessage({gameReady:ready})));
});
