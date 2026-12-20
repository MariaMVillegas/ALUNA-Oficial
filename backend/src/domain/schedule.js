import { z } from "zod";

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const date = z.string().date();
const minutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
const interval = z.object({ start: clock, end: clock });
const shift = interval.extend({
  day: z.number().int().min(0).max(6),
  breaks: z.array(interval).max(12).default([]),
});
const fail = (ctx, message) => ctx.addIssue({ code: "custom", message });
export const schedule = z.object({
  days: z.array(shift).max(7),
  duration: z.number().int().min(5).max(720).default(60),
  absences: z.array(z.object({ from: date, to: date })).max(100).default([]),
  modality: z.enum(["Videollamada", "Presencial"]),
  location: z.string().trim().max(500).default(""),
}).superRefine((rule, ctx) => {
  if (new Set(rule.days.map(d => d.day)).size !== rule.days.length)
    fail(ctx, "Cada día debe aparecer una sola vez.");
  for (const d of rule.days) {
    if (d.start >= d.end) return fail(ctx, "La hora final debe ser posterior al inicio.");
    let cursor = d.start;
    let fits = false;
    for (const b of [...d.breaks].sort((a,b) => a.start.localeCompare(b.start))) {
      if (b.start < cursor || b.start >= b.end || b.end > d.end)
        return fail(ctx, "Los descansos deben estar dentro de la jornada y no superponerse.");
      fits ||= minutes(b.start) - minutes(cursor) >= rule.duration;
      cursor = b.end;
    }
    if (!fits && minutes(d.end) - minutes(cursor) < rule.duration)
      return fail(ctx, "Debe caber al menos una cita completa por jornada.");
  }
  if (rule.absences.some(a => a.from > a.to)) fail(ctx, "Revisa las fechas de ausencia.");
});

// Perú uses UTC-5 all year. SQL DATETIME values are UTC in ALUNA.
const limaOffset = 5 * 3600000;
export const limaDay = instant => new Date(+instant - limaOffset).toISOString().slice(0, 10);
export const absent = (rule, day) => rule.absences.some(a => a.from <= day && day <= a.to);
const sql = t => new Date(t).toISOString().slice(0, 19).replace("T", " ");
export function blocks(rule, now) {
  const midnight = Date.parse(limaDay(now) + "T00:00:00-05:00");
  const rows = [];
  for (let i = 0; i < 30; i++) {
    const base = midnight + i * 86400000;
    const d = rule.days.find(day => day.day === new Date(base).getUTCDay());
    if (!d || absent(rule, limaDay(base))) continue;
    let cursor = minutes(d.start);
    const pauses = [...d.breaks].sort((a,b) => a.start.localeCompare(b.start));
    for (const pause of [...pauses, { start: d.end, end: d.end }]) {
      for (; cursor + rule.duration <= minutes(pause.start); cursor += rule.duration) {
        const start = base + cursor * 60000;
        if (start > +now) rows.push({ starts_at: sql(start), ends_at: sql(start + rule.duration * 60000),
          modality: rule.modality, location: rule.location });
      }
      cursor = minutes(pause.end);
    }
  }
  return rows;
}

export function plan(rule, now, existing) {
  const hide = [], restore = [], add = [];
  const cutoff = sql(now);
  const busy = existing.filter(s => s.occupied || s.starts_at <= cutoff);
  const manual = existing.filter(s => !s.recurring);
  for (const s of manual) {
    if (s.occupied || s.starts_at <= cutoff) continue;
    const away = absent(rule, limaDay(Date.parse(s.starts_at.replace(" ", "T") + "Z")));
    if (away && s.listed) hide.push(s.id);
    if (!away && !s.listed) restore.push(s.id);
  }
  const fixed = [...busy, ...manual];
  const free = new Map(existing.filter(s => s.recurring && !s.occupied && s.listed && s.starts_at > cutoff).map(s => [s.starts_at, s]));
  const wanted = blocks(rule, now);
  let skipped = 0;
  for (const b of wanted) {
    if (fixed.some(s => s.starts_at < b.ends_at && s.ends_at > b.starts_at)) { skipped++; continue; }
    const old = free.get(b.starts_at);
    if (old && old.ends_at === b.ends_at && old.modality === b.modality && old.location === b.location)
      free.delete(b.starts_at);
    else add.push(b);
  }
  hide.push(...Array.from(free.values(), s => s.id));
  return { hide, restore, add, skipped };
}
