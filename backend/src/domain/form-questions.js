import { z } from "zod";

const label = z.string().trim().min(1).max(500);
const base = { text: label, required: z.boolean() };
const options = z.array(z.string().trim().min(1).max(180)).min(2).max(12)
  .refine((items) => new Set(items).size === items.length, "Las opciones deben ser distintas.");
export const formQuestion = z.discriminatedUnion("type", [
  z.object({ ...base, type: z.literal("short") }),
  z.object({ ...base, type: z.literal("long") }),
  z.object({ ...base, type: z.literal("single"), options }),
  z.object({ ...base, type: z.literal("multiple"), options }),
  z.object({ ...base, type: z.literal("boolean") }),
  z.object({ ...base, type: z.literal("rating"), min: z.number().int().min(0).max(99), max: z.number().int().min(1).max(100) }),
]).refine((q) => q.type !== "rating" || (q.max > q.min && q.max - q.min <= 20), "La escala debe tener entre 2 y 21 valores.");

export const answer = z.union([
  z.number().int(), z.string().max(1600), z.boolean(), z.array(z.number().int()).max(12), z.null(),
]);

export function validAnswer(question, value, submitted) {
  if (value === null) return !submitted || question.required === false;
  const option = (item) => Number.isInteger(item) && item >= 0 && item < question.options.length;
  switch (question.type ?? "single") {
    case "short": case "long":
      return typeof value === "string" && !!value.trim() && value.length <= (question.type === "short" ? 250 : 1600);
    case "single": return option(value);
    case "multiple": return Array.isArray(value) && value.length > 0 && value.every(option) && new Set(value).size === value.length;
    case "boolean": return typeof value === "boolean";
    case "rating": return Number.isInteger(value) && value >= question.min && value <= question.max;
    default: return false;
  }
}
