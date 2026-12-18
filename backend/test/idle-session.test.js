import test from "node:test";
import assert from "node:assert/strict";
import { auth } from "../src/application/auth-service.js";
import { repo } from "../src/infrastructure/repository.js";
import { digest, sqlDate } from "../src/infrastructure/security.js";

const limit = Date.now() + 86400000;
const raw = limit + "." + "b".repeat(64);
for (const role of ["student", "admin", "professional"]) {
  test("consultar la sesión no renueva el plazo de " + role, async t => {
    const execute = t.mock.method(repo, "execute", async () => [{
      role, active: 1, email_verified_at: "2026-01-01",
      professional_approved_at: "2026-01-01", idle_seconds: 12,
    }]);
    const user = await auth.current(raw);
    assert.equal(user.idleSeconds, 12);
    assert.equal(user.role, role);
    assert.equal(execute.mock.callCount(), 1);
    assert.equal(execute.mock.calls[0].arguments[0], "auth_2");
  });
}

test("solo renueva el tiempo de actividad permitido y rechaza una sesión vencida", async t => {
  const execute = t.mock.method(repo, "execute", async () => ({ affectedRows: 0 }));
  await assert.rejects(auth.activity(raw, -1));
  await assert.rejects(auth.activity(raw, 1200));
  assert.equal(execute.mock.callCount(), 0);
  await assert.rejects(auth.activity(raw, 3), { status: 401 });
  assert.deepEqual(execute.mock.calls[0].arguments, ["auth_activity", [sqlDate(limit), 1197, digest(raw)]]);
  assert.equal(await auth.current("b".repeat(64)), null);
});
