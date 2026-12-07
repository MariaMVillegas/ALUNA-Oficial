import { formatDate, formatPEN, formatTime } from "../i18n/formats";

export function RegionalFormats() {
  const now = new Date();
  return (
    <section className="regional-formats" aria-label="Formatos regionales">
      <h2>Formatos regionales</h2>
      <dl>
        <div><dt>Fecha</dt><dd>{formatDate(now)}</dd></div>
        <div><dt>Hora</dt><dd>{formatTime(now, 24)} / {formatTime(now, 12)}</dd></div>
        <div><dt>Ejemplo de moneda</dt><dd>{formatPEN(1250.5)}</dd></div>
      </dl>
    </section>
  );
}
