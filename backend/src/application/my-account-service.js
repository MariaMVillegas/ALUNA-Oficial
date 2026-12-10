import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { credentials, profile } from "../domain/schemas.js";
import { ensure } from "../domain/errors.js";
import { maySignIn } from "../domain/onboarding.js";
import { parseAccountPhoto } from "../domain/account-photo.js";
import { repo } from "../infrastructure/repository.js";
import { transaction } from "../infrastructure/database.js";
import { requireMail, sendVerification } from "../infrastructure/mail.js";
import { digest, token, verifyPassword } from "../infrastructure/security.js";
import { publicUser } from "./auth-service.js";

const professionalColumns = {
  professionalDescription: "professional_description",
  professionalHeadline: "professional_headline",
  professionalEducation: "professional_education",
  professionalExperience: "professional_experience",
  professionalCareAreas: "professional_care_areas",
};
const update = profile.pick({ name: true, phone: true, career: true }).partial().extend({
  professionalDescription: z.string().trim().max(500, "La descripción admite hasta 500 caracteres.").optional(),
  professionalHeadline: z.string().trim().max(120, "La frase admite hasta 120 caracteres.").optional(),
  professionalEducation: z.string().trim().max(1200).optional(),
  professionalExperience: z.string().trim().max(1200).optional(),
  professionalCareAreas: z.string().trim().max(1000).optional(),
  photo: z.string().min(4).max(2796204).regex(/^[A-Za-z0-9+/]+={0,2}$/).nullable().optional(),
}).strict();
const emailRequest = z.object({ email: credentials.shape.email, currentPassword: z.string().min(1).max(128) });
const emailConfirmation = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/), code: z.string().regex(/^\d{6}$/) });
const expiryMinutes = 10;
const codeHash = (key, code) => createHmac("sha256", key).update(code).digest();
const credentialsHash = (user) => digest(`${user.email}\n${user.password_hash}`);

async function lockedUser(id, db) {
  const [user] = await repo.execute("account_3", [id], db);
  ensure(maySignIn(user), 401, "Inicia sesión para continuar.");
  return user;
}

async function account(user, db) {
  const [extra] = await repo.query("SELECT * FROM account_profiles WHERE user_id=?", [user.id], db);
  return {
    ...publicUser({ ...user, has_photo: !!extra?.photo }),
    ...Object.fromEntries(Object.entries(professionalColumns).map(([key, column]) =>
      [key, user.role === "professional" ? extra?.[column] ?? "" : ""])),
    photo: extra?.photo?.toString("base64") ?? null,
  };
}

async function checkEmail(email, id, db) {
  const [owner] = await repo.query("SELECT id FROM users WHERE email=?", [email], db);
  ensure(!owner || owner.id === id, 409, "No se puede usar ese correo.");
}

export const myAccount = {
  async photo(id) {
    const [profile] = await repo.query("SELECT photo FROM account_profiles WHERE user_id=?", [id]);
    return profile?.photo;
  },
  async get(id) {
    const [user] = await repo.execute("auth_4", [id]);
    ensure(maySignIn(user), 401, "Inicia sesión para continuar.");
    return account(user);
  },
  async save(id, input) {
    const { name, phone, career, photo, ...professionalFields } = update.parse(input);
    const image = parseAccountPhoto(photo);
    return transaction(async (db) => {
      const user = await lockedUser(id, db);
      const professional = user.role === "professional";
      ensure(professional || Object.keys(professionalFields).length === 0,
        403, "Solo los profesionales pueden editar esos campos.");
      const basic = Object.fromEntries(Object.entries({ name: professional ? undefined : name, phone, career })
        .filter(([, value]) => value !== undefined));
      await repo.update("users", id, basic, db);
      const changes = Object.entries(professionalFields).map(([key, value]) => [professionalColumns[key], value]);
      if (image !== undefined) changes.push(["photo", image]);
      if (changes.length) {
        await repo.query("INSERT IGNORE INTO account_profiles (user_id) VALUES (?)", [id], db);
        const fields = changes.map(([column]) => `${column}=?`);
        await repo.query(`UPDATE account_profiles SET ${fields.join(",")} WHERE user_id=?`, [...changes.map(([, value]) => value), id], db);
      }
      return account({ ...user, ...basic }, db);
    });
  },
  async requestEmail(id, input) {
    const { email, currentPassword } = emailRequest.parse(input);
    requireMail();
    const [initial] = await repo.execute("auth_5", [id]);
    ensure(initial && await verifyPassword(currentPassword, initial.password_hash), 400, "La contraseña actual es incorrecta.");
    const raw = token();
    const hash = digest(raw);
    const code = String(randomInt(1000000)).padStart(6, "0");
    await transaction(async (db) => {
      const user = await lockedUser(id, db);
      ensure(credentialsHash(user) === credentialsHash(initial), 409, "Tus credenciales cambiaron. Inténtalo otra vez.");
      ensure(user.email !== email, 400, "Ingresa un correo diferente.");
      await checkEmail(email, id, db);
      const [recent] = await repo.query("SELECT user_id FROM account_email_changes WHERE user_id=? AND created_at>UTC_TIMESTAMP()-INTERVAL 1 MINUTE", [id], db);
      ensure(!recent, 429, "Espera un minuto antes de solicitar otro código.");
      await repo.query("DELETE FROM account_email_changes WHERE user_id=?", [id], db);
      await repo.query("INSERT INTO account_email_changes (user_id,new_email,credentials_hash,token_hash,code_hash,expires_at) VALUES (?,?,?,?,?,UTC_TIMESTAMP()+INTERVAL 10 MINUTE)",
        [id, email, credentialsHash(user), hash, codeHash(raw, code).toString("hex")], db);
    });
    try {
      await sendVerification({ email, name: initial.name, code, expiresMinutes: expiryMinutes });
    } catch (error) {
      await repo.query("UPDATE account_email_changes SET expires_at=UTC_TIMESTAMP() WHERE user_id=? AND token_hash=?", [id, hash]);
      throw error;
    }
    return { email, token: raw };
  },
  async confirmEmail(id, sessionToken, input) {
    const { token: raw, code } = emailConfirmation.parse(input);
    const result = await transaction(async (db) => {
      const user = await lockedUser(id, db);
      const [pending] = await repo.query("SELECT * FROM account_email_changes WHERE user_id=? AND token_hash=? AND expires_at>UTC_TIMESTAMP() AND attempts<5", [id, digest(raw)], db);
      ensure(pending && pending.credentials_hash === credentialsHash(user), 400, "El código ya no es válido. Solicita otro.");
      if (!timingSafeEqual(codeHash(raw, code), Buffer.from(pending.code_hash, "hex"))) {
        await repo.query("UPDATE account_email_changes SET attempts=attempts+1 WHERE user_id=?", [id], db);
        return null;
      }
      await checkEmail(pending.new_email, id, db);
      await repo.query("UPDATE users SET email=?,email_verified_at=UTC_TIMESTAMP() WHERE id=?", [pending.new_email, id], db);
      await repo.query("DELETE FROM account_email_changes WHERE user_id=?", [id], db);
      await repo.query("DELETE FROM sessions WHERE user_id=? AND token_hash<>?", [id, digest(sessionToken)], db);
      await repo.execute("auth_9", [id], db);
      await repo.audit(id, "account.change_email", id, db);
      return account({ ...user, email: pending.new_email, email_verified_at: true }, db);
    });
    ensure(result, 400, "El código ingresado es incorrecto.");
    return result;
  },
};
