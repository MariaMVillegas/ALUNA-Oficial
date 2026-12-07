import test from "node:test";
import assert from "node:assert/strict";
import {
  hashPassword,
  verifyPassword,
} from "../src/infrastructure/security.js";
import { account, slot, mood, content } from "../src/domain/schemas.js";
test("las contraseñas tienen sal y se verifican sin texto plano", async () => {
  const a = await hashPassword("Secreto-123"),
    b = await hashPassword("Secreto-123");
  assert.notEqual(a, b);
  assert.ok(await verifyPassword("Secreto-123", a));
  assert.equal(await verifyPassword("incorrecta", a), false);
});
test("validación rechaza roles, contraseñas y estados inválidos", () => {
  assert.equal(
    account.safeParse({
      name: "Ana",
      email: "ana@test.com",
      password: "123",
      role: "admin",
    }).success,
    false,
  );
  assert.equal(mood.safeParse({ mood: 6 }).success, false);
  assert.equal(
    account.safeParse({
      name: "Ana",
      email: "ana@test.com",
      password: "Password1",
      role: "root",
    }).success,
    false,
  );
});
test("un horario no puede terminar antes de empezar", () => {
  assert.equal(
    slot.safeParse({
      starts_at: "2099-01-01T12:00:00Z",
      ends_at: "2099-01-01T11:00:00Z",
      modality: "Presencial",
    }).success,
    false,
  );
});
test("los enlaces de contenido no aceptan javascript", () => {
  assert.equal(
    content.safeParse({
      kind: "resource",
      title: "Prueba",
      category: "General",
      body: "Texto",
      url: "javascript:alert(1)",
    }).success,
    false,
  );
});
