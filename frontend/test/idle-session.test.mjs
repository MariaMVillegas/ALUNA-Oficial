import test from "node:test";
import assert from "node:assert/strict";
import { watchIdleSession } from "../src/application/idle-session.ts";

function setup(t, seconds = 1200) {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 1_800_000_000_000 });
  const listeners = new Map();
  const storage = new Map();
  globalThis.window = {
    setTimeout, clearTimeout,
    addEventListener: (name, fn) => listeners.set(name, fn),
    removeEventListener: name => listeners.delete(name),
  };
  globalThis.document = window;
  globalThis.localStorage = {
    getItem: key => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
  };
  const sync = t.mock.fn(async () => {});
  const expired = t.mock.fn();
  const stop = watchIdleSession("test", seconds, sync, expired);
  t.after(() => {
    stop();
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.localStorage;
  });
  return { tick: ms => t.mock.timers.tick(ms), listeners, sync, expired, stop };
}

test("cierra a los 20 minutos sin extender por eventos sintéticos ni cambios de visibilidad", t => {
  const { tick, listeners, expired, sync } = setup(t);
  tick(1_199_999);
  listeners.get("pointermove")({ isTrusted: false });
  listeners.get("visibilitychange")();
  assert.equal(expired.mock.callCount(), 0);
  tick(1);
  assert.equal(expired.mock.callCount(), 1);
  assert.equal(sync.mock.callCount(), 0);
  assert.equal(listeners.size, 0);
});

test("la última interacción prolonga el plazo y se agrupan las actualizaciones", t => {
  const { tick, listeners, expired, sync } = setup(t);
  tick(1_199_000);
  listeners.get("keydown")({ isTrusted: true });
  tick(3000);
  listeners.get("touchstart")({ isTrusted: true });
  assert.equal(sync.mock.callCount(), 1);
  tick(7000);
  assert.deepEqual(sync.mock.calls[1].arguments, ["test", 7]);
  tick(1_192_999);
  assert.equal(expired.mock.callCount(), 0);
  tick(1);
  assert.equal(expired.mock.callCount(), 1);
});

test("al recargar respeta el tiempo restante y la actividad de otra pestaña", t => {
  const { tick, listeners, expired } = setup(t, 5);
  tick(4000);
  listeners.get("storage")({ key: "aluna.activity.test", newValue: String(Date.now() + 1_200_000) });
  tick(1000);
  assert.equal(expired.mock.callCount(), 0);
  tick(1_199_000);
  assert.equal(expired.mock.callCount(), 1);
});

test("volver de suspensión no reactiva una sesión vencida", t => {
  const { listeners, expired, sync } = setup(t, 5);
  t.mock.timers.setTime(Date.now() + 6000);
  listeners.get("click")({ isTrusted: true });
  assert.equal(expired.mock.callCount(), 1);
  assert.equal(sync.mock.callCount(), 0);
});
