import { z } from "zod";
export const password = z
  .string()
  .min(8, "La contraseña requiere al menos 8 caracteres.")
  .max(128);
export const role = z.enum(["student", "professional", "admin"]);
export const credentials = z.object({
  email: z
    .string()
    .trim()
    .email()
    .max(190)
    .transform((v) => v.toLowerCase()),
  password,
});
export const account = credentials.extend({
  name: z.string().trim().min(2).max(120),
  role,
  active: z.boolean().optional(),
});
export const profile = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().max(30).default(""),
  career: z.string().max(120).default(""),
  specialty: z.string().max(120).default(""),
  license: z.string().max(60).default(""),
});
export const mood = z.object({
  mood: z.number().int().min(1).max(5),
  note: z.string().max(4000).default(""),
});
export const post = z.object({
  body: z.string().trim().min(1).max(4000),
  category: z.enum(["Apoyo", "Logros", "Dudas", "Consejos"]).default("Apoyo"),
});
export const content = z.object({
  kind: z.enum(["story", "resource"]),
  title: z.string().trim().min(2).max(180),
  category: z.string().trim().min(1).max(80),
  body: z.string().trim().min(1).max(50000),
  url: z
    .union([
      z.literal(""),
      z.string().regex(/^\/(?:aluna\/audio\/[\w.-]+\.(?:mp3|wav|ogg|m4a)|api\/story-audio\/[\w-]+\.mp3)$/),
      z
        .string()
        .url()
        .max(500)
        .refine((v) => /^https?:\/\//.test(v)),
    ])
    .default(""),
  published: z.boolean().default(true),
});
export const uuid = z.string().uuid();
export const slot = z
  .object({
    starts_at: z.string().datetime(),
    ends_at: z.string().datetime(),
    modality: z.enum(["Videollamada", "Presencial"]),
    location: z.string().max(500).default(""),
  })
  .refine(
    (v) => new Date(v.ends_at) > new Date(v.starts_at),
    "La hora final debe ser posterior al inicio.",
  )
  .refine(
    (v) => new Date(v.starts_at) > new Date(),
    "El horario debe ser futuro.",
  );
