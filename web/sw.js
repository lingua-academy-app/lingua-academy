const SHELL='lingua-shell-v27',DATA='lingua-data-v13';
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(['/','/app.js','/net.js','/fx.js','/vis.js','/style.css','/icon.svg','/icon-192.png','/manifest.webmanifest'])));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==SHELL&&k!==DATA).map(k=>caches.delete(k)))).then(()=>clients.claim())));
self.addEventListener('push',e=>{let d={title:'Lingua Academy',body:''};try{d=e.data.json()}catch{}e.waitUntil(self.registration.showNotification(d.title,{body:d.body,icon:'/icon-192.png',badge:'/icon.svg',data:{url:d.url||'/'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(cs=>{for(const c of cs){if('focus' in c)return c.focus()}return clients.openWindow(e.notification.data.url)}))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/owner'))return;
 const cacheableApi=/^\/api\/(lessons\/|curriculum|tts|me$|stats|vocab|plan\/|placement\/|ai\/history|ai\/status|stories\/|story\/)/.test(u.pathname)&&!u.pathname.startsWith('/api/admin');
 if(u.pathname.startsWith('/api/')&&!cacheableApi)return;
 // network first, fall back to cache (offline mode for lessons, curriculum and already-heard audio)
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(u.pathname.startsWith('/api/')?DATA:SHELL).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(r=>r||new Response('{"error":"Offline and not cached"}',{status:503,headers:{'content-type':'application/json'}}))))});
