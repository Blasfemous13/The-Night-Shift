/* The Night Shift — offline cache for the installed PWA.
   Bump CACHE when shipping a new build so players get the update. */
const CACHE = "tns-v8.10.1";
const ASSETS = ["./", "./index.html", "./prototipo3d.html", "./legado2d.html", "./vendor/three.min.js", "./manifest.json", "./icon.svg", "./icon-maskable.svg"];

self.addEventListener("install", (e) => {
  /* Tolerante a assets ausentes: na build da loja o legado 2D nao vai no
     pacote, e isso nao pode impedir a cache do jogo 3D. */
  e.waitUntil(caches.open(CACHE)
    .then((c) => Promise.allSettled(ASSETS.map((a) => c.add(a))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Network first for the game itself so updates land fast; cache is the offline fallback. */
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(e.request).then((hit) => hit || caches.match("./prototipo3d.html")))
  );
});
