import { useState } from "react";
import { Bell } from "lucide-react";
import { feedbackPreferences, saveFeedbackPreferences } from "../application/feedback";
import { authService, dataService } from "../application/services";
import { useLoad, useAction } from "../application/hooks";
import { dateLabel } from "../domain/models";
import { Panel, Field, Feedback, Empty, StatusBadge } from "./ui";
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
  const data = useLoad(() => dataService.list("notifications")),
    action = useAction();
  return (
    <Panel title="Notificaciones">
      <Feedback state={data} />
      <Feedback state={action} />
      <Empty items={data.data} />
      {data.data?.map((n) => (
        <article className="live-row notification-row" key={n.id}>
          <span className="aluna-icon-tile"><Bell size={18} aria-hidden="true" /></span>
          <div><p>{n.message}</p><small>{dateLabel(n.created_at)}</small>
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
    <main className="mx-auto max-w-lg p-8">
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
