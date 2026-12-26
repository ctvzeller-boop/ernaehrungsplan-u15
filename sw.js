/* Offline-Cache für Plan (CZ Plan) und Start: Seite immer zuerst frisch aus dem Netz, sonst aus dem Cache.
   Der Trainingsplaner im Ordner training/ hat seinen eigenen Service Worker und wird hier nicht angefasst. */
const C="nutrition-v51";
const CORE=["./","./plan.css","./plan.js","./i18n.js","./shared/wellness.css","./shared/appbar.css","./shared/appbar.js","./shared/wellness.js","./shared/heatmap.css","./shared/heatmap.js","./stats/","./stats/stats.css","./stats/stats.js","./planung/","./planung/planung.css","./planung/planung.js","./planung/coach-floorball.js","./training/exercises.js","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png","./icons/apple-touch-icon.png","./icons/favicon-32.png"];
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
/* Push-Benachrichtigungen (Edge Function cz-push). Klick öffnet die App (open:"app", mit ?q) oder Stats (open:"stats", #hash). */
self.addEventListener("push",e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data?e.data.text():""}}
  e.waitUntil(self.registration.showNotification(d.title||"CZ Apps",{body:d.body||"",tag:d.tag||undefined,icon:"icons/icon-192.png",badge:"icons/icon-192.png",data:d}))});
self.addEventListener("notificationclick",e=>{e.notification.close();const d=e.notification.data||{};const scope=self.registration.scope,root=scope.replace(/training\/$/,"");
  const url=d.open==="stats"?root+"stats/"+(d.hash?"#"+d.hash:""):scope+(d.q?"?"+d.q:"");
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(L=>{const c=L.find(x=>x.url.startsWith(scope));
    if(c&&c.navigate)return c.navigate(url).then(w=>(w||c).focus()).catch(()=>self.clients.openWindow(url));return self.clients.openWindow(url)}))});
