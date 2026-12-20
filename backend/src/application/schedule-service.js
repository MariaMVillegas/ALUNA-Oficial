import { z } from "zod";
import { transaction } from "../infrastructure/database.js";
import { migrated, scheduleRepo as store } from "../infrastructure/schedule-repository.js";
import { ensure } from "../domain/errors.js";
import { schedule, plan, limaDay } from "../domain/schedule.js";

let ready = false;
export const hasSchedules = () => ready;
export async function detectSchedules() {
  ready = await migrated();
  return ready;
}

// Call only after locking the professional, before any snapshot reads.
export async function reconcile(id, db, daily = false) {
  const saved = await store.read(id, db);
  if (!saved) return;
  const now = await store.now(db);
  const day = limaDay(now);
  if (daily && saved.generated_day === day) return;
  const changes = plan(schedule.parse(saved.settings), now, await store.existing(id, now, true, db));
  await store.apply(id, day, changes, db);
  return changes.add.length;
}

export async function readSchedule(id) {
  if (!ready) return { available: false };
  const saved = await store.read(id);
  return { available: true, revision: saved?.revision ?? 0, settings: saved?.settings ?? null };
}

export async function saveSchedule(id, input, fixture) {
  ensure(ready, 503, "Agenda semanal no disponible.");
  const rule = schedule.parse(input?.settings);
  const revision = z.number().int().nonnegative().parse(input.revision);
  return transaction(async db => {
    const owner = await store.lock(id, db);
    ensure(owner?.active && !owner.deleted_at && owner.role === "professional", 403, "Profesional no disponible.");
    if (fixture) ensure(owner.email === fixture.email && owner.email_verified_at && owner.professional_approved_at && owner.license === fixture.license && owner.id === fixture.id,
      409, "La cuenta de prueba cambió.");
    const old = await store.read(id, db);
    ensure((old?.revision ?? 0) === revision, 409, "La agenda cambió. Vuelve a abrirla antes de guardar.");
    await store.save(id, rule, db);
    const created = await reconcile(id, db);
    return { revision: revision + 1, created };
  });
}

export async function renew() {
  if (!ready) return;
  for (const { professional_id: id } of await store.due()) {
    try {
      await transaction(async db => {
        const owner = await store.lock(id, db);
        if (owner?.active && !owner.deleted_at && owner.role === "professional") await reconcile(id, db, true);
      });
    } catch (e) { console.error("Agenda pendiente de reintento:", e.code || e.name); }
  }
}

export function startRenewal() {
  if (!ready) return () => {};
  let stopped = false, timer;
  async function tick() {
    try { await renew(); } catch (e) { console.error("Renovación de agendas:", e.code || e.name); }
    if (!stopped) {
      const interval = 15 * 60000;
      timer = setTimeout(tick, interval - Date.now() % interval + 1000);
      timer.unref();
    }
  }
  void tick();
  return () => { stopped = true; clearTimeout(timer); };
}
