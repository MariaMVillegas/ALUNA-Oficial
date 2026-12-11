import test from "node:test";
import assert from "node:assert/strict";
import jpeg from "jpeg-js";
import {
  avatar, buildData, personRows, prefixForSeedTable, validateDatabaseTarget, validateExistingUsers,
} from "../scripts/seed-evaluation.js";

test("seed table verification maps activity rows to their reserved ID prefix", () => {
  assert.equal(prefixForSeedTable("activity_completions"), "64000000-0000-4000-8000-");
  assert.equal(prefixForSeedTable("appointments"), "62000000-0000-4000-8000-");
});

test("evaluation seed builds unique, complete Peruvian-style account identities", () => {
  const people = personRows();
  assert.equal(people.length, 1000);
  assert.deepEqual(
    Object.groupBy(people, (person) => person.role) &&
      Object.fromEntries(Object.entries(Object.groupBy(people, (person) => person.role))
        .map(([role, rows]) => [role, rows.length])),
    { admin: 5, professional: 45, student: 950 },
  );
  assert.equal(new Set(people.map((person) => person.email)).size, 1000);
  assert.equal(new Set(people.map((person) => person.name)).size, 1000);
  assert.equal(new Set(people.map((person) => person.phone)).size, 1000);
  assert.ok(people.every((person) => person.name.split(" ").length >= 3));
  assert.ok(people.every((person) => /^\+519\d{8}$/u.test(person.phone)));
  assert.ok(people.filter((person) => person.role === "professional")
    .every((person) => person.specialty && person.license && person.professional_education));
});

test("evaluation avatars are distinct, lightweight, and valid 192px JPEG images", () => {
  const first = avatar(0);
  const second = avatar(1);
  assert.notDeepEqual(first, second);
  assert.notDeepEqual(first, avatar(168));
  assert.ok(first.length < 100_000);
  const decoded = jpeg.decode(first);
  assert.equal(decoded.width, 192);
  assert.equal(decoded.height, 192);
});

test("shared Aiven database requires explicit backup and shared-data acknowledgements", () => {
  const confirmedTarget = {
    confirmation: "aluna",
    backupConfirmed: true,
    acknowledgeSharedData: true,
  };
  assert.throws(
    () => validateDatabaseTarget("aluna", { ...confirmedTarget, backupConfirmed: false }, "aluna"),
    /respaldo previo/u,
  );
  assert.throws(
    () => validateDatabaseTarget("aluna", { ...confirmedTarget, acknowledgeSharedData: false }, "aluna"),
    /reconoce explícitamente/u,
  );
  assert.doesNotThrow(() => validateDatabaseTarget("aluna", confirmedTarget, "aluna"));
  assert.doesNotThrow(() => validateDatabaseTarget(
    "aluna",
    { confirmation: "aluna" },
    "aluna",
    true,
  ));
  assert.throws(
    () => validateDatabaseTarget("aluna", confirmedTarget, "otra"),
    /deben coincidir exactamente/u,
  );
  assert.doesNotThrow(() => validateDatabaseTarget(
    "aluna_evaluation",
    { confirmation: "aluna_evaluation" },
    "aluna_evaluation",
  ));
});

test("shared database preflight accepts only known fixtures and complete generated accounts", () => {
  const people = personRows();
  assert.deepEqual(validateExistingUsers([
    {
      id: "10000000-0000-4000-8000-000000000001",
      name: "Administrador ALUNA",
      email: "admin@aluna.test",
      role: "admin",
      active: 1,
      deleted_at: null,
      phone: "",
      career: "",
      specialty: "",
      license: "",
      email_verified_at: null,
      onboarding: "legacy",
    },
  ], people, true), {
    generatedUsers: 0, knownDemoUsers: 1, confirmedExistingUsers: 0,
  });
  assert.throws(
    () => validateExistingUsers([
      { id: "7b889010-51de-4e31-b864-35d121c87c48", email: "someone@example.com", role: "student" },
    ], people, true),
    /no es seguro exponerlas/u,
  );
  assert.throws(
    () => validateExistingUsers([{
      id: people[0].id, email: people[0].email, role: people[0].role,
    }], people, true),
    /carga parcial/u,
  );
  const knownFixtures = [
    ["10000000-0000-4000-8000-000000000001", "Administrador ALUNA", "admin@aluna.test", "admin", "", "", ""],
    ["10000000-0000-4000-8000-000000000002", "Profesional Demo 1", "profesional1@aluna.test", "professional", "", "Psicología educativa", ""],
    ["10000000-0000-4000-8000-000000000003", "Profesional Demo 2", "profesional2@aluna.test", "professional", "", "Orientación psicológica", ""],
    ["10000000-0000-4000-8000-000000000004", "Estudiante Demo 1", "estudiante1@aluna.test", "student", "Ingeniería Informática", "", ""],
    ["10000000-0000-4000-8000-000000000005", "Estudiante Demo 2", "estudiante2@aluna.test", "student", "Ingeniería Informática", "", ""],
  ].map(([id, name, email, role, career, specialty, license]) => ({
    id, name, email, role, career, specialty, license, phone: "",
    active: 1, deleted_at: null, email_verified_at: null, onboarding: "legacy",
  }));
  const confirmedExtraAccounts = [
    { id: "7b889010-51de-4e31-b864-35d121c87c48", name: "Prueba administración", email: "admin.prueba@example.test", role: "admin", active: 1, deleted_at: null },
    { id: "8c990121-62ef-5f42-c975-46e232d98d59", name: "Prueba estudiante", email: "estudiante.prueba@example.test", role: "student", active: 1, deleted_at: null },
  ];
  assert.throws(
    () => validateExistingUsers([...knownFixtures, ...confirmedExtraAccounts], people, true),
    /no es seguro exponerlas/u,
  );
  assert.deepEqual(validateExistingUsers(
    [...knownFixtures, ...confirmedExtraAccounts],
    people,
    true,
    true,
  ), { generatedUsers: 0, knownDemoUsers: 5, confirmedExistingUsers: 2 });
  assert.throws(
    () => validateExistingUsers(
      [...knownFixtures, ...confirmedExtraAccounts, {
        id: "9d001232-73f0-6043-da86-570343ea6e60",
        name: "Otra cuenta", email: "otra@example.test", role: "student",
        active: 1, deleted_at: null,
      }],
      people,
      true,
      true,
    ),
    /siete cuentas de prueba/u,
  );
});

test("evaluation modules contain the requested volumes and valid relationships", () => {
  const people = personRows();
  const data = buildData(people);
  assert.equal(data.versions.length, 20);
  assert.equal(data.responses.length, 500);
  assert.equal(data.slots.length, 500);
  assert.equal(data.appointments.length, 500);
  assert.equal(data.sessionNotes.length, 40);
  assert.deepEqual(
    new Set(data.appointments.map((appointment) => appointment.status)),
    new Set(["completed", "cancelled", "confirmed"]),
  );
  assert.equal(data.moods.length, 1500);
  assert.equal(data.contentRows.filter((item) => item.kind === "story").length, 50);
  assert.equal(data.contentRows.filter((item) => item.kind === "resource").length, 50);
  assert.ok(data.contentRows.every((item) => item.body.length > 200 && item.url === ""));
  assert.equal(new Set(data.contentRows.filter((item) => item.kind === "story").map((item) => item.body)).size, 50);
  assert.equal(new Set(data.contentRows.filter((item) => item.kind === "resource").map((item) => item.body)).size, 50);
  assert.equal(data.posts.length, 200);
  assert.equal(data.comments.length, 500);
  assert.equal(data.notifications.length, 1000);
  assert.ok(data.responses.every((response) =>
    JSON.parse(response.answers).length === 8 &&
    JSON.parse(response.answers).every((answer) => Number.isInteger(answer) && answer >= 0 && answer <= 3)));
  assert.ok(data.responses.every((response) =>
    data.versions.some((version) => version.id === response.version_id)));
  assert.ok(data.appointments.every((appointment) =>
    data.slots.some((slot) => slot.id === appointment.slot_id)));
});
