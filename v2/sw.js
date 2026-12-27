const key='eco-v2-f967cb61c7fe';
const files=[
  "./",
  "app.js",
  "assets/Fredoka.ttf",
  "assets/carbon.svg",
  "assets/cloud.svg",
  "assets/farm.svg",
  "assets/garden.mp3",
  "assets/items/banana.svg",
  "assets/items/battery.svg",
  "assets/items/button.svg",
  "assets/items/cardboard.svg",
  "assets/items/foam.svg",
  "assets/items/jar.svg",
  "assets/items/paper.svg",
  "assets/items/shampoo.svg",
  "assets/items/spoon.svg",
  "assets/items/takeaway.svg",
  "assets/items/tin.svg",
  "assets/items/tissue.svg",
  "assets/lid.svg",
  "assets/logo.svg",
  "assets/oops.mp3",
  "assets/park.svg",
  "assets/pot.svg",
  "assets/rice.svg",
  "assets/sort.svg",
  "assets/table-a.svg",
  "assets/table-b.svg",
  "assets/tap.mp3",
  "assets/tofu.svg",
  "assets/truck.svg",
  "assets/waste.svg",
  "assets/win.mp3",
  "index.html",
  "items.json",
  "science.json",
  "style.css"
];
self.addEventListener('install', e=>e.waitUntil((async()=>{
 const cache=await caches.open(key);
 await cache.addAll(files.map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith('eco-v2-')&&k!==key).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{
 const cache=await caches.open(key);
 const hit=await cache.match(u.href,{ignoreSearch:true});
 return hit||fetch(e.request);
 })());
});
