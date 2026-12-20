import { useViewState } from "./navigation";
import { SkeletonRows } from "./Skeletons";
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { feedbackPreferences, saveFeedbackPreferences } from "../application/feedback";
import { authService, dataService } from "../application/services";
import { useLoad, useAction } from "../application/hooks";
import { dateLabel } from "../domain/models";
import { wallDate } from "../i18n/formats";
import { Panel, Field, Feedback, Empty, Pagination, StatusBadge } from "./ui";
import { MyAccountPage } from "./MyAccount";

function FeedbackSettings() {
  const [preferences, setPreferences] = useState(feedbackPreferences);
  const change = (key: keyof typeof preferences, checked: boolean) => {
    const next = { ...preferences, [key]: checked };
    setPreferences(next);
    saveFeedbackPreferences(next);
  };
  return <Panel title="Retroalimentación">
    <fieldset className="live-actions">
      <legend className="sr-only">Retroalimentación</legend>
      <label><input type="checkbox" checked={preferences.sound} onChange={(event) => change("sound", event.target.checked)} /> Sonidos de confirmación</label>
      <label><input type="checkbox" checked={preferences.vibration} onChange={(event) => change("vibration", event.target.checked)} /> Vibración en dispositivos compatibles</label>
    </fieldset>
  </Panel>;
}
export function Profile() {
  return <MyAccountPage preferences={<FeedbackSettings />} />;
}
export function Notifications() {
  const [page, setPage] = useViewState("Profile.page", 1);
  const [query, setQuery] = useViewState("Profile.query", "");
  const [search, setSearch] = useViewState("Profile.search", "");
  const [status, setStatus] = useViewState("Profile.status", "");
  const data = useLoad(
    () => dataService.notificationPage({ page, pageSize: 25, q: search, status }),
    [page, search, status],
    true,
  );
  const action = useAction();
  const rows = data.data?.items ?? [];
  useEffect(() => {
    if (query === search) return;
    const timeout = window.setTimeout(() => {
      setPage(1);
      setSearch(query);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [query]);
  useEffect(() => {
    if (data.data && page > data.data.pages) setPage(data.data.page);
  }, [data.data, page]);
  return (
    <Panel title="Notificaciones">
      <Feedback state={action} />
      <div className="live-actions">
        <Field label="Buscar notificación">
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
        </Field>
        <Field label="Estado">
          <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">Todas</option>
            <option value="unread">Sin leer</option>
            <option value="read">Leídas</option>
          </select>
        </Field>
      </div>
      <Feedback state={data} context="Notificaciones" skeleton="notifications" />
      <Empty items={data.data && rows} message="Todavía no tienes notificaciones."
        filteredMessage="No hay notificaciones con estos filtros."
        reset={search || status ? () => { setQuery(""); setSearch(""); setStatus(""); setPage(1); } : undefined} />
      {rows.map((n) => (
        <article className="live-row notification-row" key={n.id}>
          <span className="aluna-icon-tile"><Bell size={18} aria-hidden="true" /></span>
          <div><p>{n.message}</p><small>{wallDate(n.created_at)}</small>
          <StatusBadge status={n.is_read ? "read" : "unread"} label={n.is_read ? "Leída" : "Sin leer"} />
          </div>
          {!n.is_read && (
            <button
              disabled={action.busy}
              onClick={() =>
                void action.run(async () => {
                  await dataService.read(n.id);
                  await data.reload();
                })
              }
            >
              Marcar como leída
            </button>
          )}
        </article>
      ))}
      {data.data && <Pagination page={data.data.page} pages={data.data.pages} total={data.data.total} onChange={setPage} />}
      <button onClick={() => data.reload({ feedback: true })}>Actualizar</button>
    </Panel>
  );
}
export function Audit() {
  const data = useLoad(() => dataService.list("audit"));
  return (
    <Panel title="Auditoría de operaciones">
      <Feedback state={data} />
      <Empty items={data.data} />
      <div className="live-scroll" role="region" aria-label="Tabla del perfil desplazable" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Usuario</th>
              <th>Operación</th>
            </tr>
          </thead>
          <tbody>
            {data.loading && !data.data && <SkeletonRows columns={3} />}
            {data.data?.map((r) => (
              <tr key={r.id}>
                <td>{dateLabel(r.created_at)}</td>
                <td>{r.actor}</td>
                <td>{r.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
export function ResetPassword({
  token,
  done,
}: {
  token: string;
  done: () => void;
}) {
  const action = useAction();
  return (
    <main className="auth-page auth-public auth-completion">
      <Panel title="Restablecer contraseña">
        <Feedback state={action} />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            void action.run(async () => {
              if (d.get("password") !== d.get("confirm"))
                throw Error("Las contraseñas no coinciden.");
              await authService.reset(token, String(d.get("password")));
              done();
            });
          }}
        >
          <Field label="Nueva contraseña">
            <input type="password" name="password" minLength={8} required />
          </Field>
          <Field label="Confirmar contraseña">
            <input type="password" name="confirm" required />
          </Field>
          <button disabled={action.busy}>Guardar contraseña</button>
        </form>
      </Panel>
    </main>
  );
}
