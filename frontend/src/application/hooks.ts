import { useEffect, useRef, useState } from "react";
import {
  emitFeedback,
  getFeedbackSource,
  type FeedbackKind,
} from "./feedback";
import { HttpError } from "../infrastructure/http";

type ReloadOptions = { feedback?: boolean };

export function useLoad<T>(
  loader: () => Promise<T>,
  dependencies: unknown[] = [],
) {
  const [data, setData] = useState<T | null>(null),
    [error, setError] = useState(""),
    [retryable, setRetryable] = useState(false),
    [loading, setLoading] = useState(true);
  const version = useRef(0);
  async function reload(options: ReloadOptions = {}) {
    const n = ++version.current;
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
      if (n === version.current) setLoading(false);
    }
  }
  useEffect(() => {
    void reload();
    return () => {
      version.current++;
    };
  }, dependencies);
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
