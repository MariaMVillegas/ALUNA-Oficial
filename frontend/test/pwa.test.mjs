import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { stripTypeScriptTypes } from "node:module";
import test from "node:test";

const publicRoot = new URL("../public/", import.meta.url);
const manifest = JSON.parse(await readFile(new URL("manifest.webmanifest", publicRoot), "utf8"));

test("el manifiesto declara una aplicación instalable con iconos adaptativos", async () => {
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.lang, "es-PE");

  for (const [name, size, purpose] of [
    ["aluna-192.png", 192, "any"],
    ["aluna-512.png", 512, "any"],
    ["aluna-maskable-512.png", 512, "maskable"],
  ]) {
    const icon = manifest.icons.find((entry) => entry.src.endsWith(name));
    assert.ok(icon, `${name} está declarado`);
    assert.equal(icon.sizes, `${size}x${size}`);
    assert.equal(icon.type, "image/png");
    assert.equal(icon.purpose, purpose);
    const png = await readFile(new URL(icon.src.slice(1), publicRoot));
    assert.equal(png.toString("hex", 0, 8), "89504e470d0a1a0a");
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
});

test("el worker no intercepta ni conserva peticiones privadas", async () => {
  const workerSource = await readFile(new URL("sw.js", publicRoot), "utf8");
  const listeners = new Map();
  const stored = [];
  const cache = {
    async match() { return undefined; },
    async put(request) { stored.push(request.url); },
    async addAll() {},
    async keys() { return []; },
  };
  const self = {
    location: { origin: "https://aluna.example" },
    clients: { async claim() {} },
    addEventListener(name, callback) { listeners.set(name, callback); },
    skipWaiting() {},
  };
  const context = {
    self,
    caches: { async open() { return cache; }, async keys() { return []; }, async delete() {} },
    fetch: async () => ({
      ok: true,
      type: "basic",
      headers: { has: () => false },
      clone() { return this; },
    }),
    URL,
    Request,
    Promise,
    console,
  };
  vm.runInNewContext(workerSource, context, { filename: fileURLToPath(new URL("sw.js", publicRoot)) });

  const request = (path, init = {}) =>
    new Request(`https://aluna.example${path}`, { method: "GET", ...init });
  const dispatch = async (fetchRequest) => {
    /** @type {Promise<unknown> | undefined} */
    let response;
    listeners.get("fetch")({
      request: fetchRequest,
      respondWith(value) { response = value; },
    });
    if (response) await response;
    return Boolean(response);
  };

  assert.equal(await dispatch(request("/api/evaluations")), false);
  assert.equal(await dispatch(request("/users/private-photo")), false);
  assert.equal(await dispatch(request("/icons/aluna-192.png", { headers: { authorization: "Bearer test" } })), false);
  assert.equal(await dispatch(request("/aluna/hero.png?user=private")), false);
  assert.equal(await dispatch(request("/icons/aluna-192.png")), true);
  assert.deepEqual(stored, ["https://aluna.example/icons/aluna-192.png"]);
});

test("la capa offline explica que no se persisten ni sincronizan datos privados", async () => {
  const offlinePage = await readFile(new URL("../src/pages/offline.astro", import.meta.url), "utf8");
  const workerSource = await readFile(new URL("sw.js", publicRoot), "utf8");
  assert.match(offlinePage, /no se guardan ni se\s+sincronizan/i);
  assert.match(workerSource, /aluna-public-cache/);
  assert.match(workerSource, /REFRESH_PUBLIC_CACHE/);
  assert.doesNotMatch(workerSource, /\/api\/|\/moods|\/evaluations/);
});

test("solo Actualizar solicita la activación y permite recargar al cambiar el controlador", async () => {
  const layout = await readFile(new URL("../src/layouts/Layout.astro", import.meta.url), "utf8");
  const client = await readFile(new URL("../src/scripts/pwa-client.ts", import.meta.url), "utf8");
  const workerSource = await readFile(new URL("sw.js", publicRoot), "utf8");
  const installButton = await readFile(new URL("../src/components/PwaInstallButton.astro", import.meta.url), "utf8");

  assert.match(layout, /id="pwa-update"[^>]*hidden/);
  const controls = new Map(["now", "later", "close"].map(action => [
    "[data-update-" + action + "]", new EventTarget(),
  ]));
  const notice = { hidden: true, querySelector: selector => controls.get(selector) };
  const serviceWorker = new EventTarget();
  const registration = new EventTarget();
  const requests = [];
  let reloads = 0;
  const watch = vm.runInNewContext(stripTypeScriptTypes(
    client.slice(client.indexOf("function watchUpdates"), client.indexOf("if (window.isSecureContext")),
  ) + "\nwatchUpdates", {
    document: { querySelector: selector => selector === "#pwa-update" ? notice : null },
    navigator: { serviceWorker },
    window: { clearTimeout() {}, setTimeout() {}, location: { reload: () => reloads++ } },
  });
  watch(registration);
  assert.equal(notice.hidden, true);
  registration.active = {};
  for (const action of ["later", "close", "now"]) {
    registration.installing = new EventTarget();
    registration.dispatchEvent(new Event("updatefound"));
    registration.waiting = Object.assign(registration.installing, {
      state: "installed", postMessage: message => requests.push(message.type),
    });
    registration.waiting.dispatchEvent(new Event("statechange"));
    assert.equal(notice.hidden, false);
    controls.get("[data-update-" + action + "]").dispatchEvent(new Event("click"));
    assert.equal(notice.hidden, true);
    assert.equal(reloads, 0);
    serviceWorker.dispatchEvent(new Event("controllerchange"));
    assert.equal(reloads, action === "now" ? 1 : 0);
    assert.deepEqual(requests, action === "now" ? ["ACTIVATE_UPDATE"] : []);
  }
  assert.match(client, /serviceWorker\.register\("\/sw\.js"/);
  assert.match(workerSource, /self\.clients\.claim\(\)/);
  assert.match(workerSource, /if \(event\.data\?\.type === "ACTIVATE_UPDATE"\) event\.waitUntil\(self\.skipWaiting\(\)\)/);
  assert.match(installButton, /width: 40px;\s+height: 40px;/);
  assert.match(client, /if \(!deferredInstallPrompt\) \{\s*showInstallNotice\(/);
  assert.match(client, /window\.addEventListener\("appinstalled"/);
  assert.match(client, /window\.addEventListener\("beforeinstallprompt"/);
});
