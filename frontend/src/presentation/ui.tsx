import { useEffect, useId, useRef, type ReactNode } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { statusLabel } from "../domain/models";
export function Panel({
  title,
  children,
  className = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`soft-card live-panel ${className}`}>
      <h2 className="font-title text-xl font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}
export function Feedback({
  state,
}: {
  state: { error?: string; notice?: string; loading?: boolean; busy?: boolean };
}) {
  return (
    <>
      {(state.loading || state.busy) && <div className="aluna-loading" role="status">
        <span>Cargando…</span>{state.loading && <div className="aluna-skeleton" aria-hidden="true" />}
      </div>}
      {state.error && (
        <p className="live-error" role="alert">
          <CircleAlert size={18} aria-hidden="true" /> <span>{state.error}</span>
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
    <p className="aluna-empty">{message}</p>
  ) : null;
}
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <span className="aluna-status" data-status={status}><span aria-hidden="true" />{label ?? statusLabel[status] ?? status}</span>;
}
export function Confirm({
  message,
  onConfirm,
  onCancel,
  busy,
  error,
}: {
  message: string;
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
          Cancelar
        </button>
        <button type="button" onClick={onConfirm} disabled={busy}>
          Confirmar
        </button>
      </div>
    </dialog>
  );
}
