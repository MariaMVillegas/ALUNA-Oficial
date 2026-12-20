export {};

const status = document.querySelector<HTMLElement>("#pwa-status");
const message = status?.querySelector<HTMLElement>("[data-pwa-message]");
const closeStatus = status?.querySelector<HTMLButtonElement>("button");
const indicator = document.querySelector<HTMLButtonElement>("#offline-indicator");
const dismissKey = "aluna:offline-notice-dismissed";
let offline = false;
let recoveryTimer = 0;
let dismissed = false;
try { dismissed = sessionStorage.getItem(dismissKey) === "1"; } catch { /* Memory only. */ }

function rememberDismissal(value: boolean) {
  dismissed = value;
  try {
    if (value) sessionStorage.setItem(dismissKey, "1");
    else sessionStorage.removeItem(dismissKey);
  } catch { /* Storage may be unavailable in private browsing. */ }
}

function showOffline() {
  window.clearTimeout(recoveryTimer);
  offline = true;
  if (indicator) indicator.hidden = !dismissed;
  showStatus(dismissed ? "" : "Sin conexión. Las acciones de tu cuenta no se guardan para sincronizarlas después.");
}

closeStatus?.addEventListener("click", () => {
  if (offline && indicator) {
    rememberDismissal(true);
    showOffline();
    indicator.focus({ preventScroll: true });
  } else showStatus("");
});
indicator?.addEventListener("click", () => {
  rememberDismissal(false);
  showOffline();
  closeStatus?.focus({ preventScroll: true });
});
const installButton = document.querySelector<HTMLButtonElement>("#pwa-install");
const installNotice = document.querySelector<HTMLElement>("#pwa-install-notice");
const installNoticeMessage = installNotice?.querySelector<HTMLElement>("[data-pwa-install-notice]");
const closeInstallNotice = installNotice?.querySelector<HTMLButtonElement>("button");

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferredInstallPrompt: InstallPromptEvent | undefined;
let installNoticeTimer = 0;

function showStatus(text: string) {
  if (!status || !message) return;
  message.textContent = text;
  status.hidden = !text;
}

function refreshPublicCache() {
  navigator.serviceWorker?.controller?.postMessage({ type: "REFRESH_PUBLIC_CACHE" });
}

function isInstalled() {
  return window.matchMedia("(display-mode: standalone)").matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function showInstallNotice(text: string) {
  if (!installNotice || !installNoticeMessage) return;
  window.clearTimeout(installNoticeTimer);
  installNoticeMessage.textContent = text;
  installNotice.hidden = false;
  installNoticeTimer = window.setTimeout(() => {
    installNotice.hidden = true;
  }, 5000);
}

function hideInstallNotice() {
  window.clearTimeout(installNoticeTimer);
  if (installNotice) {
    installNotice.hidden = true;
    installNotice.style.bottom = "";
  }
}

closeInstallNotice?.addEventListener("click", hideInstallNotice);

if (installButton) {
  installButton.hidden = isInstalled();
  installButton.addEventListener("click", async () => {
    installButton.classList.add("pwa-install--interacting");
    if (isInstalled()) {
      installButton.hidden = true;
      return;
    }
    if (!deferredInstallPrompt) {
      showInstallNotice("Usa el menú del navegador y selecciona «Instalar» o «Añadir a pantalla de inicio».");
      return;
    }
    const prompt = deferredInstallPrompt;
    deferredInstallPrompt = undefined;
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch (error) {
      console.error("No se pudo iniciar la instalación de ALUNA.", error);
    }
  });
  installButton.addEventListener("blur", () => installButton.classList.remove("pwa-install--interacting"));
  installButton.addEventListener("pointerleave", () => installButton.classList.remove("pwa-install--interacting"));
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event as InstallPromptEvent;
  if (installButton && !isInstalled()) installButton.hidden = false;
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = undefined;
  if (installButton) installButton.hidden = true;
  hideInstallNotice();
});

const standaloneMode = window.matchMedia("(display-mode: standalone)");
standaloneMode.addEventListener("change", () => {
  if (!installButton) return;
  installButton.hidden = isInstalled();
  if (installButton.hidden) hideInstallNotice();
});

window.addEventListener("offline", showOffline);

window.addEventListener("online", () => {
  offline = false;
  rememberDismissal(false);
  if (indicator) indicator.hidden = true;
  window.clearTimeout(recoveryTimer);
  showStatus("Conexión recuperada. Actualizando recursos públicos guardados.");
  void (async () => {
    try {
      const registration = await navigator.serviceWorker?.ready;
      const withBackgroundSync = registration as (ServiceWorkerRegistration & {
        sync?: { register: (tag: string) => Promise<void> };
      }) | undefined;
      if (withBackgroundSync?.sync) {
        await withBackgroundSync.sync.register("aluna-public-cache");
      } else {
        refreshPublicCache();
      }
    } catch (error) {
      console.error("No se pudo programar la actualización de recursos públicos.", error);
      refreshPublicCache();
    }
  })();
  recoveryTimer = window.setTimeout(() => {
    if (navigator.onLine) showStatus("");
  }, 5000);
});

if (navigator.onLine === false) showOffline();
else rememberDismissal(false);

function watchUpdates(registration: ServiceWorkerRegistration) {
  const notice = document.querySelector<HTMLElement>("#pwa-update");
  if (!notice) return;
  let offered: ServiceWorker | undefined;
  let activating = false;
  let timer = 0;
  function hide() {
    window.clearTimeout(timer);
    notice!.hidden = true;
  }
  function show() {
    if (!offered || registration.waiting !== offered || activating) return;
    notice!.hidden = false;
    timer = window.setTimeout(() => {
      if (!notice!.contains(document.activeElement)) hide();
    }, 30000);
  }
  function offer() {
    const worker = registration.waiting;
    if (!worker || !registration.active || worker === offered) return;
    hide();
    offered = worker;
    show();
  }
  function trackInstallation() {
    const worker = registration.installing;
    worker?.addEventListener("statechange", () => {
      if (worker.state === "installed") offer();
    });
  }
  notice.querySelector("[data-update-close]")?.addEventListener("click", hide);
  notice.querySelector("[data-update-later]")?.addEventListener("click", () => {
    hide();
    timer = window.setTimeout(show, 15 * 60 * 1000);
  });
  notice.querySelector("[data-update-now]")?.addEventListener("click", () => {
    hide();
    if (!offered || offered !== registration.waiting) return;
    activating = true;
    offered.postMessage({ type: "ACTIVATE_UPDATE" });
  });
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    hide();
    if (activating) window.location.reload();
  });
  registration.addEventListener("updatefound", trackInstallation);
  trackInstallation();
  offer();
}

if (window.isSecureContext && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" })
    .then((registration) => {
      watchUpdates(registration);
      if (navigator.onLine) refreshPublicCache();
    })
    .catch((error: unknown) => {
      console.error("No se pudo registrar el modo sin conexión de ALUNA.", error);
      if (!offline) showStatus("No se pudo preparar el acceso sin conexión en este navegador.");
    });

} else if (!window.isSecureContext || !("serviceWorker" in navigator)) {
  console.warn("La instalación PWA requiere HTTPS y compatibilidad con Service Worker.");
}
