import { createContext, useCallback, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { statusLabel } from "../domain/models";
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
  const hasData = Array.isArray(state.data)
    ? state.data.length > 0
    : state.data !== undefined && state.data !== null;
  if (waiting) return "loading";
  if (state.error) return hasData ? "partial" : "error";
  if (Array.isArray(state.data) && state.data.length === 0) return "empty";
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
export function Feedback({
  state,
  skeleton = "list",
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
  const hasData = Array.isArray(state.data)
    ? state.data.length > 0
    : state.data !== undefined && state.data !== null;
  const partial = !!state.error && hasData;

  return (
    <>
      {(state.loading || state.busy) && (
        <div className="aluna-loading" role="status" aria-live="polite" aria-busy={waiting} data-ui-state={uiState}>
          <span>{state.loading ? "Cargando…" : "Procesando…"}</span>
          {state.loading && !hasData && <SkeletonScreen variant={skeleton} />}
          {waiting && slow && (
            <span className="aluna-loading-detail">
              El servidor gratuito de Render puede tardar 50 segundos o más en iniciarse. La solicitud sigue en curso.
            </span>
          )}
        </div>
      )}
      {state.error && (
        <p className="live-error" role="alert" data-ui-state={uiState}>
          <CircleAlert size={18} aria-hidden="true" />
          <span>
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
export function Empty({ items, message = "Todavía no hay registros." }: { items: unknown[] | null; message?: string }) {
  return items?.length === 0 ? (
    <p className="aluna-empty" role="status" aria-live="polite" data-ui-state="empty">{message}</p>
  ) : null;
}

export type SkeletonVariant = "list" | "cards" | "form" | "dashboard";

export function SkeletonScreen({ variant = "list" }: { variant?: SkeletonVariant }) {
  if (variant === "cards") {
    return (
      <div className="aluna-skeleton-screen skeleton-library" aria-hidden="true">
        {[0, 1, 2].map((item) => (
          <div className="skeleton-card compact" key={item}>
            <div className="skeleton-cover" />
            <div className="skeleton-line medium" />
            <div className="skeleton-line short" />
          </div>
        ))}
      </div>
    );
  }
  if (variant === "form") {
    return (
      <div className="aluna-skeleton-screen skeleton-form" aria-hidden="true">
        <div className="skeleton-line skeleton-title" />
        {[0, 1, 2].map((item) => <div className="skeleton-field" key={item} />)}
        <div className="skeleton-line skeleton-action" />
      </div>
    );
  }
  if (variant === "dashboard") {
    return (
      <div className="aluna-skeleton-screen skeleton-grid" aria-hidden="true">
        {[0, 1, 2].map((item) => (
          <div className="skeleton-card compact" key={item}>
            <div className="skeleton-circle" />
            <div>
              <div className="skeleton-line medium" />
              <div className="skeleton-line short" />
            </div>
          </div>
        ))}
        <div className="skeleton-chart" />
      </div>
    );
  }
  return (
    <div className="aluna-skeleton-screen skeleton-list" aria-hidden="true">
      {[0, 1, 2, 3].map((item) => (
        <div className="skeleton-list-row" key={item}>
          <div className="skeleton-circle small" />
          <div className="w-full">
            <div className={`skeleton-line ${item % 2 ? "medium" : "short"}`} />
            <div className="skeleton-line short" />
          </div>
        </div>
      ))}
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

export function useEditorGuard() {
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
    if (element) requestAnimationFrame(() => {
      if (form.current === element) focus();
    });
  }, [focus]);
  function leave(next: () => void) {
    if (form.current && editorValues(form.current) !== initial.current) setPending(() => next);
    else next();
  }
  const dialog = pending && <Confirm busy={false} message="Hay cambios sin guardar. ¿Quieres descartarlos?"
    cancelLabel="Seguir editando" confirmLabel="Descartar cambios"
    onCancel={() => setPending(undefined)}
    onConfirm={() => { setPending(undefined); pending(); }} />;
  return { ref, focus, leave, dialog };
}

export type QuestionnaireExit = (next: () => void) => void;
export const QuestionnaireExitContext = createContext<RefObject<QuestionnaireExit | null> | null>(null);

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
