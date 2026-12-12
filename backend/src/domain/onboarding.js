import { z } from "zod";
import { credentials, password } from "./schemas.js";

const personName = (label, max) => z.string({ error: `Ingresa tus ${label}.` })
  .transform(value => value.normalize("NFC").trim().replace(/\s+/gu, " "))
  .pipe(z.string().max(max).regex(/^\p{L}[\p{L}\p{M}]*(?:[ '’\-]\p{L}[\p{L}\p{M}]*)*$/u,
    `Ingresa ${label} válidos.`));

export const contact = z.object({
  firstName: personName("nombres", 60),
  lastName: personName("apellidos", 59),
  email: credentials.shape.email,
  phone: z.string({ error: "Ingresa tu celular." })
    .transform(value => value.replace(/[\s()-]/g, ""))
    .pipe(z.string().regex(/^(?:\+51)?9\d{8}$/, "Ingresa un celular peruano de 9 dígitos."))
    .transform(value => `+51${value.slice(-9)}`),
});

export const matchingPasswords = ({ password: value, confirmPassword }) => value === confirmPassword;
export const mismatch = { path: ["confirmPassword"], message: "Las contraseñas no coinciden." };
export const newPassword = z.object({ password, confirmPassword: z.string() });
export const registration = contact.extend(newPassword.shape).extend({
  accepted: z.literal(true, { error: "Acepta los términos y la política de privacidad." }),
}).strict().refine(matchingPasswords, mismatch);

export const professional = contact.extend({
  specialty: z.string().trim().min(2).max(120),
  license: z.string().trim().min(2).max(60),
}).strict();

export const termsVersion = "2026-12-05";
const demos = {
  "admin@aluna.test": "admin",
  "profesional1@aluna.test": "professional",
  "profesional2@aluna.test": "professional",
  "estudiante1@aluna.test": "student",
  "estudiante2@aluna.test": "student",
};

function allowLocalDemos() {
  const setting = process.env.ALUNA_DEV_DEMO_ACCOUNTS ?? "true";
  return process.env.NODE_ENV === "development" && setting === "true";
}

export const demoAccountsEnabled = allowLocalDemos;

export const isDemo = user => allowLocalDemos() && user.onboarding === "legacy" &&
  Object.hasOwn(demos, user.email) && demos[user.email] === user.role;

export const demoProfessionalsEnabled = () => Number(allowLocalDemos());

export const maySignIn = user => user && user.active && !user.deleted_at &&
  (isDemo(user) || (user.email_verified_at &&
    (user.role !== "professional" || user.professional_approved_at)));
