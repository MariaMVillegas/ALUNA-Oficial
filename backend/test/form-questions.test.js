import test from "node:test";
import assert from "node:assert/strict";
import { formQuestion, validAnswer } from "../src/domain/form-questions.js";

test("valida cada tipo de respuesta y separa borradores de envíos", () => {
  const base = { text: "Pregunta", required: true };
  const cases = [
    [{ ...base, type: "short" }, "Respuesta", " ".repeat(3)],
    [{ ...base, type: "long" }, "Comentario", "a".repeat(1601)],
    [{ ...base, type: "single", options: ["A", "B"] }, 1, 2],
    [{ ...base, type: "multiple", options: ["A", "B"] }, [0, 1], [1, 1]],
    [{ ...base, type: "boolean" }, false, 0],
    [{ ...base, type: "rating", min: 2, max: 7 }, 7, 8],
  ];
  for (const [question, accepted, rejected] of cases) {
    assert.equal(formQuestion.safeParse(question).success, true);
    assert.equal(validAnswer(question, accepted, true), true);
    assert.equal(validAnswer(question, rejected, true), false);
    assert.equal(validAnswer(question, null, false), true);
    assert.equal(validAnswer(question, null, true), false);
    assert.equal(validAnswer({ ...question, required: false }, null, true), true);
  }
});

test("rechaza opciones repetidas y escalas invertidas o demasiado largas", () => {
  const base = { text: "Pregunta", required: false };
  assert.equal(formQuestion.safeParse({ ...base, type: "multiple", options: ["A", " A "] }).success, false);
  assert.equal(formQuestion.safeParse({ ...base, type: "rating", min: 7, max: 2 }).success, false);
  assert.equal(formQuestion.safeParse({ ...base, type: "rating", min: 0, max: 100 }).success, false);
});
