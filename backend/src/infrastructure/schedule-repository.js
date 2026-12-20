import { randomUUID } from "node:crypto";
import { query } from "./database.js";

export async function migrated(db) {
  const [row] = await query(`SELECT COUNT(*) AS n FROM information_schema.columns
    WHERE table_schema=DATABASE() AND ((table_name='slots' AND column_name IN ('listed','recurring'))
    OR (table_name='professional_schedules' AND column_name='generated_day'))`, [], db);
  return Number(row.n) === 3;
}

export const scheduleRepo = {
  async lock(id, db) {
    const [owner] = await query("SELECT id,role,active,deleted_at,license,email,email_verified_at,professional_approved_at FROM users WHERE id=? FOR UPDATE", [id], db);
    return owner;
  },
  async read(id, db) {
    const [row] = await query("SELECT settings,revision,generated_day FROM professional_schedules WHERE professional_id=?", [id], db);
    return row && { settings: JSON.parse(row.settings), revision: row.revision, generated_day: row.generated_day };
  },
  async now(db) {
    const [row] = await query("SELECT UTC_TIMESTAMP() AS instant", [], db);
    return new Date(row.instant.replace(" ", "T") + "Z");
  },
  due: () => query(`SELECT professional_id FROM professional_schedules r JOIN users u ON u.id=r.professional_id
    WHERE u.active=1 AND u.deleted_at IS NULL AND u.role='professional'
      AND (generated_day IS NULL OR generated_day<DATE(UTC_TIMESTAMP()-INTERVAL 5 HOUR))`),
  existing(id, now, ready, db) {
    return query(`SELECT s.id,s.starts_at,s.ends_at,s.modality,s.location,
      ${ready ? "s.recurring,s.listed" : "0 AS recurring,1 AS listed"},
      EXISTS(SELECT 1 FROM appointments a WHERE a.slot_id=s.id AND a.status<>'cancelled') AS occupied
      FROM slots s WHERE s.professional_id=? AND s.ends_at>?
      ${ready ? "AND (s.listed=1 OR s.recurring=0)" : ""}`, [id, now], db);
  },
  async save(id, settings, db) {
    await query(`INSERT INTO professional_schedules(professional_id,settings) VALUES (?,?)
      ON DUPLICATE KEY UPDATE settings=?, revision=revision+1`, [id, JSON.stringify(settings), JSON.stringify(settings)], db);
  },
  async apply(id, day, changes, db) {
    for (const [ids, value] of [[changes.hide, null], [changes.restore, 1]]) {
      if (ids.length) await query(`UPDATE slots SET listed=? WHERE professional_id=? AND id IN (${ids.map(() => "?").join(",")})`,
        [value, id, ...ids], db);
    }
    for (let i = 0; i < changes.add.length; i += 100) {
      const batch = changes.add.slice(i,i+100);
      await query(`INSERT INTO slots(id,professional_id,starts_at,ends_at,modality,location,recurring)
        VALUES ${batch.map(() => "(?,?,?,?,?,?,1)").join(",")}`,
        batch.flatMap(b => [randomUUID(),id,b.starts_at,b.ends_at,b.modality,b.location]), db);
    }
    await query("UPDATE professional_schedules SET generated_day=? WHERE professional_id=?", [day,id], db);
  },
};
