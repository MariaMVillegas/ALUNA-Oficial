// Ejecutar solo con una base de datos de pruebas: crea datos y los conserva para inspección.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { app } from "../src/app.js";
import { pool } from "../src/infrastructure/database.js";
import { repo } from "../src/infrastructure/repository.js";
import { hashPassword, digest } from "../src/infrastructure/security.js";
import { emailVerification } from "../src/application/email-verification-service.js";
import { startTestMailbox } from "./smtp-fixture.js";
if (!process.env.DB_NAME?.endsWith("_test")) {
  throw new Error(
    "Usa una base aislada cuyo nombre termine en _test para ejecutar esta prueba.",
  );
}
const mailbox = await startTestMailbox();
const server = app.listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const base = `http://127.0.0.1:${server.address().port}/api`,
  suffix = randomUUID().slice(0, 8),
  pass = "Test-Seguro-123";
let checks = 0;
async function call(path, method = "GET", body, cookie = "", expected = 200) {
  const res = await fetch(base + path, {
    method,
    headers: {
      Origin: process.env.FRONTEND_URL || "http://localhost:4321",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  assert.equal(
    res.status,
    expected,
    `${method} ${path}: ${JSON.stringify(json)}`,
  );
  checks++;
  return {
    data: json.data,
    cookie: res.headers.get("set-cookie")?.split(";")[0],
  };
}
try {
  const sqlNow = new Date();
  const password_hash = await hashPassword(pass);
  const admin = await repo.create("users", {
    name: "Admin pruebas", email: `admin-${suffix}@test.com`, role: "admin",
    password_hash, email_verified_at: sqlNow,
  });
  const login = email => call("/auth/login", "POST", { email, password: pass });
  const ac = (await login(admin.email)).cookie;
  assert.ok(ac);
  const managedEmail = `managed-admin-${suffix}@test.com`;
  mailbox.reject(managedEmail);
  const managed = (await call("/users", "POST", {
    name: "Admin pendiente", email: managedEmail, role: "admin", password: pass,
  }, ac)).data;
  assert.equal(managed.delivered, false);
  assert.equal(managed.accessEnabled, false);
  assert.equal(managed.verificationToken, undefined);
  assert.equal(mailbox.get(managedEmail), undefined);
  const resendAdmin = `/users/${managed.id}/resend-invite`;
  await call(resendAdmin, "POST", {}, ac, 429);
  await repo.query("UPDATE email_verifications SET created_at=UTC_TIMESTAMP() - INTERVAL 70 SECOND WHERE email=?", [managedEmail]);
  mailbox.accept(managedEmail);
  assert.equal((await call(resendAdmin, "POST", {}, ac)).data.delivered, true);
  const { invitation: adminToken, code: adminCode } = mailbox.get(managedEmail);
  assert.ok(adminToken && adminCode);
  const managedLogin = await login(managedEmail);
  assert.equal(managedLogin.cookie, undefined);
  assert.equal(managedLogin.data.verificationToken, adminToken);
  const adminChallenge = await emailVerification.status({ verificationToken: adminToken });
  assert.equal(adminChallenge.requiresPassword, false);
  assert.equal(adminChallenge.delivered, true);
  const adminVerification = { verificationToken: adminToken, code: adminCode };
  assert.deepEqual(await emailVerification.verify(adminVerification), { verified: true });
  await assert.rejects(emailVerification.verify(adminVerification), { status: 400 });
  assert.ok((await login(managedEmail)).cookie);
  await call("/users?role=student", "GET", null, "", 401);
  const registration = {
    firstName: "  María   José ", lastName: "D’Ávila-Ríos",
    email: `student-${suffix}@test.com`, phone: "987 654 321",
    password: pass, confirmPassword: pass, accepted: true,
  };
  for (const patch of [
    { firstName: "" }, { lastName: "" }, { phone: undefined }, { phone: "871234567" },
    { email: "correo inválido" }, { confirmPassword: "otra-clave" }, { accepted: false },
    { role: "admin" }, { role: "professional" },
  ]) await call("/auth/register", "POST", { ...registration, ...patch }, "", 400);
  const pending = await call("/auth/register", "POST", { ...registration, email: registration.email.toUpperCase() });
  assert.equal(pending.data.delivered, true);
  assert.equal(pending.data.email, registration.email);
  assert.equal(pending.cookie, undefined);
  assert.equal(pending.data.code, undefined);
  await call("/auth/register", "POST", registration, "", 409);
  const resumed = await login(registration.email);
  assert.equal(resumed.cookie, undefined);
  await call("/auth/login", "POST", { email: registration.email, password: "Incorrecta-123" }, "", 401);
  const { verificationToken } = resumed.data;
  const firstCode = mailbox.get(registration.email)?.code;
  assert.ok(firstCode, "El buzón local debe recibir el código.");
  const wrongCode = firstCode === "123456" ? "654321" : "123456";
  await call("/auth/resend-email", "POST", { verificationToken }, "", 429);
  await Promise.all(Array.from({ length: 5 }, () =>
    call("/auth/verify-email", "POST", { verificationToken, code: wrongCode }, "", 400)));
  await call("/auth/verify-email", "POST", { verificationToken, code: firstCode }, "", 400);
  const [record] = await repo.query("SELECT * FROM email_verifications WHERE email=?", [registration.email]);
  assert.equal(record.attempts, 5);
  assert.ok(record.code_hash?.length === 64 && record.code_hash !== firstCode);
  await repo.query("UPDATE email_verifications SET created_at=UTC_TIMESTAMP() - INTERVAL 70 SECOND WHERE id=?", [record.id]);
  assert.equal((await call("/auth/resend-email", "POST", { verificationToken })).data.delivered, true);
  await repo.query("UPDATE email_verifications SET expires_at=UTC_TIMESTAMP() - INTERVAL 1 SECOND WHERE email=?", [registration.email]);
  await call("/auth/verify-email", "POST", { verificationToken, code: mailbox.get(registration.email).code }, "", 400);
  await repo.query("UPDATE email_verifications SET created_at=created_at - INTERVAL 70 SECOND WHERE email=?", [registration.email]);
  await call("/auth/resend-email", "POST", { verificationToken });
  const code = mailbox.get(registration.email).code;
  const races = await Promise.all([
    fetch(base + "/auth/verify-email", { method: "POST", headers: {
      Origin: process.env.FRONTEND_URL, "Content-Type": "application/json",
    }, body: JSON.stringify({ verificationToken, code }) }),
    fetch(base + "/auth/verify-email", { method: "POST", headers: {
      Origin: process.env.FRONTEND_URL, "Content-Type": "application/json",
    }, body: JSON.stringify({ verificationToken, code }) }),
  ]);
  assert.deepEqual(races.map(response => response.status).sort(), [200, 400]);
  checks += 2;
  await call("/auth/verify-email", "POST", { verificationToken, code }, "", 400);
  const student = await login(registration.email);
  const sc = student.cookie;
  assert.ok(sc);
  const [stored] = await repo.query("SELECT * FROM users WHERE id=?", [student.data.id]);
  assert.equal(stored.name, "María José D’Ávila-Ríos");
  assert.equal(stored.phone, "+51987654321");
  assert.equal(stored.career, "");
  assert.ok(stored.email_verified_at && stored.terms_accepted_at && stored.terms_version);
  await call("/users?role=admin", "GET", null, sc, 403);
  const invite = {
    firstName: "Sara", lastName: "Quispe", phone: "999888777",
    specialty: "Psicología", license: "123456", role: "professional",
  };
  await call("/users", "POST", { ...invite, email: `forbidden-${suffix}@test.com` }, sc, 403);
  async function createProfessional(prefix) {
    const email = `${prefix}-${suffix}@test.com`;
    const professional = await call("/users", "POST", { ...invite, email }, ac);
    assert.equal(professional.data.delivered, true);
    assert.equal(professional.data.verificationToken, undefined);
    const path = `/users/${professional.data.id}`;
    let activation = mailbox.get(email);
    assert.ok(activation?.invitation && activation?.code);
    if (prefix === "pro") {
      await call(path + "/resend-invite", "POST", {}, ac, 429);
      await repo.query("UPDATE email_verifications SET created_at=UTC_TIMESTAMP() - INTERVAL 70 SECOND WHERE email=?", [email]);
      const previous = activation;
      assert.equal((await call(path + "/resend-invite", "POST", {}, ac)).data.delivered, true);
      activation = mailbox.get(email);
      assert.ok(activation?.invitation && activation?.code);
      assert.ok(previous.invitation !== activation.invitation && previous.code !== activation.code);
      await call("/auth/invitation-status", "POST", { verificationToken: previous.invitation }, "", 400);
    }
    await call(path, "PATCH", { active: true, approveProfessional: true }, ac, 409);
    await call("/auth/invitation-status", "POST", { verificationToken: activation.invitation });
    await call("/auth/activate-professional", "POST", {
      verificationToken: activation.invitation, code: activation.code, password: pass, confirmPassword: pass,
    });
    await call("/auth/login", "POST", { email, password: pass }, "", 403);
    await call(path, "PATCH", { active: true }, ac, 409);
    await call(path, "PATCH", { active: true, approveProfessional: true }, ac);
    return (await login(email)).cookie;
  }
  const pc = await createProfessional("pro");
  const pc2 = await createProfessional("pro2");
  assert.ok(pc && pc2);
  await call("/evaluations/student", "GET", null, sc);
  await call("/evaluations/general", "GET", null, pc);
  await call("/evaluations/forms", "GET", null, pc);
  await call("/evaluations/admin", "GET", null, ac);
  await call("/evaluations/general", "GET", null, sc, 403);
  const failedEmail = `reject-${suffix}@test.com`;
  mailbox.reject(failedEmail);
  const failed = (await call("/auth/register", "POST", { ...registration, email: failedEmail })).data;
  assert.equal(failed.delivered, false);
  await repo.query("UPDATE email_verifications SET created_at=UTC_TIMESTAMP() - INTERVAL 70 SECOND WHERE email=?", [failedEmail]);
  const correctEmail = `correct-${suffix}@test.com`;
  const corrected = (await call("/auth/correct-email", "POST", {
    verificationToken: failed.verificationToken, email: correctEmail, password: pass,
  })).data;
  assert.equal(corrected.delivered, true);
  assert.ok(mailbox.get(correctEmail)?.code);
  assert.ok(corrected.verificationToken !== failed.verificationToken);
  const environment = process.env.NODE_ENV;
  const demoFlag = process.env.ALUNA_DEV_DEMO_ACCOUNTS;
  const demo = [
    ["admin@aluna.test", "admin"], ["profesional1@aluna.test", "professional"],
    ["profesional2@aluna.test", "professional"], ["estudiante1@aluna.test", "student"],
    ["estudiante2@aluna.test", "student"],
  ];
  for (const [email, role] of demo) {
    await repo.query(`INSERT IGNORE INTO users (id,name,email,role,password_hash) VALUES (?,?,?,?,?)`,
      [randomUUID(), "Demo integracion", email, role, password_hash]);
  }
  process.env.NODE_ENV = "development";
  delete process.env.ALUNA_DEV_DEMO_ACCOUNTS;
  for (const [email, role] of demo) {
    const result = await login(email);
    assert.ok(result.cookie);
    assert.equal(result.data.role, role);
    assert.equal(result.data.emailVerified, false);
  }
  process.env.ALUNA_DEV_DEMO_ACCOUNTS = "false";
  assert.equal((await login(demo[0][0])).cookie, undefined);
  process.env.NODE_ENV = "production";
  process.env.ALUNA_DEV_DEMO_ACCOUNTS = "true";
  assert.equal((await login(demo[0][0])).cookie, undefined);
  if (environment === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = environment;
  if (demoFlag === undefined) delete process.env.ALUNA_DEV_DEMO_ACCOUNTS;
  else process.env.ALUNA_DEV_DEMO_ACCOUNTS = demoFlag;
  await call("/moods", "POST", { mood: 4, note: "Prueba persistente" }, sc);
  assert.equal((await call("/moods", "GET", null, sc)).data.length, 1);
  await call("/moods", "GET", null, pc, 403);
  await call("/activities", "POST", { activity: "Tomar agua" }, sc);
  await call("/activities", "POST", { activity: "Tomar agua" }, sc, 409);
  await call(
    "/questionnaires",
    "POST",
    { answers: [0, 1, 2, 3, 0, 1, 2, 3] },
    sc,
  );
  const start = new Date(Date.now() + 86400000),
    end = new Date(start.getTime() + 3600000);
  const slot = (
    await call(
      "/slots",
      "POST",
      {
        starts_at: start.toISOString(),
        ends_at: end.toISOString(),
        modality: "Presencial",
        location: "Consultorio",
      },
      pc,
    )
  ).data;
  await call(
    "/slots",
    "POST",
    {
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      modality: "Presencial",
    },
    pc,
    409,
  );
  // Dos solicitudes simultáneas deben producir exactamente una reserva.
  const freeSlots = await call("/slots", "GET", null, sc);
  assert.ok(freeSlots.data.length > 0);
  assert.ok(freeSlots.data.every((s) => !("location" in s)));
  const statuses = await Promise.all(
    [1, 2].map(() =>
      fetch(base + "/appointments", {
        method: "POST",
        headers: {
          Origin: process.env.FRONTEND_URL || "http://localhost:4321",
          "Content-Type": "application/json",
          Cookie: sc,
        },
        body: JSON.stringify({ slot_id: slot.id, motive: "Seguimiento" }),
      }).then((r) => r.status),
    ),
  );
  assert.deepEqual(statuses.sort(), [200, 409]);
  checks++;
  const appointment = (await call("/appointments", "GET", null, sc)).data[0];
  await call(
    `/appointments/${appointment.id}/notes`,
    "PUT",
    { notes: "Privadas", next_steps: "Seguimiento" },
    pc,
  );
  await call(`/appointments/${appointment.id}/notes`, "GET", null, sc, 403);
  await call(`/appointments/${appointment.id}/notes`, "GET", null, pc2, 404);
  await call(
    `/appointments/${appointment.id}`,
    "PATCH",
    { status: "completed" },
    sc,
    403,
  );
  await call(
    `/appointments/${appointment.id}`,
    "PATCH",
    { status: "completed" },
    pc,
    409,
  );
  assert.equal((await call("/patients", "GET", null, pc)).data.length, 1);
  const post = (
    await call(
      "/posts",
      "POST",
      { body: "Mensaje para revisión", category: "Apoyo" },
      sc,
    )
  ).data;
  assert.equal(
    (await call("/posts", "GET", null, pc)).data.some((p) => p.id === post.id),
    false,
  );
  await call(
    "/moderation",
    "POST",
    { kind: "post", id: post.id, status: "published" },
    ac,
  );
  await call("/posts/" + post.id + "/like", "PUT", null, pc);
  await call(
    "/posts/" + post.id + "/comments",
    "POST",
    { body: "Respuesta de apoyo" },
    pc,
  );
  await call(
    "/posts/" + post.id + "/reports",
    "POST",
    { reason: "Revisar texto" },
    pc,
  );
  const moderation = (await call("/moderation", "GET", null, ac)).data;
  assert.ok(moderation.comments.length);
  assert.ok(moderation.reports.length);
  const resource = (
    await call(
      "/content",
      "POST",
      {
        kind: "resource",
        title: "Organización",
        category: "Estudio",
        body: "Divide tus actividades en pasos.",
      },
      pc,
    )
  ).data;
  await call("/content/" + resource.id + "/favorite", "PUT", null, sc);
  assert.ok(
    (await call("/content", "GET", null, sc)).data.find(
      (c) => c.id === resource.id,
    ).favorite,
  );
  await call(
    "/content/" + resource.id,
    "PUT",
    { kind: "resource", title: "Nuevo", category: "Estudio", body: "Texto" },
    pc2,
    404,
  );
  await call(
    "/users/" + student.data.id,
    "PATCH",
    { name: "Nombre actualizado" },
    ac,
  );
  assert.equal(
    (await call("/auth/me", "GET", null, sc)).data.name,
    "Nombre actualizado",
  );
  await call("/users/" + student.data.id, "PATCH", { active: false }, ac);
  await call("/auth/me", "GET", null, sc, 401);
  await call("/users/" + student.data.id, "PATCH", { active: true }, ac);
  const sc2 = (
    await call("/auth/login", "POST", {
      email: student.data.email,
      password: pass,
    })
  ).cookie;
  await call(
    "/auth/password",
    "PUT",
    { currentPassword: pass, password: "Nueva-Clave-123" },
    sc2,
  );
  await call("/auth/me", "GET", null, sc2, 401);
  await call("/auth/login", "POST", {
    email: student.data.email,
    password: "Nueva-Clave-123",
  });
  const reset = "a".repeat(64);
  await repo.insert("password_resets", {
    token_hash: digest(reset),
    user_id: student.data.id,
    expires_at: new Date(Date.now() + 300000),
  });
  await call("/auth/reset", "POST", { token: reset, password: pass });
  await call("/auth/reset", "POST", { token: reset, password: pass }, "", 400);
  await call("/users/" + admin.id, "DELETE", null, ac, 409);
  assert.ok((await call("/audit", "GET", null, ac)).data.length);
  const forbidden = await fetch(base + "/auth/logout", {
    method: "POST",
    headers: { Origin: "https://evil.example", Cookie: ac },
  });
  assert.equal(forbidden.status, 403);
  checks++;
  await call("/auth/logout", "POST", null, ac);
  await call("/auth/me", "GET", null, ac, 401);
  console.log(
    `OK: ${checks} comprobaciones de integración HTTP y SQL; roles, persistencia, concurrencia, moderación y sesiones.`,
  );
} finally {
  await new Promise((r) => server.close(r));
  await mailbox.close();
  await pool.end();
}
