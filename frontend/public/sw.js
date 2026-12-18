// Keeps the recipe page on the device so Quick Exit works offline
const CACHE = "recipes-v1";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add("/recipes.html")));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (e) => {
  if (new URL(e.request.url).pathname === "/recipes.html") {
    e.respondWith(
      caches.match("/recipes.html").then((hit) => hit || fetch(e.request))

    );
  }
});