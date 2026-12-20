import { assignments, initialVersion, submissions } from "../infrastructure/questionnaire-repository.js";
import { repo } from "../infrastructure/repository.js";
import * as s from "../domain/schemas.js";
import { z } from "zod";
import { transaction } from "../infrastructure/database.js";
import { sqlDate } from "../infrastructure/security.js";
import { ensure } from "../domain/errors.js";

const limaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" });
const notificationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().trim().max(120).default(""),
  status: z.enum(["", "read", "unread"]).default(""),
});
const searchPattern = (q) => q ? `%${q.replace(/[!%_]/g, "!$&")}%` : "";
export const wellbeing = {
  moods: (u) => repo.execute("wellbeing_1", [u.id]),
  addMood(u, input) {
    const mood = s.mood.parse(input);
    return transaction(async (db) => {
      // Serializa los registros del mismo usuario, incluso desde distintas pestañas.
      await repo.query("SELECT id FROM users WHERE id=? FOR UPDATE", [u.id], db);
      const now = new Date();
      const start = Date.parse(`${limaDay.format(now)}T00:00:00-05:00`);
      const [existing] = await repo.query(
        "SELECT id FROM moods WHERE user_id=? AND created_at>=? AND created_at<? LIMIT 1",
        [u.id, sqlDate(start), sqlDate(start + 86400000)], db,
      );
      ensure(!existing, 409, "Ya registraste tu estado de ánimo hoy. Puedes volver a registrarlo mañana.");
      return repo.create("moods", { user_id: u.id, ...mood, created_at: sqlDate(now.getTime()) }, db);
    });
  },
  activities: (u) => repo.execute("wellbeing_2", [u.id]),
  async complete(u, input) {
    const activity = z
      .enum([
        "Respirar conscientemente",
        "Caminar",
        "Tomar agua",
        "Pausa de descanso",
      ])
      .parse(input.activity);
    return repo.create("activity_completions", {
      user_id: u.id,
      activity,
      day: new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Lima",
      }).format(new Date()),
    });
  },
  questionnaires: (u) => repo.execute("wellbeing_3", [u.id]),
  answer(u, input) {
    const answers = z.array(z.number().int().min(0).max(3)).length(8).parse(input.answers);
    return transaction(async db => {
      await assignments.lockUser(u.id, db);
      ensure(!await submissions.completed(u.id, initialVersion, db),
        409, "Ya respondiste esta versión. Consulta tus respuestas en el historial.");
      return repo.create("questionnaires", { user_id: u.id, answers: JSON.stringify(answers) }, db);
    });
  },
  async notifications(u, input = {}) {
    const { page: requestedPage, pageSize, q, status } = notificationQuery.parse(input);
    const pattern = searchPattern(q);
    const read = status === "read" ? 1 : 0;
    const params = [u.id, status, read, pattern, pattern];
    const [count] = await repo.execute("wellbeing_notifications_count", params);
    const total = Number(count.total);
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(requestedPage, pages);
    const items = await repo.execute("wellbeing_notifications_page", [
      ...params, pageSize, (page - 1) * pageSize,
    ]);
    return { items, page, pageSize, total, pages };
  },
  async unreadCount(u) {
    const [row] = await repo.execute("wellbeing_unread_count", [u.id]);
    return { count: Number(row.total) };
  },
  async read(u, id) {
    s.uuid.parse(id);
    await repo.execute("wellbeing_5", [id, u.id]);
  },
};
