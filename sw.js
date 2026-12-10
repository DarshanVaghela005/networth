// Offline support. Hashed app files: cache first. Pages and config.js: network first
// (so updates arrive), cache when offline. Google / Firebase calls are never cached here
// (Firestore keeps its own offline copy).
const CACHE = "networth-v2";
const SHELL = ["./", "./index.html", "./config.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
const HASHED = /-[A-Za-z0-9_-]{8}\.(js|css)$/;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
const networkFirst = (req, key) => fetch(req).then((r) => {
  if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(key || req, c)); }
  return r;
}).catch(() => caches.match(key || req));

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (req.mode === "navigate") { e.respondWith(networkFirst(req, "./index.html")); return; }
  if (HASHED.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)); } return r; })));
    return;
  }
  e.respondWith(networkFirst(req));
});
