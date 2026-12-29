// App instalável: abre sem internet e mostra os lembretes. Nada do Supabase é guardado em cache.
const CACHE='alya-v5';
const LIB='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
const BASE=['./','index.html','css/style.css','manifest.webmanifest','assets/favicon.svg','assets/icon-192.png','assets/icon-512.png','assets/badge.png',
'js/app.js','js/store.js','js/projetos.js','js/tarefas.js','js/historico.js','js/lembretes.js','js/extras.js','js/pwa.js','js/skills.js','js/agir.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(async c=>{
  await c.addAll(BASE);try{await c.put(LIB,await fetch(LIB,{mode:'no-cors'}))}catch(x){}}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  if(r.url===LIB){e.respondWith(caches.match(LIB).then(x=>x||fetch(r)));return}
  if(u.origin!==location.origin)return;
  // Primeiro a internet (para receber atualizações); sem ela, a cópia guardada.
  e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(k=>k.put(u.pathname,c))}return res})
    .catch(async()=>await caches.match(u.pathname,{ignoreSearch:true})||await caches.match('index.html')))});
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){}
  e.waitUntil(registration.showNotification('Alya · '+(d.titulo||'Lembrete'),{body:d.texto||'Você tem um lembrete.',icon:'assets/icon-192.png',badge:'assets/badge.png',vibrate:[200,100,200],renotify:true,requireInteraction:true,tag:d.id||'alya'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const w=l.find(c=>c.url.startsWith(registration.scope));return w?w.focus():clients.openWindow(registration.scope)}))});
