import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { ensure } from "../domain/errors.js";
import { matchingPasswords, mismatch, newPassword } from "../domain/onboarding.js";
import { credentials } from "../domain/schemas.js";
import { transaction } from "../infrastructure/database.js";
import { requireMail, sendVerification } from "../infrastructure/mail.js";
import { repo } from "../infrastructure/repository.js";
import { digest, hashPassword, sqlDate, token, verifyPassword } from "../infrastructure/security.js";

const minute = 60000;
function otpLimit(name, fallback, min, max) {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value >= min && value <= max ? value : fallback;
}
const expiration = () => otpLimit("EMAIL_OTP_EXPIRATION_MINUTES", 10, 1, 10);
const attempts = () => otpLimit("EMAIL_OTP_MAX_ATTEMPTS", 5, 1, 5);
const cooldown = () => otpLimit("EMAIL_OTP_RESEND_SECONDS", 60, 60, 3600) * 1000;
const bearer = z.string().regex(/^[a-f0-9]{64}$/);
const challenge = z.object({ verificationToken: bearer });
const verifyInput = challenge.extend({ code: z.string().regex(/^\d{6}$/) });
const correctionInput = challenge.extend(credentials.shape);
const asTime = value => value ? Date.parse(value.replace(" ", "T") + "Z") : 0;
const timestamp = value => new Date(value).toISOString().slice(0, -1).replace("T", " ");

function secret() {
  const key = process.env.EMAIL_OTP_SECRET;
  ensure(key && Buffer.byteLength(key) >= 32, 503, "La verificación por correo no está configurada.");
  return key;
}

export function requireVerificationMail() {
  secret();
  requireMail();
}

const codeHash = (id, code) => createHmac("sha256", secret()).update(`${id}:${code}`).digest();
const adminLinkToken = id => createHmac("sha256", secret()).update(`admin-activation:${id}`).digest("hex");
const byId = async (id, db) => (await repo.execute("account_3", [id], db))[0];

export function managedVerificationEligible(user) {
  if (!user || user.email_verified_at) return false;
  return Boolean(
    (user.role === "professional" && user.onboarding === "invited" && !user.active) ||
    (user.role === "student" && user.onboarding === "email" && user.active) ||
    (user.role === "admin" && user.onboarding !== "invited" && user.active),
  );
}

async function byToken(raw, db) {
  const hash = digest(raw);
  const [candidate] = await repo.execute("verification_owner", [hash], db);
  const user = candidate && await byId(candidate.id, db);
  ensure(user && user.verification_token_hash === hash && !user.email_verified_at &&
    asTime(user.verification_token_expires_at) > Date.now() &&
    (user.onboarding === "invited" ? !user.active : user.active),
  400, "La solicitud ha vencido. Inicia sesión de nuevo o solicita otra invitación.");
  return user;
}

const latest = async (userId, db) => (await repo.execute("verification_latest", [userId], db))[0];

function pending(user, raw, item, delivered) {
  return {
    pending: true, email: user.email, verificationToken: raw, delivered,
    requiresPassword: user.onboarding === "invited",
    expiresAt: asTime(item?.expires_at),
    resendAt: item ? asTime(item.created_at) + cooldown() : 0,
  };
}

async function reserve(user, db, { raw, email } = {}) {
  requireVerificationMail();
  const now = Date.now();
  const previous = await latest(user.id, db);
  ensure(!previous || asTime(previous.created_at) + cooldown() <= now, 429, "Espera antes de pedir otro código.");
  const destination = email || user.email;
  const [quota] = await repo.execute("verification_quota", [user.id, destination], db);
  ensure(Number(quota.total) < 5, 429, "Se alcanzó el límite de envíos. Inténtalo más tarde.");
  const id = randomUUID();
  const linkToken = user.role === "admin" ? adminLinkToken(id) : raw;
  let code;
  do {
    code = String(randomInt(1000000)).padStart(6, "0");
  } while (previous && codeHash(previous.id, code).toString("hex") === previous.code_hash);
  const expiresMinutes = expiration();
  const item = { created_at: timestamp(now), expires_at: timestamp(now + expiresMinutes * minute) };
  await repo.execute("verification_consume_all", [user.id], db);
  await repo.insert("email_verifications", {
    id, user_id: user.id, email: destination, code_hash: codeHash(id, code).toString("hex"), ...item,
  }, db);
  await repo.update("users", user.id, {
    ...(email ? { email } : {}),
    verification_token_hash: digest(linkToken),
    verification_token_expires_at: sqlDate(now + 60 * minute),
  }, db);
  return {
    id, code, email: destination, name: user.first_name || user.name, expiresMinutes,
    activation: user.onboarding === "invited" || user.role === "admin" ? linkToken : undefined,
    requiresPassword: user.onboarding === "invited",
    response: pending({ ...user, email: destination }, linkToken, item, false),
  };
}

async function deliver(reservation) {
  if (!reservation.id) return reservation.response;
  try {
    await sendVerification(reservation);
  } catch {
    await repo.execute("verification_consume", [reservation.id]);
    return reservation.response;
  }
  await repo.execute("verification_sent", [reservation.id]);
  return { ...reservation.response, delivered: true };
}

export const emailVerification = {
  async status(input) {
    const { verificationToken: raw } = challenge.parse(input);
    return transaction(async db => {
      const user = await byToken(raw, db);
      ensure(user.onboarding === "invited" || user.role === "admin", 400, "La invitación no es válida.");
      const item = await latest(user.id, db);
      return pending(user, raw, item, !!item?.sent_at && !item.consumed_at);
    });
  },
  async begin(id, { managed = false, password } = {}) {
    const raw = token();
    return deliver(await transaction(async db => {
      const user = await byId(id, db);
      ensure(user && !user.email_verified_at && (managed
        ? managedVerificationEligible(user)
        : user.active && user.onboarding !== "invited" && await verifyPassword(password, user.password_hash)),
      409, "Esta cuenta no está pendiente de verificación.");
      // Un inicio de sesión válido reanuda el último envío, sin duplicar correos.
      if (!managed) {
        const previous = await latest(id, db);
        if (previous && asTime(previous.expires_at) > Date.now()) {
          if (user.role === "admin") {
            const linkToken = adminLinkToken(previous.id);
            if (user.verification_token_hash === digest(linkToken) &&
                asTime(user.verification_token_expires_at) > Date.now())
              return { response: pending(user, linkToken, previous, !!previous.sent_at && !previous.consumed_at) };
          }
          await repo.update("users", id, {
            verification_token_hash: digest(raw),
            verification_token_expires_at: sqlDate(Date.now() + 60 * minute),
          }, db);
          return { response: pending(user, raw, previous, !!previous.sent_at && !previous.consumed_at) };
        }
      }
      return reserve(user, db, { raw });
    }));
  },
  async resend(input) {
    const { verificationToken: raw } = challenge.parse(input);
    return deliver(await transaction(async db => {
      const user = await byToken(raw, db);
      return reserve(user, db, { raw });
    }));
  },
  async correct(input) {
    const { verificationToken, email, password } = correctionInput.parse(input);
    return deliver(await transaction(async db => {
      const user = await byToken(verificationToken, db);
      ensure(user.role === "student" && await verifyPassword(password, user.password_hash),
        403, "No pudimos confirmar la contraseña de esta cuenta.");
      ensure(email !== user.email, 400, "Ingresa un correo diferente.");
      return reserve(user, db, { raw: token(), email });
    }));
  },
  async verify(input, invitation = false) {
    const { verificationToken, code, password } = (invitation
      ? verifyInput.extend(newPassword.shape).refine(matchingPasswords, mismatch)
      : verifyInput).parse(input);
    const verified = await transaction(async db => {
      const user = await byToken(verificationToken, db);
      ensure((user.onboarding === "invited") === invitation, 400, "Usa la pantalla de verificación de tu cuenta.");
      const item = await latest(user.id, db);
      ensure(item?.sent_at && !item.consumed_at && item.email === user.email && item.attempts < attempts() &&
        asTime(item.expires_at) > Date.now(), 400, "El código ya no es válido. Solicita otro.");
      if (!timingSafeEqual(codeHash(item.id, code), Buffer.from(item.code_hash, "hex"))) {
        await repo.execute("verification_attempt", [item.id], db);
        return false;
      }
      await repo.execute("verification_consume", [item.id], db);
      await repo.update("users", user.id, {
        email_verified_at: sqlDate(Date.now()),
        verification_token_hash: null,
        verification_token_expires_at: null,
        ...(invitation ? { password_hash: await hashPassword(password) } : {}),
      }, db);
      await repo.audit(user.id, invitation ? "account.accept_invite" : "account.verify_email", user.id, db);
      return true;
    });
    ensure(verified, 400, "El código ingresado es incorrecto.");
    return { verified: true };
  },
};
