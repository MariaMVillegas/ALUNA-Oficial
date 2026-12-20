import { createContext, useContext, useLayoutEffect, useRef, useState, useSyncExternalStore, type SetStateAction } from "react";
import { ArrowLeft } from "lucide-react";

type Entry = {
  page: string; query: string; group: number; detail?: string;
  fields: Map<string, unknown>; y: number;
};
type Guard = { dirty: (target?: Entry) => boolean; leave: (next: () => void) => void };

// The browser gets only a random namespace and a cursor. The session owns all
// identifiers and filters. Never serialize private routes or form values.
export class Trail {
  private scope = "";
  private entries: Entry[] = [];
  private index = 0;
  private group = 0;
  private listeners = new Set<() => void>();
  readonly guards = new Set<Guard>();
  private approved?: number;
  private restoring = false;
  private resume?: () => void;
  private active = false;
  private stopScroll?: () => void;
  constructor(page: string) { this.reset(page); }
  reset(page: string) {
    this.scope = Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
    this.index = 0;
    this.approved = undefined;
    this.resume = undefined;
    this.restoring = false;
    this.entries = [{ page, query: "", group: 0, fields: new Map(), y: 0 }];
  }
  current = () => this.entries[this.index];
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  };
  get canBack() { return this.index > 0; }
  previousField(name: string) { return this.entries[this.index - 1]?.fields.get(name); }
  private marker() { return { aluna: this.scope, position: this.index }; }
  private notify() { this.listeners.forEach(fn => fn()); }
  private restore(y: number) {
    this.stopScroll?.();
    // Loaded lists can be shorter than their saved position until data arrives.
    let frame = 0;
    const observer = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(scroll); });
    const stop = () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      for (const event of ["wheel","touchstart","pointerdown","keydown"]) window.removeEventListener(event, stop);
    };
    function scroll() {
      window.scrollTo({ top: y, behavior: "instant" });
      if (Math.abs(window.scrollY - y) < 2) stop();
    }
    this.stopScroll = stop;
    for (const event of ["wheel","touchstart","pointerdown","keydown"]) window.addEventListener(event, stop);
    frame = requestAnimationFrame(() => {
      document.querySelector<HTMLElement>("main.workspace")?.focus({ preventScroll: true });
      observer.observe(document.body);
      scroll();
    });
  }
  private guard(target?: Entry) { return [...this.guards].reverse().find(g => g.dirty(target)); }
  leave = (next: () => void) => {
    const guard = this.guard();
    if (guard) guard.leave(next);
    else next();
  };
  private travel(target: number) {
    if (!this.active || target === this.index) return;
    if (this.restoring) { this.resume = () => this.travel(target); return; }
    this.approved = target;
    history.go(target - this.index);
  }
  list = () => {
    let target = this.index;
    while (target && this.entries[target - 1].group === this.current().group) target--;
    this.travel(target);
  };
  back = () => { if (this.canBack) this.leave(() => this.travel(this.index - 1)); };
  private pop = (event: PopStateEvent) => {
    const target = event.state?.position;
    if (event.state?.aluna !== this.scope || !this.entries[target]) {
      // A previous session cannot restore its views in this workspace.
      return;
    }
    if (this.restoring && target === this.index) {
      this.restoring = false;
      const resume = this.resume;
      this.resume = undefined;
      resume?.();
      return;
    }
    if (target === this.index) return;
    const guard = this.guard(this.entries[target]);
    if (this.approved !== target && guard) {
      // popstate is not cancellable. Restore the cursor while the dialog is open.
      this.restoring = true;
      history.go(this.index - target);
      guard.leave(() => this.travel(target));
      return;
    }
    this.approved = undefined;
    this.current().y = window.scrollY;
    this.index = target;
    this.notify();
    this.restore(this.current().y);
  };
  attach = () => {
    this.active = true;
    const old = history.scrollRestoration;
    history.scrollRestoration = "manual";
    history.replaceState(this.marker(), "");
    window.addEventListener("popstate", this.pop);
    return () => {
      this.active = false;
      this.stopScroll?.();
      history.scrollRestoration = old;
      window.removeEventListener("popstate", this.pop);
    };
  };
  private push(entry: Entry, inline = false) {
    if (!this.active) return;
    this.stopScroll?.();
    this.current().y = window.scrollY;
    this.entries.splice(++this.index, Infinity, entry);
    history.pushState(this.marker(), "");
    this.notify();
    if (!inline) this.restore(0);
  }
  go = (page: string, query = "") => {
    const current = this.current();
    if (current.page === page && current.query === query && !current.detail) return;
    this.push({ page, query, group: ++this.group, fields: new Map(), y: 0 });
  };
  field(name: string, value: unknown, detail: boolean | "inline" | "tab") {
    const entry = this.current();
    if (entry.fields.has(name) && Object.is(entry.fields.get(name), value)) return;
    if (detail && !value && entry.detail === name && this.canBack) {
      this.travel(this.index - 1);
      return;
    }
    if (detail && value && (entry.detail !== name || detail === "tab")) {
      this.push({ ...entry, fields: new Map(entry.fields).set(name, value), detail: name, y: 0 }, detail === "inline");
      return;
    }
    entry.fields.set(name, value);
    this.notify();
  }
}

export const Navigation = createContext<Trail | null>(null);
const noop = () => () => {};
export function useViewState<T>(name: string, initial: T, detail: boolean | "inline" | "tab" = false) {
  const nav = useContext(Navigation);
  const [fallback, setFallback] = useState(initial);
  const group = nav?.current().group;
  const read = () => {
    const values = nav?.current().fields;
    return values?.has(name) ? values.get(name) as T : fallback;
  };
  const value = useSyncExternalStore(nav?.subscribe ?? noop, read, read);
  function update(next: SetStateAction<T>) {
    if (!nav) return setFallback(next);
    if (nav.current().group !== group) return;
    nav.field(name, typeof next === "function" ? (next as (v:T) => T)(read()) : next, detail);
  }
  return [value, update] as const;
}

export function confirmDiscard() {
  return window.confirm(document.documentElement.lang.startsWith("qu")
    ? "Mana waqaychasqa hukchaykuna kan. ¿Pichayta munankichu?"
    : "Hay cambios sin guardar. ¿Quieres descartarlos?");
}

export function useExitGuard(dirty: (target?: Entry) => boolean, leave?: Guard["leave"]) {
  const nav = useContext(Navigation);
  useLayoutEffect(() => {
    const guard = { dirty, leave: leave ?? ((next: () => void) => {
      if (confirmDiscard()) next();
    }) };
    nav?.guards.add(guard);
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty()) { e.preventDefault(); e.returnValue = true; }
    };
    window.addEventListener("beforeunload", warn);
    return () => { nav?.guards.delete(guard); window.removeEventListener("beforeunload", warn); };
  });
}

export function useFormChanges() {
  const dirty = useRef(false);
  useExitGuard(() => dirty.current);
  return {
    onChange: () => { dirty.current = true; },
    saved: () => { dirty.current = false; },
    leave: (next: () => void) => {
      if (!dirty.current || confirmDiscard()) { dirty.current = false; next(); }
    },
  };
}

export function Back({ label = "Volver", onClick, disabled }: { label?: string; onClick?: () => void; disabled?: boolean }) {
  const nav = useContext(Navigation);
  if (!onClick && !nav?.canBack) return null;
  return <button type="button" disabled={disabled} className="btn-secondary mb-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 font-bold text-primary-deep hover:bg-lavender" onClick={onClick ?? nav?.back}>
    <ArrowLeft size={17} aria-hidden="true"/>{label}
  </button>;
}
