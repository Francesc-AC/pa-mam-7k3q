// Primer intenta la xarxa (així els missatges nous arriben sempre)
// i, si no hi ha connexió, tira de la còpia guardada.
// Quan canvies index.html, missatges.js o jocs-paraules.js no cal tocar res: el canvi arriba sol.
const CACHE = "per-a-tu-adaptada-v7.1";
const BASE = ["./", "index.html", "missatges.js", "jocs-paraules.js", "jocs.js", "jocs.css", "peluts3d.js", "lib/three-r188b.min.js", "manifest.json",
  "icones/apple-touch-icon.png", "icones/icona-192.png", "icones/icona-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  // només esborra les còpies velles d'esta mateixa app (no les d'altres apps del mateix github.io)
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("per-a-tu-adaptada-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  // el temps sempre fresc i sense guardar (l'app ja en guarda una còpia)
  if (url.hostname === "api.open-meteo.com") return;
  // la llibreria 3D no canvia mai (la versió va en el nom): primer la còpia guardada, així obri més ràpid
  if (url.origin === location.origin && url.pathname.includes("/lib/")){
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(x => {
      if (x.ok){ const copia = x.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
      return x;
    })));
    return;
  }
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok && (url.origin === location.origin || r.type === "cors")) {
        const copia = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copia));
      }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })
      .then(r => r || (e.request.mode === "navigate" ? caches.match("index.html") : undefined)))
  );
});
