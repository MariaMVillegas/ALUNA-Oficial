import { useExitGuard } from "./navigation";
import { createContext, useContext, useLayoutEffect, useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { statusLabel } from "../domain/models";
import { SkeletonScreen, type SkeletonVariant } from "./Skeletons";

export type UiState = "ideal" | "empty" | "loading" | "error" | "partial";

type FeedbackState = {
  error?: string;
  notice?: string;
  loading?: boolean;
  busy?: boolean;
  data?: unknown;
};

export function resolveUiState(state: FeedbackState): UiState {
  const waiting = !!state.loading || !!state.busy;
  const hasData = state.data != null;
  if (waiting) return "loading";
  if (state.error) return hasData ? "partial" : "error";
  const items = state.data && typeof state.data === "object" && "items" in state.data
    ? state.data.items : state.data;
  if (Array.isArray(items) && items.length === 0) return "empty";
  return "ideal";
}

export function Panel({
  title,
  heading: Heading = "h2",
  children,
  className = "",
}: {
  title: string;
  heading?: "h1" | "h2";
  children: ReactNode;
  className?: string;
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={`soft-card live-panel ${className}`}>
      <Heading id={headingId} className="font-title text-xl font-bold text-ink">{title}</Heading>
      {children}
    </section>
  );
}
type ReadFailure = {
  label: string;
  message: string;
  retry?: () => unknown;
  partial: boolean;
};
const FailureContext = createContext<((failure: ReadFailure) => () => void) | null>(null);

// Only group reads. Form submissions and their feedback stay local.
export function ReadFeedbackGroup({ children }: { children: ReactNode }) {
  const [failures, setFailures] = useState<ReadFailure[]>([]);
  const register = useCallback((failure: ReadFailure) => {
    setFailures(previous => [...previous, failure]);
    return () => setFailures(previous => previous.filter(item => item !== failure));
  }, []);
  const messages = [...new Set(failures.map(item => item.message))];
  return <>
    {!!messages.length && <div role="alert" className="live-error" data-ui-state={failures.some(item => item.partial) ? "partial" : "error"}>
      <CircleAlert size={18} aria-hidden="true" />
      <div>
        {failures.some(item => item.partial) && <strong>Se muestran los datos disponibles. </strong>}
        {messages.map(message => <div key={message}>
          {failures.filter(item => item.message === message).map(({ label }, index) =>
            <strong key={label}>{index > 0 && ", "}<span>{label}</span></strong>)}
          {" · "}<span>{message}</span>
        </div>)}
      </div>
      {failures.some(item => item.retry) && <button type="button" className="load-retry"
        onClick={() => failures.forEach(item => void item.retry?.())}>Reintentar</button>}
    </div>}
    <FailureContext.Provider value={register}>{children}</FailureContext.Provider>
  </>;
}

export function Feedback({
  state,
  skeleton,
  embedded = false,
  context,
}: {
  state: {
    error?: string;
    notice?: string;
    loading?: boolean;
    busy?: boolean;
    data?: unknown;
    retryable?: boolean;
    reload?: (options?: { feedback?: boolean }) => unknown;
  };
  skeleton?: SkeletonVariant;
  embedded?: boolean;
  context?: string;
}) {
  const [slow, setSlow] = useState(false);
  const waiting = !!state.loading || !!state.busy;
  const uiState = resolveUiState(state);
  useEffect(() => {
    setSlow(false);
    if (!waiting) return;
    const timer = window.setTimeout(() => setSlow(true), 8_000);
    return () => window.clearTimeout(timer);
  }, [waiting]);
  const hasData = state.data != null;
  const partial = !!state.error && hasData;
  const register = useContext(FailureContext);
  const grouped = register && context && state.reload && state.error;
  const reload = useRef(state.reload);
  useLayoutEffect(() => { reload.current = state.reload; });
  useLayoutEffect(() => {
    if (!register || !context || !grouped) return;
    return register({
      label: context, message: grouped, partial,
      retry: state.retryable === false ? undefined : () => reload.current?.(),
    });
  }, [register, context, grouped, partial, state.retryable]);
  const placeholder = state.loading && !hasData && skeleton;
  const refreshing = state.loading && hasData;

  return (
    <>
      {(state.loading || state.busy) && (
        <div className={embedded && !hasData && !slow ? "sr-only" : "aluna-loading"} data-refreshing={refreshing || undefined} role="status" aria-live="polite" aria-busy={waiting} data-ui-state={uiState}>
          <span className={placeholder ? "sr-only" : undefined}>{refreshing ? "Actualizando datos." : state.loading ? "Cargando…" : "Procesando…"}</span>
          {placeholder && <SkeletonScreen variant={placeholder} />}
          {waiting && slow && (
            <span className="aluna-loading-detail">
              El servidor gratuito de Render puede tardar 50 segundos o más en iniciarse. La solicitud sigue en curso.
            </span>
          )}
        </div>
      )}
      {state.error && !grouped && (
        <p className="live-error" role="alert" data-ui-state={uiState}>
          <CircleAlert size={18} aria-hidden="true" />
          <span>
            {context && <strong><span>{context}</span> · </strong>}
            {partial && <strong>Se muestran los datos disponibles. </strong>}
            {state.error}
          </span>
          {state.reload && state.retryable !== false && (
            <button type="button" className="load-retry" onClick={() => void state.reload?.()}>
              Reintentar
            </button>
          )}
        </p>
      )}
      {state.notice && (
        <p className="live-success" role="status">
          <CircleCheck size={18} aria-hidden="true" /> <span>{state.notice}</span>
        </p>
      )}
    </>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="live-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Empty({ items, message = "Todavía no hay registros.", reset, filteredMessage = "No se encontraron resultados." }: {
  items: unknown[] | null;
  message?: string;
  reset?: () => void;
  filteredMessage?: string;
}) {
  if (items?.length !== 0) return null;
  if (!reset) return <p className="aluna-empty" role="status" aria-live="polite" data-ui-state="empty">{message}</p>;
  return (
    <div className="aluna-empty" role="status" aria-live="polite" data-ui-state="empty">
      <span>{filteredMessage}</span>
      <button type="button" className="aluna-link-button" onClick={reset}>Limpiar búsqueda</button>
    </div>
  );
}

export function Pagination({
  page,
  pages,
  total,
  onChange,
}: {
  page: number;
  pages: number;
  total: number;
  onChange: (page: number) => void;
}) {
  if (total <= 0 || pages <= 1) return null;
  return (
    <nav className="live-actions" aria-label="Paginación">
      <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Anterior
      </button>
      <span role="status">Página {page} de {pages} · {total} registros</span>
      <button type="button" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Siguiente
      </button>
    </nav>
  );
}

export function LoadingStatus({ label }: { label: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 8_000);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <p className="aluna-loading" role="status" aria-live="polite">
      {label}
      {slow && (
        <span className="aluna-loading-detail">
          El servidor gratuito de Render puede tardar 50 segundos o más en iniciarse. La solicitud sigue en curso.
        </span>
      )}
    </p>
  );
}
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <span className="aluna-status" data-status={status}><span aria-hidden="true" />{label ?? statusLabel[status] ?? status}</span>;
}
function editorValues(form: HTMLFormElement) {
  const fields = Array.from(new FormData(form), ([name, value]) => [
    name, typeof value === "string" ? value : value.name ? [value.name, value.size, value.lastModified] : null,
  ]);
  return JSON.stringify([fields, form.dataset.editorState]);
}

export function useEditorGuard(autoFocus = true) {
  const form = useRef<HTMLFormElement | null>(null);
  const initial = useRef("");
  const [pending, setPending] = useState<() => void>();
  const focus = useCallback(() => {
    const element = form.current;
    if (!element) return;
    element.querySelector<HTMLElement>("input:not([type=hidden]):enabled, textarea:enabled, select:enabled")
      ?.focus({ preventScroll: true });
    element.scrollIntoView({ block: "start", behavior: "instant" });
  }, []);
  const ref = useCallback((element: HTMLFormElement | null) => {
    form.current = element;
    initial.current = element ? editorValues(element) : "";
    if (element && autoFocus) requestAnimationFrame(() => {
      if (form.current === element) focus();
    });
  }, [focus, autoFocus]);
  function leave(next: () => void) {
    if (form.current && editorValues(form.current) !== initial.current) setPending(() => next);
    else next();
  }
  useExitGuard(() => !!form.current && editorValues(form.current) !== initial.current, leave);
  const dialog = pending && <Confirm busy={false} message="Hay cambios sin guardar. ¿Quieres descartarlos?"
    cancelLabel="Seguir editando" confirmLabel="Descartar cambios"
    onCancel={() => setPending(undefined)}
    onConfirm={() => { setPending(undefined); pending(); }} />;
  return { ref, focus, leave, dialog };
}

export function Confirm({
  message,
  extraAction,
  cancelLabel = "Cancelar",
  confirmLabel = "Confirmar",
  onConfirm,
  onCancel,
  busy,
  error,
}: {
  message: string;
  extraAction?: ReactNode;
  cancelLabel?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy: boolean;
  error?: string;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const source = document.activeElement;
    element.showModal();
    cancel.current?.focus();
    return () => {
      element.close();
      if (source instanceof HTMLElement && source.isConnected) source.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-busy={busy}
      className="live-dialog live-confirm"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <h3 id={titleId}>Confirmar acción</h3>
      <p>{message}</p>
      <Feedback state={{ busy, error }} />
      <div className="live-actions">
        <button
          type="button"
          ref={cancel}
          onClick={onCancel}
          disabled={busy}
          data-feedback-action="cancel"
          data-feedback-message="Acción cancelada."
        >
          {cancelLabel}
        </button>
        <button type="button" onClick={onConfirm} disabled={busy}>
          {confirmLabel}
        </button>
        {extraAction}
      </div>
    </dialog>
  );
}
