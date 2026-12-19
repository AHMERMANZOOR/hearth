/* ============================================================
   Hearth service worker — offline-first app shell.
   Weather and alerts always go to the network; the app keeps
   the last good weather in localStorage.
   ============================================================ */

const CACHE = "hearth-v8";

const ASSETS = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/data.js",
  "./js/weather.js",
  "./js/kit.js",
  "./js/firstaid.js",
  "./js/hazards.js",
  "./js/neighbors.js",
  "./js/warmth.js",
  "./js/prep.js",
  "./js/app.js",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(function (cache) {
        return cache.addAll(ASSETS);
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (key) {
              return key !== CACHE;
            })
            .map(function (key) {
              return caches.delete(key);
            })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  /* Same-origin: cache-first, update in the background. */
  if (url.origin === location.origin) {
    if (request.mode === "navigate") {
      event.respondWith(
        fetch(request)
          .then(function (response) {
            const copy = response.clone();
            caches.open(CACHE).then(function (cache) {
              cache.put("./index.html", copy);
            });
            return response;
          })
          .catch(function () {
            return caches.match("./index.html");
          })
      );
      return;
    }

    event.respondWith(
      caches.match(request).then(function (cached) {
        const network = fetch(request)
          .then(function (response) {
            if (response && response.status === 200) {
              const copy = response.clone();
              caches.open(CACHE).then(function (cache) {
                cache.put(request, copy);
              });
            }
            return response;
          })
          .catch(function () {
            return cached;
          });
        return cached || network;
      })
    );
    return;
  }

  /* Leaflet from the CDN: stale-while-revalidate. */
  if (url.hostname === "unpkg.com") {
    event.respondWith(
      caches.match(request).then(function (cached) {
        const network = fetch(request)
          .then(function (response) {
            if (response && (response.ok || response.type === "opaque")) {
              const copy = response.clone();
              caches.open(CACHE).then(function (cache) {
                cache.put(request, copy);
              });
            }
            return response;
          })
          .catch(function () {
            return cached;
          });
        return cached || network;
      })
    );
  }

  /* Everything else (map tiles, weather APIs) goes straight to the network. */
});
