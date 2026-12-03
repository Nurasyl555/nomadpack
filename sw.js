const SW_VERSION = "v1-1796273179392";

const CACHE_PREFIX = "nomadpack-";
const SHELL_CACHE = `${CACHE_PREFIX}shell-${SW_VERSION}`;
const STATIC_CACHE = `${CACHE_PREFIX}static-${SW_VERSION}`;
const API_CACHE = `${CACHE_PREFIX}api-${SW_VERSION}`;
const ACTIVE_CACHES = [SHELL_CACHE, STATIC_CACHE, API_CACHE];

const PRECACHE_ASSETS = [
  "./",
  "./api/gear.json",
  "./assets/DashboardPage-DsBz_oU5.js",
  "./assets/ExpeditionsPage-CsZ8g7vt.js",
  "./assets/index-CJZgPNbE.js",
  "./assets/index-CRIM0lhL.css",
  "./assets/NotFoundPage-BhgCn1iA.js",
  "./assets/OfflinePage-C1ALEZUl.js",
  "./assets/plus-OYp_j2wL.js",
  "./assets/ProfilePage-B1LkrUsv.js",
  "./assets/trash-ClXhymRS.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./index.html",
  "./manifest.json",
  "./offline.html"
];

const AUTH_OR_CLOUD_HOSTS = [
  "identitytoolkit.googleapis.com",
  "securetoken.googleapis.com",
  "accounts.google.com",
  "www.googleapis.com",
  "apis.google.com",
  "firebaseinstallations.googleapis.com",
  "firestore.googleapis.com"
];

function resolveUrl(relPath) {
  return new URL(relPath, self.registration.scope).href;
}

function shouldBypass(request, url) {
  if (request.method !== "GET") return true;
  if (url.origin !== self.location.origin) return true;
  if (AUTH_OR_CLOUD_HOSTS.some((h) => url.hostname.includes(h))) return true;
  if (request.headers.has("Authorization")) return true;
  return false;
}

function isApiRequest(url) {
  return url.pathname.includes("/api/");
}

function isStaticAsset(request, url) {
  if (["script", "style", "image", "font"].includes(request.destination)) {
    return true;
  }
  return /\.(js|css|png|jpe?g|svg|webp|ico|woff2?|ttf)$/i.test(url.pathname);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const urls = PRECACHE_ASSETS.map(resolveUrl);
      await Promise.allSettled(
        urls.map((url) => cache.add(new Request(url, { cache: "reload" })))
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && !ACTIVE_CACHES.includes(k))
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
  if (event.data?.type === "CLEAR_CACHES") {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
    );
  }
});

async function handleApiNetworkFirst(request) {
  const cache = await caches.open(API_CACHE);
  try {
    const networkResponse = await fetch(request);
    if (networkResponse && networkResponse.ok) {
      await cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch {
    const cached = await cache.match(request);
    if (cached) {
      const headers = new Headers(cached.headers);
      headers.set("X-NomadPack-Cache", "HIT");
      headers.set("X-NomadPack-Cached-At", String(Date.now()));
      return new Response(cached.body, {
        status: cached.status,
        statusText: cached.statusText,
        headers
      });
    }
    return new Response(
      JSON.stringify({ error: "Offline and no cached API response available." }),
      {
        status: 503,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
}

async function handleStaticCacheFirst(request) {
  const shellCache = await caches.open(SHELL_CACHE);
  const staticCache = await caches.open(STATIC_CACHE);

  const precached = await shellCache.match(request);
  if (precached) return precached;

  const cached = await staticCache.match(request);
  if (cached) return cached;

  const networkResponse = await fetch(request);
  if (networkResponse && networkResponse.ok) {
    await staticCache.put(request, networkResponse.clone());
  }
  return networkResponse;
}

async function handleNavigation(request) {
  try {
    const networkResponse = await fetch(request);
    if (networkResponse && networkResponse.ok) {
      const shellCache = await caches.open(SHELL_CACHE);
      await shellCache.put(resolveUrl("./index.html"), networkResponse.clone());
    }
    return networkResponse;
  } catch {
    const shellCache = await caches.open(SHELL_CACHE);
    const cachedIndex = await shellCache.match(resolveUrl("./index.html"));
    if (cachedIndex) return cachedIndex;

    const offlineFallback = await shellCache.match(resolveUrl("./offline.html"));
    if (offlineFallback) return offlineFallback;

    return new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (shouldBypass(request, url)) return;

  if (isApiRequest(url)) {
    event.respondWith(handleApiNetworkFirst(request));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(request));
    return;
  }

  if (isStaticAsset(request, url)) {
    event.respondWith(handleStaticCacheFirst(request));
  }
});
