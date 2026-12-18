const timeout = 20 * 60_000;
const syncInterval = 10_000;
const events = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "touchmove", "input", "click"];

// Only human interaction extends the deadline. Polling, visibility and focus do not.
export function watchIdleSession(
  sessionId: string,
  remainingSeconds: number,
  sync: (sessionId: string, ageSeconds: number) => Promise<unknown>,
  expire: () => void,
) {
  const key = "aluna.activity." + sessionId;
  let deadline = Date.now() + remainingSeconds * 1000;
  let lastActivity = 0;
  let lastSync = 0;
  let timer: number;
  let pending: number | undefined;
  let stopped = false;

  function check() {
    if (stopped) return false;
    if (Date.now() < deadline) return true;
    // A suspended tab can resume before its queued storage event arrives.
    try {
      const shared = Number(localStorage.getItem(key));
      if (shared > Date.now() && shared <= Date.now() + timeout) {
        deadline = shared;
        return true;
      }
      localStorage.removeItem(key);
    } catch { /* Local timers also work without storage. */ }
    stop();
    expire();
    return false;
  }

  function schedule() {
    window.clearTimeout(timer);
    if (check()) timer = window.setTimeout(schedule, deadline - Date.now());
  }

  function flush() {
    window.clearTimeout(pending);
    pending = undefined;
    if (!check() || !lastActivity) return;
    const age = Math.floor((Date.now() - lastActivity) / 1000);
    if (age >= timeout / 1000) return;
    lastSync = Date.now();
    share();
    lastActivity = 0;
    // An expired server session generates the same 401 event as other requests.
    void sync(sessionId, age).catch(() => {});
  }

  function interact(event: Event) {
    if (!event.isTrusted || !check()) return;
    const now = Date.now();
    lastActivity = now;
    deadline = now + timeout;
    if (now - lastSync >= syncInterval) flush();
    else if (pending === undefined) pending = window.setTimeout(flush, syncInterval - (now - lastSync));
  }

  function share() {
    try { localStorage.setItem(key, String(deadline)); } catch { /* Storage disabled. */ }
  }

  function receive(event: StorageEvent) {
    if (event.key !== key) return;
    const next = Number(event.newValue);
    if (next > deadline && next <= Date.now() + timeout) deadline = next;
  }

  function visibility() {
    schedule();
    if (document.hidden) flush();
  }

  function stop() {
    stopped = true;
    window.clearTimeout(timer);
    window.clearTimeout(pending);
    for (const name of events) window.removeEventListener(name, interact, true);
    document.removeEventListener("visibilitychange", visibility);
    window.removeEventListener("pageshow", schedule);
    window.removeEventListener("storage", receive);
  }

  for (const name of events) window.addEventListener(name, interact, { capture: true, passive: true });
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("pageshow", schedule);
  window.addEventListener("storage", receive);
  schedule();
  return stop;
}
