/* Offline-Cache: Seite immer zuerst frisch aus dem Netz, sonst aus dem Cache; Bilder/Icons/Bibliotheken aus dem Cache */
const C="training-v77";
const CORE=["./","./training.css","./exercises.js","./training.js","../i18n.js","../shared/heatmap.css","../shared/heatmap.js","../shared/wellness.css","../shared/appbar.css","../shared/appbar.js","../shared/wellness.js","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png","./icons/apple-touch-icon.png","./icons/favicon-32.png",
 ...["copenhagen-1","flutter-1","flutter-2","dslr-1","dslr-2","scissor-1","scissor-2","bottomup-1","bottomup-2","bicycle-1","bicycle-2","spiderman-1","spiderman-2"].map(n=>`./img/${n}.jpg`)];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("training-")&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  /* Eigene Skripte und Stile (auch i18n.js) immer zuerst frisch aus dem Netz – sonst passen HTML und Code nach einem Update nicht zusammen. Offline aus dem Cache. */
  if(u.origin===location.origin&&/\.(js|css)$/.test(u.pathname)){e.respondWith(fetch(r,{cache:"no-cache"}).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r)));return}
  if(r.mode==="navigate"&&u.origin===location.origin){
    e.respondWith(fetch(r,{cache:"no-cache"}).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put("./",cp))}return res}).catch(()=>caches.match("./")));return}
  if(u.origin===location.origin||/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(u.host)){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res})))}
});
