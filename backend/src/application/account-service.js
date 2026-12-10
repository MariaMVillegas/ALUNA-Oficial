import { repo } from "../infrastructure/repository.js";
import { transaction } from "../infrastructure/database.js";
import { hashPassword, sqlDate, token } from "../infrastructure/security.js";
import { AppError, ensure } from "../domain/errors.js";
import * as s from "../domain/schemas.js";
import { publicUser } from "./auth-service.js";
import { contact, isDemo, maySignIn, professional } from "../domain/onboarding.js";
import { emailVerification, requireVerificationMail } from "./email-verification-service.js";
import { z } from "zod";

function professionalValues({ firstName, lastName, ...fields }) {
  return { ...fields, first_name: firstName, last_name: lastName, name: `${firstName} ${lastName}` };
}

export const accounts = {
  async list(role) {
    s.role.parse(role);
    return (await repo.execute("account_1", [role])).map(publicUser);
  },
  async create(actor, input) {
    if (input?.role === "professional") {
      const { role, ...fields } = input;
      const values = professionalValues(professional.parse(fields));
      requireVerificationMail();
      const password_hash = await hashPassword(token());
      const user = await transaction(async db => {
        const created = await repo.create("users", {
          ...values, role, active: false, onboarding: "invited", password_hash,
        }, db);
        await repo.audit(actor.id, "account.create_professional", created.id, db);
        return created;
      });
      return { ...publicUser(user), ...await accounts.invite(user.id) };
    }
    const d = s.account.parse(input);
    const { password, ...values } = d;
    const sendActivation = d.role === "admin" && d.active !== false;
    if (sendActivation) requireVerificationMail();
    const user = await transaction(async (db) => {
      const user = await repo.create(
        "users",
        {
          ...values,
          active: d.active ?? true,
          onboarding: "email",
          password_hash: await hashPassword(password),
        },
        db,
      );
      await repo.audit(actor.id, "account.create", user.id, db);
      return user;
    });
    return sendActivation
      ? { ...publicUser(user), ...await accounts.invite(user.id) }
      : publicUser(user);
  },
  async invite(id) {
    s.uuid.parse(id);
    const { delivered } = await emailVerification.begin(id, { managed: true });
    return { delivered };
  },
  async update(actor, id, input) {
    s.uuid.parse(id);
    return transaction(async (db) => {
      // Bloquear administradores siempre en el mismo orden evita desactivar simultáneamente los dos últimos.
      const admins = await repo.execute("account_2", [], db);
      const [u] = await repo.execute("account_3", [id], db);
      ensure(u, 404, "Cuenta no encontrada.");
      const { approveProfessional, ...d } = s.account
        .pick({ name: true, active: true })
        .partial()
        .extend({ email: contact.shape.email.optional(), approveProfessional: z.boolean().optional() })
        .parse(input);
      if (u.role === "professional" && Object.hasOwn(input, "firstName"))
        Object.assign(d, professionalValues(professional.parse({
          firstName: input.firstName, lastName: input.lastName, phone: input.phone,
          specialty: input.specialty, license: input.license, email: input.email,
        })));
      if (u.role === "professional" && d.active === true && !isDemo(u)) {
        ensure(u.email_verified_at && (u.professional_approved_at || approveProfessional === true),
          409, "El correo debe estar verificado y la colegiatura debe estar comprobada.");
        d.professional_approved_at = u.professional_approved_at || sqlDate(Date.now());
      }
      const emailChanged = d.email !== undefined && d.email !== u.email;
      const credentialChanged = u.role === "professional" &&
        ["name", "license", "specialty"].some(key => key in d && d[key] !== u[key]);
      const losesApproval = credentialChanged && !isDemo(u);
      if (emailChanged) {
        ensure(u.id !== actor.id, 409, "Pide a otro administrador que gestione el cambio de tu correo.");
        Object.assign(d, {
          email_verified_at: null, verification_token_hash: null,
          verification_token_expires_at: null, professional_approved_at: null,
          onboarding: u.role === "professional" ? "invited" : "email",
          ...(u.role === "professional" ? { active: false } : {}),
        });
      }
      if (losesApproval) Object.assign(d, { professional_approved_at: null, active: false });
      if (d.active === false) {
        ensure(
          u.id !== actor.id,
          409,
          "No puedes desactivar tu propia cuenta.",
        );
        ensure(
          !(u.role === "admin" && u.active && admins.length <= 1),
          409,
          "Debe quedar al menos un administrador activo.",
        );
      }
      const revokeAccess = d.active === false || emailChanged;
      if (revokeAccess && u.role === "admin" && maySignIn(u))
        ensure(admins.some(admin => admin.id !== u.id && maySignIn(admin)),
          409, "Debe quedar al menos un administrador con acceso.");

      if (revokeAccess) Object.assign(d, {
        verification_token_hash: null,
        verification_token_expires_at: null,
      });
      await repo.update("users", id, d, db);
      if (revokeAccess) {
        await repo.execute("account_4", [id], db);
        await repo.execute("auth_9", [id], db);
        await repo.execute("account_clear_email_changes", [id], db);
      }
      await repo.audit(actor.id, "account.update", id, db);
      return publicUser({ ...u, ...d });
    });
  },
  async remove(actor, id) {
    s.uuid.parse(id);
    try {
      return await transaction(async db => {
        const admins = await repo.execute("account_2", [], db);
        ensure(admins.some(admin => admin.id === actor.id && maySignIn(admin)), 403,
          "Solo un administrador con acceso puede eliminar cuentas.");
        const [user] = await repo.execute("account_delete_target", [id], db);
        ensure(user, 404, "Cuenta no encontrada.");
        ensure(user.id !== actor.id, 409, "No puedes eliminar tu propia cuenta.");
        if (user.role === "admin") {
          const remaining = admins.filter(admin => admin.id !== user.id);
          ensure(remaining.length > 0 && remaining.some(maySignIn), 409,
            "Debe quedar al menos un administrador con acceso.");
        }

        const [dependencies] = await repo.execute("account_delete_dependencies", [id], db);
        const reasons = [
          [dependencies.appointments, "citas"],
          [dependencies.evaluations, "evaluaciones o cuestionarios"],
          [dependencies.wellbeing, "registros de bienestar"],
          [dependencies.community, "contenido o actividad de moderación"],
        ].filter(([present]) => present).map(([, label]) => label);
        ensure(reasons.length === 0, 409,
          `La cuenta tiene registros sujetos a conservación (${reasons.join(", ")}). Puedes desactivar su acceso y conservar el historial.`);

        await repo.execute("account_clear_email_verifications", [id], db);
        await repo.execute("account_clear_likes", [id], db);
        await repo.execute("account_clear_favorites", [id], db);
        await repo.execute("account_clear_notifications", [id], db);
        await repo.execute("account_clear_slots", [id], db);
        await repo.execute("account_preserve_audit", [id], db);
        const result = await repo.execute("account_delete", [id], db);
        ensure(result.affectedRows === 1, 409, "No se pudo confirmar la eliminación de la cuenta.");
        await repo.audit(actor.id, "account.delete", user.id, db);
        return { id: user.id, deleted: true };
      });
    } catch (error) {
      if (error.code === "ER_ROW_IS_REFERENCED_2" || error.errno === 1451)
        throw new AppError(409, "La cuenta sigue vinculada a registros que deben conservarse. Puedes desactivar su acceso.");
      throw error;
    }
  },
};
