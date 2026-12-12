import test from "node:test";
import assert from "node:assert/strict";
import { accounts } from "../src/application/account-service.js";
import { appointments } from "../src/application/appointment-service.js";
import { community } from "../src/application/community-service.js";
import { managedVerificationEligible } from "../src/application/email-verification-service.js";
import { questionnaires } from "../src/application/questionnaire-service.js";
import { forms } from "../src/infrastructure/questionnaire-repository.js";
import { repo } from "../src/infrastructure/repository.js";
import { statements } from "../src/infrastructure/statements.js";
import { wellbeing } from "../src/application/wellbeing-service.js";

test("los listados paginados filtran, limitan y conservan sus respuestas seguras", async (t) => {
  await t.test("cuentas limita la página y escapa comodines de búsqueda", async () => {
    const original = repo.query;
    const calls = [];
    repo.query = async (sql, params) => {
      calls.push({ sql, params });
      if (sql.includes("COUNT(*)")) return [{ total: 55 }];
      return [{
        id: "00000000-0000-4000-8000-000000000001",
        name: "Cuenta de prueba",
        email: "student@example.test",
        role: "student",
        active: 1,
        first_name: "Cuenta",
        last_name: "Prueba",
        email_verified_at: "2025-01-01 00:00:00",
        onboarding: "email",
        has_photo: 0,
      }];
    };
    try {
      const result = await accounts.list("student", {
        page: 99,
        pageSize: 10,
        q: " A_%! ",
        status: "true",
      });
      assert.equal(result.page, 6);
      assert.equal(result.pageSize, 10);
      assert.equal(result.total, 55);
      assert.equal(result.items[0].accessEnabled, true);
      assert.equal(result.items[0].password_hash, undefined);
      assert.deepEqual(calls[0].params.slice(1, 5), [
        "%A!_!%!!%",
        "%A!_!%!!%",
        "%A!_!%!!%",
        "%A!_!%!!%",
      ]);
      assert.deepEqual(calls[1].params.slice(-2), [10, 50]);
      assert.doesNotMatch(calls[1].sql, /password_hash|p\.photo,/);
      assert.equal((calls[0].sql.match(/\?/g) ?? []).length, calls[0].params.length);
      assert.equal((calls[1].sql.match(/\?/g) ?? []).length, calls[1].params.length);
    } finally {
      repo.query = original;
    }
  });

  await t.test("contenido aplica filtros y limita la consulta de página", async () => {
    const original = repo.execute;
    const calls = [];
    repo.execute = async (name, params) => {
      calls.push({ name, params });
      if (name === "community_content_count") return [{ total: 27 }];
      if (name === "community_content_page") return [{ id: "story-1", kind: "story", url: "/aluna/audio/story.mp3" }];
      if (name === "community_content_categories") return [{ category: "Bienestar" }];
      throw new Error(`Consulta inesperada: ${name}`);
    };
    try {
      const result = await community.content(
        { id: "viewer-1" },
        { page: "99", pageSize: "10", q: "%_!", kind: "story", category: "Bienestar", favorite: "true" },
      );
      assert.equal(result.page, 3);
      assert.equal(result.total, 27);
      assert.deepEqual(result.categories, ["Bienestar"]);
      assert.equal(result.items[0].url, "/aluna/audio/story.mp3");
      assert.equal(calls[0].name, "community_content_count");
      assert.equal(calls[0].params.at(-1), "%!%!_!!%");
      assert.equal((statements[calls[0].name].match(/\?/g) ?? []).length, calls[0].params.length);
      assert.equal(calls[1].name, "community_content_page");
      assert.deepEqual(calls[1].params.slice(-2), [10, 20]);
      assert.equal((statements[calls[1].name].match(/\?/g) ?? []).length, calls[1].params.length);
      assert.match(
        statements.community_content_page,
        /ORDER BY CASE WHEN c\.kind='story' AND c\.url<>'' THEN 0 ELSE 1 END/,
      );
    } finally {
      repo.execute = original;
    }
  });

  await t.test("el selector de destinatarios busca en servidor y nunca devuelve más de 25", async () => {
    const original = repo.query;
    let call;
    repo.query = async (sql, params) => {
      call = { sql, params };
      return [];
    };
    try {
      const students = await questionnaires.students({
        q: " Ana_%!",
        selectedId: "00000000-0000-4000-8000-000000000001",
      });
      assert.deepEqual(students, []);
      assert.match(call.sql, /LIMIT 25/);
      assert.deepEqual(call.params, [
        "%Ana!_!%!!%",
        "%Ana!_!%!!%",
        "%Ana!_!%!!%",
        "00000000-0000-4000-8000-000000000001",
        "00000000-0000-4000-8000-000000000001",
      ]);
    } finally {
      repo.query = original;
    }
  });

  await t.test("citas y pacientes se buscan y paginan en servidor", async () => {
    const original = repo.execute;
    const calls = [];
    repo.execute = async (name, params) => {
      calls.push({ name, params });
      if (name.endsWith("_count")) return [{ total: 60 }];
      if (name.endsWith("_page")) return [{ id: "synthetic-row" }];
      throw new Error(`Consulta inesperada: ${name}`);
    };
    try {
      const appointmentsPage = await appointments.list(
        { id: "professional-1" },
        { page: "99", pageSize: "10", q: "Ana_%!", status: "confirmed" },
      );
      assert.equal(appointmentsPage.page, 6);
      assert.equal(appointmentsPage.total, 60);
      assert.deepEqual(calls[0].params.slice(-4), ["%Ana!_!%!!%", "%Ana!_!%!!%", "%Ana!_!%!!%", "%Ana!_!%!!%"]);
      assert.deepEqual(calls[1].params.slice(-2), [10, 50]);

      calls.length = 0;
      const patientsPage = await appointments.patients(
        { id: "professional-1" },
        { page: "2", pageSize: "25", q: "Ana" },
      );
      assert.equal(patientsPage.page, 2);
      assert.equal(calls[0].name, "appointment_patients_count");
      assert.equal(calls[1].name, "appointment_patients_page");
      assert.deepEqual(calls[1].params.slice(-2), [25, 25]);
      assert.match(statements.appointment_5_page, /s\.starts_at>=UTC_TIMESTAMP\(\).*THEN 0 ELSE 1 END/);
      for (const call of calls) {
        const sql = statements[call.name];
        assert.equal((sql.match(/\?/g) ?? []).length, call.params.length);
      }
    } finally {
      repo.execute = original;
    }
  });

  await t.test("muro y notificaciones aplican filtros de servidor y página acotada", async () => {
    const original = repo.execute;
    const calls = [];
    repo.execute = async (name, params) => {
      calls.push({ name, params });
      if (name === "wellbeing_unread_count") return [{ total: 7 }];
      if (name.endsWith("_count")) return [{ total: 51 }];
      if (name.endsWith("_page")) return [{ id: "synthetic-row" }];
      throw new Error(`Consulta inesperada: ${name}`);
    };
    try {
      const postsPage = await community.posts(
        { id: "student-1" },
        { page: "2", pageSize: "25", q: "%_", status: "published", category: "Apoyo" },
      );
      assert.equal(postsPage.total, 51);
      assert.equal(postsPage.page, 2);
      assert.equal(calls[0].name, "community_posts_count");
      assert.equal((statements[calls[0].name].match(/\?/g) ?? []).length, calls[0].params.length);
      assert.equal(calls[1].name, "community_posts_page");
      assert.deepEqual(calls[1].params.slice(-2), [25, 25]);
      assert.equal((statements[calls[1].name].match(/\?/g) ?? []).length, calls[1].params.length);

      calls.length = 0;
      const notificationsPage = await wellbeing.notifications(
        { id: "student-1" },
        { page: "2", pageSize: "25", q: "cita", status: "unread" },
      );
      assert.equal(notificationsPage.total, 51);
      assert.equal(calls[0].name, "wellbeing_notifications_count");
      assert.equal(calls[1].name, "wellbeing_notifications_page");
      assert.deepEqual(calls[1].params.slice(-2), [25, 25]);
      for (const call of calls) {
        const sql = statements[call.name];
        assert.equal((sql.match(/\?/g) ?? []).length, call.params.length);
      }
      assert.deepEqual(await wellbeing.unreadCount({ id: "student-1" }), { count: 7 });
    } finally {
      repo.execute = original;
    }
  });

  await t.test("colas profesionales y destinatarios usan consultas paginadas", async () => {
    const original = repo.query;
    const calls = [];
    repo.query = async (sql, params) => {
      calls.push({ sql, params });
      if (sql.includes("COUNT(*)")) return [{ total: 40 }];
      return [{ id: "synthetic-row" }];
    };
    try {
      const queue = await questionnaires.queue(
        { id: "professional-1" },
        { page: "2", pageSize: "10", q: "Ana_%", status: "pending" },
      );
      assert.equal(queue.total, 40);
      assert.equal(queue.page, 2);
      assert.deepEqual(calls.map((call) => call.params.slice(-2)), [
        ["%Ana!_!%%", "%Ana!_!%%"],
        [10, 10],
      ]);

      calls.length = 0;
      const team = await questionnaires.general(
        { page: "3", pageSize: "10", q: "Ana", status: "reviewed" },
      );
      assert.equal(team.total, 40);
      assert.equal(team.page, 3);
      assert.equal(calls.length, 2);

      calls.length = 0;
      await forms.recipientsCount("version-1", "professional-1", "%Ana%", "submitted");
      await forms.recipients("version-1", "professional-1", "%Ana%", "submitted", 10, 20);
      assert.equal(calls.length, 2);
      for (const call of calls) {
        assert.equal((call.sql.match(/\?/g) ?? []).length, call.params.length);
      }
    } finally {
      repo.query = original;
    }
  });

  await t.test("el reenvío administrado cubre estudiantes pendientes sin incluir cuentas verificadas", () => {
    assert.equal(managedVerificationEligible({
      role: "student",
      onboarding: "email",
      active: 1,
      email_verified_at: null,
    }), true);
    assert.equal(managedVerificationEligible({
      role: "student",
      onboarding: "email",
      active: 1,
      email_verified_at: "2025-01-01 00:00:00",
    }), false);
    assert.equal(managedVerificationEligible({
      role: "professional",
      onboarding: "invited",
      active: 0,
      email_verified_at: null,
    }), true);
  });
});
