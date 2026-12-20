import { statements } from "./statements.js";
import { randomUUID } from "node:crypto";
import { query } from "./database.js";
// Identificadores internos, nunca recibidos desde parámetros HTTP.
const tables = new Set([
  "users",
  "sessions",
  "password_resets",
  "email_verifications",
  "moods",
  "activity_completions",
  "questionnaires",
  "questionnaire_versions",
  "questionnaire_assignments",
  "questionnaire_consents",
  "questionnaire_reviews",
  "questionnaire_recipients",
  "slots",
  "appointments",
  "session_notes",
  "posts",
  "comments",
  "likes",
  "reports",
  "content",
  "favorites",
  "notifications",
  "audit_log",
]);
function table(name) {
  if (!tables.has(name)) throw Error("Tabla no permitida");
  return name;
}
export const repo = {
  query,
  execute(name, params = [], db) {
    if (!statements[name]) throw Error("Consulta desconocida");
    return query(statements[name], params, db);
  },
  async insert(name, values, db) {
    const fields = Object.keys(values);
    await query(
      `INSERT INTO ${table(name)} (${fields.map((f) => "`" + f + "`").join(",")}) VALUES (${fields.map(() => "?").join(",")})`,
      Object.values(values),
      db,
    );
    return values;
  },
  async create(name, values, db) {
    return this.insert(name, { id: randomUUID(), ...values }, db);
  },
  async update(name, id, values, db) {
    const fields = Object.keys(values);
    if (!fields.length) return;
    await query(
      `UPDATE ${table(name)} SET ${fields.map((f) => "`" + f + "`=?").join(",")} WHERE id=?`,
      [...Object.values(values), id],
      db,
    );
  },
  async audit(actor, action, target = null, db) {
    await this.insert(
      "audit_log",
      { actor_id: actor, action, target_id: target },
      db,
    );
  },
  async notify(user_id, message, db) {
    await this.create("notifications", { user_id, message }, db);
  },
  async notifyMany(ids, message, db) {
    const recipients = [...new Set(ids)];
    if (!recipients.length) return;
    await query(
      `INSERT INTO notifications (id,user_id,message) VALUES ${recipients.map(() => "(?,?,?)").join(",")}`,
      recipients.flatMap(id => [randomUUID(), id, message]), db,
    );
  },
};
