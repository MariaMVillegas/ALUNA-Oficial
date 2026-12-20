import { personRows } from "./seed-evaluation.js";
import { pool, query } from "../src/infrastructure/database.js";
import { scheduleRepo as store } from "../src/infrastructure/schedule-repository.js";
import { plan, schedule, limaDay } from "../src/domain/schedule.js";
import { saveSchedule, detectSchedules } from "../src/application/schedule-service.js";

const apply = process.argv.includes("--apply-test-schedules");
const clock = n => String(n).padStart(2,"0") + ":00";
function preset(index) {
  const start = 7 + index % 5;
  const days = Array.from({length:5}, (_,i) => ({
    day: (i + 1 + index % 3) % 7, start: clock(start), end: clock(start + 9),
    breaks: [{start:clock(start + 4), end:clock(start + 5)}],
  }));
  return schedule.parse({ days, duration:60, modality:"Videollamada" });
}

async function simulate() {
  const ready = await detectSchedules();
  const db = await pool.getConnection();
  try {
    await db.query("START TRANSACTION READ ONLY");
    const now = await store.now(db);
    const rows = await query(`SELECT id,email,license FROM users WHERE role='professional' AND active=1
      AND deleted_at IS NULL AND professional_approved_at IS NOT NULL AND email_verified_at IS NOT NULL`, [], db);
    const candidates = personRows().filter(p => p.role === "professional");
    const jobs = [];
    const stats = { day:limaDay(now), migrated:ready, matches:0, configured:0, schedules:0, slots:0, conflicts:0, shifts:{} };
    for (const [n, person] of candidates.entries()) {
      if (!rows.some(r => r.id === person.id && r.email === person.email && r.license === person.license)) continue;
      stats.matches++;
      if (ready && await store.read(person.id, db)) { stats.configured++; continue; }
      const rule = preset(n);
      const changes = plan(rule, now, await store.existing(person.id, now, ready, db));
      stats.schedules++;
      stats.slots += changes.add.length;
      stats.conflicts += changes.skipped;
      const key = rule.days[0].start + "-" + rule.days[0].end;
      stats.shifts[key] = (stats.shifts[key] || 0) + 1;
      jobs.push({person,rule});
    }
    console.log(JSON.stringify(stats));
    return {ready,jobs};
  } finally { await db.rollback(); db.release(); }
}

try {
  const {ready,jobs} = await simulate();
  if (apply) {
    if (!ready) throw Error("MigrationRequired");
    for (const {person,rule} of jobs) await saveSchedule(person.id,{revision:0,settings:rule},person);
    console.log("Agendas configuradas:",jobs.length);
  }
} catch (e) {
  console.error("Agenda:",e.code || e.name);
  process.exitCode = 1;
} finally { await pool.end(); }
