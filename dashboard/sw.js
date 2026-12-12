const C='aviral-cc-v2';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'])));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 // only this site's own files are kept for offline; anything from another site (the leads counts) always goes straight to the network
 if(u.origin!==self.location.origin||e.request.method!=='GET')return;
 // numbers are saved without the ?t= part so the last ones still show when there is no internet
 const data=u.pathname.endsWith('.json')||u.pathname.endsWith('.csv'),k=data?u.origin+u.pathname:e.request;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(k,c))}return r}).catch(()=>caches.match(k)))});
