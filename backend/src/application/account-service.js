import { repo } from "../infrastructure/repository.js";
import { transaction } from "../infrastructure/database.js";
import { hashPassword, sqlDate, token } from "../infrastructure/security.js";
import { ensure } from "../domain/errors.js";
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
    return transaction(async (db) => {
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
      return publicUser(user);
    });
  },
  async invite(id) {
    s.uuid.parse(id);
    const { delivered } = await emailVerification.begin(id, { invitation: true });
    return { delivered };
  },
  async update(actor, id, input, remove = false) {
    s.uuid.parse(id);
    return transaction(async (db) => {
      // Bloquear administradores siempre en el mismo orden evita desactivar simultáneamente los dos últimos.
      const admins = await repo.execute("account_2", [], db);
      const [u] = await repo.execute("account_3", [id], db);
      ensure(u, 404, "Cuenta no encontrada.");
      const { approveProfessional, ...d } = remove ? {} : s.account
        .pick({ name: true, active: true })
        .partial()
        .extend({ email: contact.shape.email.optional(), approveProfessional: z.boolean().optional() })
        .parse(input);
      if (!remove && u.role === "professional" && Object.hasOwn(input, "firstName"))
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
      if (remove || d.active === false) {
        ensure(
          id !== actor.id,
          409,
          "No puedes eliminar ni desactivar tu propia cuenta.",
        );
        ensure(
          !(u.role === "admin" && u.active && admins.length <= 1),
          409,
          "Debe quedar al menos un administrador activo.",
        );
      }
      if (emailChanged && u.role === "admin" && maySignIn(u)) {
        const otherAdmins = await Promise.all(admins.filter(({ id: adminId }) => adminId !== id)
          .map(async ({ id: adminId }) => (await repo.execute("account_3", [adminId], db))[0]));
        ensure(otherAdmins.some(maySignIn), 409, "Debe quedar al menos un administrador con acceso.");
      }
      await repo.update(
        "users",
        id,
        remove ? { active: false, deleted_at: new Date() } : d,
        db,
      );
      if (remove || d.active === false || emailChanged)
        await repo.execute("account_4", [id], db);
      if (remove || emailChanged) await repo.execute("auth_9", [id], db);
      await repo.audit(
        actor.id,
        remove ? "account.delete" : "account.update",
        id,
        db,
      );
      return publicUser({ ...u, ...d });
    });
  },
};
