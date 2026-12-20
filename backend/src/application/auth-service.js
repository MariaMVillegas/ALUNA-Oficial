import { repo } from "../infrastructure/repository.js";
import { transaction } from "../infrastructure/database.js";
import {
  hashPassword,
  verifyPassword,
  token,
  digest,
  sqlDate,
} from "../infrastructure/security.js";
import { sendReset, requireMail } from "../infrastructure/mail.js";
import { ensure } from "../domain/errors.js";
import * as s from "../domain/schemas.js";
import { z } from "zod";
import { isDemo, maySignIn, registration, termsVersion } from "../domain/onboarding.js";
import { emailVerification, requireVerificationMail } from "./email-verification-service.js";
export const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  active: !!u.active,
  phone: u.phone,
  career: u.career,
  specialty: u.specialty,
  license: u.license,
  hasPhoto: !!u.has_photo,
  firstName: u.first_name,
  lastName: u.last_name,
  emailVerified: !!u.email_verified_at,
  approved: !!u.professional_approved_at,
  invitationPending: u.onboarding === "invited" && !u.email_verified_at,
  accessEnabled: !!maySignIn(u),
  demo: isDemo(u),
});
async function session(user, remember, db) {
  // The digest binds the original absolute limit to this session's random token.
  const limit = Date.now() + (remember ? 30 : 1) * 86400000;
  const raw = limit + "." + token();
  await repo.insert("sessions", {
    token_hash: digest(raw),
    user_id: user.id,
    expires_at: sqlDate(Date.now() + 20 * 60_000),
  }, db);
  return { user: { ...publicUser(user), idleSeconds: 1200, sessionId: digest(raw).slice(0, 24) }, token: raw, remember };
}
export const auth = {
  async register(input) {
    const data = registration.parse(input);
    requireVerificationMail();
    const user = await repo.create("users", {
      name: `${data.firstName} ${data.lastName}`,
      first_name: data.firstName,
      last_name: data.lastName,
      email: data.email,
      phone: data.phone,
      role: "student",
      active: true,
      onboarding: "email",
      terms_accepted_at: sqlDate(Date.now()),
      terms_version: termsVersion,
      password_hash: await hashPassword(data.password),
    });
    return emailVerification.begin(user.id, { password: data.password });
  },
  async login(input) {
    const data = s.credentials
      .extend({ remember: z.boolean().optional() })
      .parse(input);
    const [user] = await repo.execute("auth_1", [data.email]);
    ensure(
      user && (await verifyPassword(data.password, user.password_hash)),
      401,
      "Correo o contraseña incorrectos. Si tienes una invitación profesional, abre el enlace de activación de tu correo.",
    );
    if (maySignIn(user)) return transaction(async db => {
      const [current] = await repo.execute("account_3", [user.id], db);
      ensure(maySignIn(current) && current.email === user.email && current.password_hash === user.password_hash,
        403, "Tu cuenta o tus credenciales cambiaron. Inicia sesión de nuevo.");
      return session({ ...current, has_photo: user.has_photo }, data.remember, db);
    });
    if (user.active && !user.email_verified_at && user.onboarding !== "invited")
      return emailVerification.begin(user.id, { password: data.password });
    ensure(user.active && !user.deleted_at, 403, "Tu cuenta está inactiva. Contacta al administrador.");
    ensure(user.email_verified_at, 403, "Abre el enlace de activación que recibiste por correo.");
    ensure(false, 403, "Tu cuenta profesional está pendiente de aprobación. Inténtalo más tarde.");
  },
  async current(raw) {
    // Older cookies lack an idle deadline and require a fresh login.
    if (typeof raw !== "string" || !/^\d{13}\.[a-f0-9]{64}$/.test(raw)) return null;
    const [user] = await repo.execute("auth_2", [digest(raw)]);
    return maySignIn(user) ? { ...publicUser(user), idleSeconds: Number(user.idle_seconds), sessionId: digest(raw).slice(0, 24) } : null;
  },
  async activity(raw, ageSeconds) {
    const limit = Number(raw.split(".")[0]);
    const age = z.number().int().min(0).max(1199).parse(ageSeconds);
    const result = await repo.execute("auth_activity", [sqlDate(limit), 1200 - age, digest(raw)]);
    ensure(result.affectedRows, 401, "Inicia sesión para continuar.");
  },
  async logout(raw) {
    if (raw) await repo.execute("auth_3", [digest(raw)]);
  },
  async profile(user, input) {
    const data = s.profile.parse(input);
    if (user.role === "professional") {
      delete data.name;
      delete data.specialty;
      delete data.license;
    }
    await repo.update("users", user.id, data);
    return publicUser({ ...(await repo.execute("auth_4", [user.id]))[0], has_photo: user.hasPhoto });
  },
  async password(user, input) {
    const d = z
      .object({ currentPassword: z.string().max(128), password: s.password })
      .parse(input);
    const [u] = await repo.execute("auth_5", [user.id]);
    ensure(
      await verifyPassword(d.currentPassword, u.password_hash),
      400,
      "La contraseña actual es incorrecta.",
    );
    await transaction(async (db) => {
      await repo.update(
        "users",
        user.id,
        { password_hash: await hashPassword(d.password) },
        db,
      );
      await repo.execute("auth_6", [user.id], db);
      await repo.audit(user.id, "password.change", user.id, db);
    });
  },
  async recover(input) {
    requireMail();
    const email = z
      .string()
      .email()
      .transform((v) => v.toLowerCase())
      .parse(input.email);
    const resetToken = await transaction(async db => {
      const [candidate] = await repo.execute("auth_7", [email], db);
      if (!candidate) return;
      const [u] = await repo.execute("account_3", [candidate.id], db);
      if (!maySignIn(u) || u.email !== candidate.email) return;
      const raw = token();
      await repo.insert("password_resets", {
        token_hash: digest(raw),
        user_id: u.id,
        expires_at: sqlDate(Date.now() + 1800000),
      }, db);
      return raw;
    });
    if (resetToken) await sendReset(email, resetToken);
    return {
      message: "Si la cuenta está activa, recibirás instrucciones por correo.",
    };
  },
  async reset(input) {
    const d = z
      .object({ token: z.string().length(64), password: s.password })
      .parse(input);
    await transaction(async (db) => {
      const [candidate] = await repo.execute("auth_reset_owner", [digest(d.token)], db);
      const [user] = candidate ? await repo.execute("account_3", [candidate.user_id], db) : [];
      ensure(maySignIn(user), 400, "El enlace es inválido o ha vencido.");
      const [r] = await repo.execute("auth_8", [digest(d.token)], db);
      ensure(r, 400, "El enlace es inválido o ha vencido.");
      await repo.update(
        "users",
        r.user_id,
        { password_hash: await hashPassword(d.password) },
        db,
      );
      await repo.execute("auth_9", [r.user_id], db);
      await repo.execute("auth_10", [r.user_id], db);
    });
  },
};
