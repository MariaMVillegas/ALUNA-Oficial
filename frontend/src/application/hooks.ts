import { useCallback, useEffect, useRef, useState } from "react";
import {
  emitFeedback,
  getFeedbackSource,
  type FeedbackKind,
} from "./feedback";
import { HttpError } from "../infrastructure/http";
import {
  pendingFavoriteChanges,
  queueFavoriteChange,
  synchronizeFavoriteChanges,
} from "../infrastructure/favorite-outbox";
import type { PendingFavorite } from "../infrastructure/favorite-outbox";

type ReloadOptions = { feedback?: boolean };

export function useLoad<T>(
  loader: () => Promise<T>,
  dependencies: unknown[] = [],
  live = false,
) {
  const [data, setData] = useState<T | null>(null),
    [error, setError] = useState(""),
    [retryable, setRetryable] = useState(false),
    [loading, setLoading] = useState(true);
  const version = useRef(0);
  const loadingRequest = useRef(false);
  async function reload(options: ReloadOptions = {}) {
    const n = ++version.current;
    loadingRequest.current = true;
    setLoading(true);
    setError("");
    setRetryable(false);
    const source = options.feedback ? getFeedbackSource() : undefined;
    if (options.feedback)
      emitFeedback("progress", "Actualizando datos.", source);
    try {
      const value = await loader();
      if (n === version.current) {
        setData(value);
        if (options.feedback)
          emitFeedback("success", "Datos actualizados.", source);
      }
    } catch (e) {
      if (n === version.current) {
        const message = (e as Error).message;
        setError(message);
        setRetryable(!(e instanceof HttpError) || e.retryable);
        if (options.feedback) emitFeedback("error", message, source);
      }
    } finally {
      if (n === version.current) {
        loadingRequest.current = false;
        setLoading(false);
      }
    }
  }
  useEffect(() => {
    void reload();
    if (!live) return () => { version.current++; };
    // Refresh in place. An explicit reload (read, filter, moderation) always wins.
    const refresh = async () => {
      if (loadingRequest.current || document.hidden || !navigator.onLine) return;
      loadingRequest.current = true;
      const request = version.current;
      try {
        const value = await loader();
        if (request === version.current) {
          setData(value);
          setError("");
          setRetryable(false);
        }
      } catch (e) {
        if (request === version.current) {
          setError((e as Error).message);
          setRetryable(!(e instanceof HttpError) || e.retryable);
        }
      } finally {
        if (request === version.current) loadingRequest.current = false;
      }
    };
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      version.current++;
      window.clearInterval(timer);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [...dependencies, live]);
  return { data, error, loading, reload, retryable };
}
export function useAction() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const lock = useRef(false);
  async function run(
    work: () => Promise<unknown>,
    message = "Cambios guardados.",
    completionKind: FeedbackKind = "success",
    control?: Element,
  ) {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    const source = control instanceof HTMLElement ? control : getFeedbackSource();
    emitFeedback("progress", "Procesando operación.", source);
    try {
      await work();
      setNotice(message);
      emitFeedback(completionKind, message, source);
      return true;
    } catch (e) {
      const errorMessage = (e as Error).message;
      setError(errorMessage);
      emitFeedback("error", errorMessage, source);
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { busy, error, notice, run };
}

type FavoriteChangeState = { busy: boolean; error: string; notice: string };
type FavoriteMap = Record<string, boolean>;

function mapPendingFavorites(changes: PendingFavorite[]): FavoriteMap {
  return Object.fromEntries(changes.map(({ contentId, favorite }) => [contentId, favorite]));
}

export function useOfflineFavorites(
  accountId: string | undefined,
  saveFavorite: (contentId: string, favorite: boolean) => Promise<unknown>,
  onSynced: () => Promise<unknown>,
) {
  const [favorites, setFavorites] = useState<FavoriteMap>({});
  const [state, setState] = useState<FavoriteChangeState>({ busy: false, error: "", notice: "" });
  const saveRef = useRef(saveFavorite);
  const refreshRef = useRef(onSynced);
  const syncFlight = useRef<Promise<{ success: boolean; count: number }> | null>(null);

  useEffect(() => { saveRef.current = saveFavorite; }, [saveFavorite]);
  useEffect(() => { refreshRef.current = onSynced; }, [onSynced]);

  const synchronize = useCallback(async (): Promise<number> => {
    if (!accountId || !navigator.onLine) return 0;
    if (syncFlight.current) {
      const current = await syncFlight.current;
      if (!current.success) return 0;
      const pending = await pendingFavoriteChanges(accountId);
      if (pending.length && navigator.onLine) return synchronize();
      return current.count;
    }

    const flight = (async () => {
      setState((previous) => ({ ...previous, busy: true, error: "" }));
      try {
        const changes = await pendingFavoriteChanges(accountId);
        if (!changes.length) {
          setFavorites({});
          return { success: true, count: 0 };
        }
        const count = await synchronizeFavoriteChanges(
          accountId,
          (contentId, favorite) => saveRef.current(contentId, favorite),
        );
        const remaining = await pendingFavoriteChanges(accountId);
        setFavorites(mapPendingFavorites(remaining));
        if (count > 0) await refreshRef.current();
        setState({
          busy: false,
          error: "",
          notice: remaining.length
            ? "Hay cambios de favoritos pendientes; se conservaron en este dispositivo."
            : count > 0 ? "Favoritos sincronizados." : "",
        });
        return { success: true, count };
      } catch {
        try {
          const remaining = await pendingFavoriteChanges(accountId);
          setFavorites(mapPendingFavorites(remaining));
          setState({
            busy: false,
            error: "",
            notice: remaining.length
              ? "No se pudo conectar. Los favoritos pendientes siguen guardados en este dispositivo."
              : "No se pudieron comprobar los favoritos guardados localmente.",
          });
        } catch {
          setState({
            busy: false,
            error: "No se pudo leer el almacenamiento local de favoritos.",
            notice: "",
          });
        }
        return { success: false, count: 0 };
      } finally {
        setState((previous) => ({ ...previous, busy: false }));
      }
    })();

    syncFlight.current = flight;
    try {
      return (await flight).count;
    } finally {
      if (syncFlight.current === flight) syncFlight.current = null;
    }
  }, [accountId]);

  useEffect(() => {
    let active = true;
    setFavorites({});
    setState({ busy: false, error: "", notice: "" });

    const restoreAndSync = async () => {
      if (!accountId) return;
      try {
        const pending = await pendingFavoriteChanges(accountId);
        if (!active) return;
        setFavorites(mapPendingFavorites(pending));
        if (pending.length && navigator.onLine) await synchronize();
      } catch {
        if (active) {
          setState({
            busy: false,
            error: "No se pudieron recuperar los favoritos pendientes de esta cuenta.",
            notice: "",
          });
        }
      }
    };
    const reconnect = () => { void synchronize(); };

    void restoreAndSync();
    window.addEventListener("online", reconnect);
    return () => {
      active = false;
      window.removeEventListener("online", reconnect);
    };
  }, [accountId, synchronize]);

  const toggle = useCallback(async (contentId: string, currentFavorite: boolean) => {
    if (!accountId) {
      setState({ busy: false, error: "Inicia sesión para guardar favoritos.", notice: "" });
      return;
    }
    const favorite = !currentFavorite;
    setState({ busy: true, error: "", notice: "" });
    try {
      await queueFavoriteChange(accountId, contentId, favorite);
      setFavorites((previous) => ({ ...previous, [contentId]: favorite }));
      if (!navigator.onLine) {
        setState({
          busy: false,
          error: "",
          notice: "Favorito guardado en este dispositivo; se sincronizará al recuperar conexión.",
        });
        return;
      }
      await synchronize();
    } catch {
      setState({
        busy: false,
        error: "No se pudo guardar el favorito localmente. No se envió al servidor.",
        notice: "",
      });
    }
  }, [accountId, synchronize]);

  return { favorites, state, toggle, synchronize };
}
