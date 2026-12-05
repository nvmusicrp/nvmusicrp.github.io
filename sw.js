// Service worker: deixa o app abrir sem internet.
// Arquivos do app: busca na rede primeiro (para receber atualizações) e usa a cópia guardada se estiver sem sinal.
// Firebase SDK e fontes: usa a cópia guardada. Dados do banco: o próprio Firebase guarda no aparelho.
const CACHE = 'nvmusic-app-2';
const BASE = ['./', 'index.html', 'styles.css', 'app.js', 'importadores.js', 'config.js', 'manifest.webmanifest', 'icones/icone-192.png', 'capa.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(BASE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (url.pathname.endsWith('/version.json')) return;            // sempre da rede
    // no-cache: sempre confere com o servidor (o GitHub Pages manda guardar por 10 min e atrasava as atualizações)
    const rede = req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' });
    e.respondWith(fetch(rede).then(res => {
      if (res.ok && res.type === 'basic') { const c = res.clone(); caches.open(CACHE).then(k => k.put(req, c)); }
      return res;
    }).catch(async () => (await caches.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())));
    return;
  }
  const estatico = (url.host === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) || url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com';
  if (!estatico) return;                                            // banco, login etc.: direto, sem interferir
  e.respondWith(caches.match(req).then(c => c || fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(CACHE).then(k => k.put(req, cp)); }
    return res;
  })));
});
