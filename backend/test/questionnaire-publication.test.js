import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { pool } from "../src/infrastructure/database.js";
import { questionnaires } from "../src/application/questionnaire-service.js";

test("publicar verifica affectedRows de mysql2 antes de notificar", async t => {
  let affectedRows = 1;
  const db = {
    beginTransaction() {}, release() {},
    commit: t.mock.fn(), rollback: t.mock.fn(),
    execute: t.mock.fn(async sql => {
      if (sql.startsWith("SELECT id FROM users")) return [[{ id: randomUUID() }], []];
      assert.match(sql, /^INSERT INTO /);
      return [{ affectedRows }, []];
    }),
  };
  t.mock.method(pool, "getConnection", async () => db);
  const publish = () => questionnaires.saveForm({ id: randomUUID() }, null, {
    title: "Prueba", description: "Formulario", audience: "all", publish: true,
    deadline: null, questions: [{ type: "short", text: "Pregunta", required: true }],
  });
  const notifications = () => db.execute.mock.calls.filter(c => c.arguments[0].startsWith("INSERT INTO notifications"));
  await publish();
  assert.equal(db.commit.mock.callCount(), 1);
  assert.equal(notifications().length, 1);
  affectedRows = 0;
  await assert.rejects(publish(), { status: 409 });
  assert.equal(db.rollback.mock.callCount(), 1);
  assert.equal(notifications().length, 1);
});
