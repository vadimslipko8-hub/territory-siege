/* Territory Siege — service worker: швидкий запуск з кешу, оновлення у фоні (нова версія з'являється при наступному запуску) */
const CACHE = 'ts-pwa';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.all([c.add('index.html'), c.add('version.txt')])).catch(()=>{})); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function updateIfNew(){
  try{
    const c = await caches.open(CACHE);
    if(!(await c.match('index.html'))) return;                 // ще нічого не збережено — нічого оновлювати
    const r = await fetch('version.txt', { cache:'no-store' }); if(!r.ok) return;
    const v = (await r.text()).trim();
    const old = await c.match('version.txt'); const ov = old ? (await old.text()).trim() : '';
    if(v && v === ov) return;
    const g = await fetch('index.html', { cache:'reload' }); if(!g.ok) return;
    await c.put('index.html', g);
    await c.put('version.txt', new Response(v));
  }catch(e){}
}

self.addEventListener('fetch', e => {
  const req = e.request; if(req.method !== 'GET') return;
  const u = new URL(req.url); if(u.origin !== location.origin) return;
  if(u.pathname.endsWith('/version.txt')) return;               // завжди з мережі
  const isDoc = req.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('/index.html');
  if(isDoc){
    e.waitUntil(updateIfNew());
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match('index.html');
      if(hit) return hit;
      try{
        const r = await fetch('index.html'); 
        if(r.ok){ await c.put('index.html', r.clone()); try{ const v = await fetch('version.txt', { cache:'no-store' }); if(v.ok) await c.put('version.txt', v); }catch(_){} }
        return r;
      }catch(err){ return new Response('Немає звʼязку. Відкрий гру, коли буде інтернет, один раз — далі вона працюватиме й офлайн.', { status:503, headers:{ 'Content-Type':'text/plain; charset=utf-8' } }); }
    })());
    return;
  }
  e.respondWith(caches.match(req).then(h => h || fetch(req).then(r => { if(r.ok){ const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; })));
});
