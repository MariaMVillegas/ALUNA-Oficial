const VERSION = "aluna-pwa-v5";
const SHELL_CACHE = `${VERSION}-shell`;
const ASSET_CACHE = `${VERSION}-assets`;
const SHELL_URLS = [
  "/",
  "/offline/",
  "/manifest.webmanifest",
  "/icons/aluna-192.png",
  "/icons/aluna-512.png",
  "/icons/aluna-maskable-512.png",
];
const shellAssets = new Set();

function cacheablePublicAsset(url, request) {
  if (
    url.origin !== self.location.origin ||
    url.search ||
    request.method !== "GET" ||
    request.headers.has("authorization") ||
    request.headers.has("range")
  ) return false;

  return url.pathname.startsWith("/_astro/") ||
    url.pathname.startsWith("/aluna/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest";
}

async function storePublicAsset(request, response) {
  if (!response.ok || response.type !== "basic" || response.headers.has("set-cookie")) return;
  const cache = await caches.open(ASSET_CACHE);
  await cache.put(request, response.clone());
}

async function refreshPublicAssets() {
  const cache = await caches.open(ASSET_CACHE);
  const requests = await cache.keys();
  await Promise.all(requests.map(async (request) => {
    const url = new URL(request.url);
    if (!cacheablePublicAsset(url, request)) return;
    try {
      const response = await fetch(new Request(request, { cache: "reload", credentials: "omit" }));
      await storePublicAsset(request, response);
    } catch (error) {
      console.warn("No se pudo actualizar un recurso público de ALUNA.", error);
    }
  }));
}

async function cachePublicAsset(path) {
  const url = new URL(path, self.location.origin);
  const request = new Request(url.href, { credentials: "omit" });
  if (!cacheablePublicAsset(url, request) || shellAssets.has(url.href)) return;
  shellAssets.add(url.href);
  try {
    const response = await fetch(request);
    await storePublicAsset(request, response);
    if (response.ok && response.headers.get("content-type")?.includes("text/css")) {
      const css = await response.clone().text();
      const dependencies = [...css.matchAll(/url\((?:["']?)([^)"']+)/g)]
        .map((match) => match[1].trim())
        .filter((dependency) => dependency.startsWith("/"));
      await Promise.all(dependencies.map(cachePublicAsset));
    }
  } catch (error) {
    console.warn("No se pudo guardar un recurso público de ALUNA.", error);
  }
}

async function precacheShellAssets() {
  const shell = await caches.open(SHELL_CACHE);
  const pages = await Promise.all([shell.match("/"), shell.match("/offline/")]);
  const assets = new Set();
  for (const page of pages) {
    if (!page) continue;
    const html = await page.text();
    for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/gi)) {
      const url = new URL(match[1], self.location.origin);
      if (cacheablePublicAsset(url, new Request(url.href))) assets.add(url.href);
    }
  }
  await Promise.all([...assets].map(cachePublicAsset));
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);
    await shell.addAll(SHELL_URLS);
    // A host without a static 500 page must still be able to install the offline shell.
    await shell.add("/500.html").catch(() => undefined);
    await precacheShellAssets();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith("aluna-pwa-") && name !== SHELL_CACHE && name !== ASSET_CACHE)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "ACTIVATE_UPDATE") event.waitUntil(self.skipWaiting());
  if (event.data?.type === "REFRESH_PUBLIC_CACHE") event.waitUntil(refreshPublicAssets());
});

self.addEventListener("sync", (event) => {
  if (event.tag === "aluna-public-cache") event.waitUntil(refreshPublicAssets());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("authorization")) return;
  const url = new URL(request.url);

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.status >= 500 && url.origin === self.location.origin) {
          const shell = await caches.open(SHELL_CACHE);
          const page = await shell.match("/500.html");
          if (page) return new Response(page.body, {
            status: response.status,
            headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
          });
        }
        if (url.pathname === "/" && !url.search && response.ok) {
          const cache = await caches.open(SHELL_CACHE);
          await cache.put("/", response.clone());
        }
        return response;
      } catch {
        const shell = await caches.open(SHELL_CACHE);
        return await shell.match("/offline/") || Response.error();
      }
    })());
    return;
  }

  if (!cacheablePublicAsset(url, request)) return;
  event.respondWith((async () => {
    const cache = await caches.open(ASSET_CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    await storePublicAsset(request, response);
    return response;
  })());
});
