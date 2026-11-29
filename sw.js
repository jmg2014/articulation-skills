// Offline support: keeps a copy of the whole app on the device.
// Online, every file is fetched fresh and the saved copy is refreshed; offline, the saved copy is used.
// When you add a file, add it to FILES and change the number in CACHE.
// math, lengua and mandarin can live on the same address, so this only deletes its own old copies ("articulate-en-").
const PREFIX = "articulate-en-";
const CACHE = PREFIX + "v5";
const FILES = [
  "./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png",
  "./shared/style.css", "./shared/analyze.js", "./shared/progress.js", "./shared/art.js", "./shared/audio.js", "./shared/engine.js", "./shared/skills.js", "./shared/situations.js", "./shared/pragmatics.js"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache:"reload" }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache:"no-cache" })
      .then(res => {
        if (res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch:true }))
  );
});
