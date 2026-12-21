/* Grow-IT service worker — cache versionata sulla versione app (1.27).
   Strategia: precache completa all'installazione (app shell, dataset, immagini);
   same-origin cache-first con fallback rete; navigazioni offline -> index.html.
   Le richieste cross-origin (manifest aggiornamenti su Drive) NON passano dalla
   cache: vanno sempre in rete, così il controllo aggiornamenti vede dati freschi.
   Aggiornamento: ogni release cambia CACHE_NAME (versione app) -> nuovo SW in
   attesa -> l'app propone "Ricarica ora" -> SKIP_WAITING -> vecchie cache
   eliminate in activate. Per pubblicare una nuova versione web basta sostituire
   i file sul server con la nuova build (stessa cartella). */
const CACHE_NAME = "grow-it-1.27";
const PRECACHE = [
 "./",
 "./assets/carenze/foto-cannabis-carenze-generica.webp",
 "./assets/carenze/illustrazione-blocco-ph.webp",
 "./assets/carenze/illustrazione-carenza-b.webp",
 "./assets/carenze/illustrazione-carenza-ca.webp",
 "./assets/carenze/illustrazione-carenza-fe.webp",
 "./assets/carenze/illustrazione-carenza-k.webp",
 "./assets/carenze/illustrazione-carenza-mg.webp",
 "./assets/carenze/illustrazione-carenza-mn.webp",
 "./assets/carenze/illustrazione-carenza-n.webp",
 "./assets/carenze/illustrazione-carenza-p.webp",
 "./assets/carenze/illustrazione-carenza-s.webp",
 "./assets/carenze/illustrazione-carenza-zn.webp",
 "./assets/carenze/illustrazione-eccesso-n.webp",
 "./assets/carenze/illustrazione-eccesso-sali.webp",
 "./assets/carenze/illustrazione-foglia-sana.webp",
 "./assets/carenze/thumbs/foto-cannabis-carenze-generica.webp",
 "./assets/carenze/thumbs/illustrazione-blocco-ph.webp",
 "./assets/carenze/thumbs/illustrazione-carenza-b.webp",
 "./assets/carenze/thumbs/illustrazione-carenza-ca.webp",
 "./assets/carenze/thumbs/illustrazione-carenza-fe.webp",
 "./assets/carenze/thumbs/illustrazione-carenza-k.webp",
 "./assets/carenze/thumbs/illustrazione-carenza-mg.webp",
 "./assets/carenze/thumbs/illustrazione-carenza-mn.webp",
 "./assets/carenze/thumbs/illustrazione-carenza-n.webp",
 "./assets/carenze/thumbs/illustrazione-carenza-p.webp",
 "./assets/carenze/thumbs/illustrazione-carenza-s.webp",
 "./assets/carenze/thumbs/illustrazione-carenza-zn.webp",
 "./assets/carenze/thumbs/illustrazione-eccesso-n.webp",
 "./assets/carenze/thumbs/illustrazione-eccesso-sali.webp",
 "./assets/carenze/thumbs/illustrazione-foglia-sana.webp",
 "./assets/parassiti/foto-afidi.webp",
 "./assets/parassiti/foto-aleurodidi.webp",
 "./assets/parassiti/foto-botrite.webp",
 "./assets/parassiti/foto-fusariosi.webp",
 "./assets/parassiti/foto-oidio.webp",
 "./assets/parassiti/foto-ragnetto-rosso.webp",
 "./assets/parassiti/foto-sciaridi.webp",
 "./assets/parassiti/foto-tripidi.webp",
 "./assets/parassiti/illustrazione-minatori.webp",
 "./assets/parassiti/illustrazione-pytium.webp",
 "./assets/parassiti/thumbs/foto-afidi.webp",
 "./assets/parassiti/thumbs/foto-aleurodidi.webp",
 "./assets/parassiti/thumbs/foto-botrite.webp",
 "./assets/parassiti/thumbs/foto-fusariosi.webp",
 "./assets/parassiti/thumbs/foto-oidio.webp",
 "./assets/parassiti/thumbs/foto-ragnetto-rosso.webp",
 "./assets/parassiti/thumbs/foto-sciaridi.webp",
 "./assets/parassiti/thumbs/foto-tripidi.webp",
 "./assets/parassiti/thumbs/illustrazione-minatori.webp",
 "./assets/parassiti/thumbs/illustrazione-pytium.webp",
 "./css/app.css",
 "./data/brands-a.en.json",
 "./data/brands-a.es.json",
 "./data/brands-a.fr.json",
 "./data/brands-a.json",
 "./data/brands-b.en.json",
 "./data/brands-b.es.json",
 "./data/brands-b.fr.json",
 "./data/brands-b.json",
 "./data/brands-c.en.json",
 "./data/brands-c.es.json",
 "./data/brands-c.fr.json",
 "./data/brands-c.json",
 "./data/content.en.json",
 "./data/content.es.json",
 "./data/content.fr.json",
 "./data/content.json",
 "./icons/apple-touch-icon.png",
 "./icons/icon-192.png",
 "./icons/icon-512.png",
 "./icons/icon-maskable-512.png",
 "./index.html",
 "./js/app.js",
 "./js/core.js",
 "./js/i18n.js",
 "./js/update-config.js",
 "./manifest.webmanifest"
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

const PRECACHE_PATHS = new Set(PRECACHE.map((p) => new URL(p, self.registration.scope).pathname));

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  /* File precaricati (shell, dataset, immagini): cache-first.
     Tutto il resto same-origin: network-first, così eventuali endpoint
     dinamici non restano bloccati in cache. */
  if (PRECACHE_PATHS.has(url.pathname) || event.request.mode === 'navigate') {
    event.respondWith(
      caches.match(event.request, { ignoreSearch: true }).then((hit) => {
        if (hit) return hit;
        return fetch(event.request).then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return res;
        }).catch(() => {
          if (event.request.mode === 'navigate') return caches.match('./index.html');
          return new Response('', { status: 504 });
        });
      })
    );
    return;
  }
  event.respondWith(
    fetch(event.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      return res;
    }).catch(() => caches.match(event.request, { ignoreSearch: true }).then((hit) => hit || new Response('', { status: 504 })))
  );
});
