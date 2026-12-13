const status = document.querySelector<HTMLElement>("#pwa-status");
const message = status?.querySelector<HTMLElement>("[data-pwa-message]");
const updateButton = document.querySelector<HTMLButtonElement>("#pwa-update");
const installButton = document.querySelector<HTMLButtonElement>("#pwa-install");

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferredInstallPrompt: InstallPromptEvent | undefined;

function showStatus(text: string, offerUpdate = false) {
  if (!status || !message) return;
  message.textContent = text;
  status.hidden = !text;
  if (updateButton) updateButton.hidden = !offerUpdate;
}

function refreshPublicCache() {
  navigator.serviceWorker?.controller?.postMessage({ type: "REFRESH_PUBLIC_CACHE" });
}

function isInstalled() {
  return window.matchMedia("(display-mode: standalone)").matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

if (installButton) {
  installButton.hidden = isInstalled();
  installButton.addEventListener("click", async () => {
    if (!deferredInstallPrompt) {
      showStatus("Abre el menú de tu navegador y elige «Instalar ALUNA» o «Añadir a pantalla de inicio».");
      return;
    }
    try {
      await deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = undefined;
      if (installButton) installButton.hidden = true;
      showStatus(choice.outcome === "accepted" ? "ALUNA se está instalando." : "");
    } catch (error) {
      console.error("No se pudo iniciar la instalación de ALUNA.", error);
      showStatus("No se pudo iniciar la instalación. Usa las opciones de instalación del navegador.");
    }
  });
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event as InstallPromptEvent;
  if (installButton && !isInstalled()) installButton.hidden = false;
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = undefined;
  if (installButton) installButton.hidden = true;
  showStatus("ALUNA quedó instalada en este dispositivo.");
});

window.addEventListener("offline", () => {
  showStatus("Sin conexión. Las acciones de tu cuenta no se guardan para sincronizarlas después.");
});

window.addEventListener("online", () => {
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
  window.setTimeout(() => {
    if (navigator.onLine) showStatus("");
  }, 5000);
});

if (navigator.onLine === false) {
  showStatus("Sin conexión. Las acciones de tu cuenta no se guardan para sincronizarlas después.");
}

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloadingForUpdate = false;
  let registration: ServiceWorkerRegistration | undefined;

  const offerWaitingUpdate = () => {
    if (!registration?.waiting) return;
    showStatus("Hay una actualización de ALUNA lista para instalar.", true);
  };

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloadingForUpdate) return;
    reloadingForUpdate = true;
    window.location.reload();
  });

  updateButton?.addEventListener("click", () => {
    registration?.waiting?.postMessage({ type: "SKIP_WAITING" });
  });

  const watchWorker = (activeRegistration: ServiceWorkerRegistration, worker: ServiceWorker | null) => {
    worker?.addEventListener("statechange", () => {
      if (worker.state === "installed") offerWaitingUpdate();
      if (worker.state === "redundant" && !activeRegistration.active) {
        showStatus("No se pudo preparar el acceso sin conexión en este navegador.");
      }
    });
  };

  navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" })
    .then((activeRegistration) => {
      registration = activeRegistration;
      offerWaitingUpdate();
      watchWorker(activeRegistration, activeRegistration.installing);
      activeRegistration.addEventListener("updatefound", () => {
        watchWorker(activeRegistration, activeRegistration.installing);
      });
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && navigator.onLine) {
          void activeRegistration.update().catch((error: unknown) => {
            console.error("No se pudo comprobar si hay una actualización de ALUNA.", error);
          });
        }
      });
      if (navigator.onLine) refreshPublicCache();
    })
    .catch((error: unknown) => {
      console.error("No se pudo registrar el modo sin conexión de ALUNA.", error);
      showStatus("No se pudo preparar el acceso sin conexión en este navegador.");
    });

} else if (import.meta.env.PROD && !("serviceWorker" in navigator)) {
  showStatus("Este navegador no permite preparar el modo sin conexión de ALUNA.");
}
