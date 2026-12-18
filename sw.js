/* Offline-Cache für Plan (CZ Plan) und Start: Seite immer zuerst frisch aus dem Netz, sonst aus dem Cache.
   Der Trainingsplaner im Ordner training/ hat seinen eigenen Service Worker und wird hier nicht angefasst. */
const C="nutrition-v45";
const CORE=["./","./plan.css","./plan.js","./i18n.js","./shared/wellness.css","./shared/appbar.css","./shared/appbar.js","./shared/wellness.js","./shared/heatmap.css","./shared/heatmap.js","./stats/","./stats/stats.css","./stats/stats.js","./planung/","./planung/planung.css","./planung/planung.js","./planung/basis-uebungen.js","./planung/coach-floorball.js","./training/exercises.js","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png","./icons/apple-touch-icon.png","./icons/favicon-32.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("nutrition-")&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  const base=new URL("./",self.registration.scope).pathname;
  /* Workout hat einen eigenen Service Worker; nur die Übungsdaten braucht auch Stats */
  if(u.origin===location.origin&&u.pathname.startsWith(base+"training")&&!u.pathname.endsWith("/exercises.js"))return;
  /* Eigene Skripte und Stile (auch i18n.js) immer zuerst frisch aus dem Netz – sonst passen HTML und Code nach einem Update nicht zusammen. Offline aus dem Cache. */
  if(u.origin===location.origin&&/\.(js|css)$/.test(u.pathname)){e.respondWith(fetch(r,{cache:"no-cache"}).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r)));return}
  /* Übungsvideos nicht über den Service Worker (Safari braucht Range-Anfragen zum Abspielen) */
  if(/\.mp4$/.test(u.pathname))return;
  if(r.mode==="navigate"&&u.origin===location.origin){
    /* jede Seite (Nutrition, planner/, start/) unter ihrer eigenen Adresse cachen */
    const key=u.pathname===base||u.pathname===base+"index.html"?"./":u.pathname;
    e.respondWith(fetch(r,{cache:"no-cache"}).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(key,cp))}return res}).catch(()=>caches.match(key)));return}
  if(u.origin===location.origin||/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(u.host)){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res})))}
});
