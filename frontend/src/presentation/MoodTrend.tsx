import type { Row } from "../domain/models";
import { formatDate, parseDateTime } from "../i18n/formats";

export const moodLabels = ["Muy mal", "Mal", "Regular", "Bien", "Muy bien"];

export function MoodTrend({ rows }: { rows: Row[] }) {
  const records = rows
    .filter((row) => Number.isInteger(Number(row.mood)) && row.mood >= 1 && row.mood <= 5)
    .map((row) => ({ id: row.id, mood: Number(row.mood), date: parseDateTime(row.created_at) }))
    .filter(({ date }) => Number.isFinite(date.getTime()))
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(-7);
  if (!records.length) return <p className="aluna-empty">Registra tu estado de ánimo para ver tu evolución.</p>;
  const points = records.map(({ mood }, index) => ({
    x: records.length === 1 ? 200 : 18 + 364 * index / (records.length - 1),
    y: 138 - 29 * (mood - 1),
  }));
  return (
    <figure className="aluna-trend">
      <svg viewBox="0 0 400 156" aria-hidden="true">
        {[22, 51, 80, 109, 138].map((y) => <line key={y} x1="8" x2="392" y1={y} y2={y} />)}
        <polyline points={points.map(({ x, y }) => `${x},${y}`).join(" ")} />
        {points.map(({ x, y }, index) => <circle key={records[index].id} cx={x} cy={y} r="5" />)}
      </svg>
      <figcaption>Últimos registros de ánimo</figcaption>
      <ul className="aluna-trend-labels">
        {records.map(({ mood, date, id }) => <li key={id}><time dateTime={date.toISOString()}>{formatDate(date).slice(0, 5)}</time><strong>{moodLabels[mood - 1]}</strong></li>)}
      </ul>
    </figure>
  );
}
