import { z } from "zod";
import { randomUUID } from "node:crypto";
import { ensure } from "../domain/errors.js";
import { uuid } from "../domain/schemas.js";
import { transaction } from "../infrastructure/database.js";
import { repo } from "../infrastructure/repository.js";
import { versions, submissions, assignments, access, forms } from "../infrastructure/questionnaire-repository.js";
import { answer, formQuestion, validAnswer } from "../domain/form-questions.js";

const policy = "questionnaire-sharing-v1";
const json = (value) => typeof value === "string" ? JSON.parse(value) : value;
const text = (max) => z.string().trim().min(1).max(max);
const definition = z.object({
  title: text(180), description: text(500), category: text(80),
  questions: z.array(z.object({ text: text(500), options: z.array(text(180)).min(2).max(10) })).min(1).max(50),
});
const edit = z.object({
  revision: z.number().int().nonnegative(),
  answers: z.array(answer).max(50),
  finish: z.boolean().default(false),
  shareResponses: z.boolean().optional(),
  consentAssignmentId: uuid.optional(),
});
const formFields = z.object({
  title: text(180), description: z.string().max(500),
  audience: z.enum(["individual","all"]),
  studentId: uuid.optional(),
  previousId: uuid.optional(),
  deadline: z.string().datetime().nullable(),
});
const formDefinition = formFields.extend({
  description: text(500),
  questions: z.array(formQuestion).min(1).max(50),
}).refine((d) => d.audience !== "individual" || !!d.studentId, "Selecciona un usuario.");
const draftDefinition = formFields.extend({
  questions: z.array(z.object({
    text: z.string().max(500), required: z.boolean(),
    type: z.enum(["short","long","single","multiple","boolean","rating"]),
    options: z.array(z.string().max(180)).max(12).optional(),
    min: z.number().int().min(0).max(100).optional(),
    max: z.number().int().min(0).max(100).optional(),
  })).min(1).max(50),
});
const reviewListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().trim().max(120).default(""),
  status: z.enum(["", "pending", "in_review", "reviewed"]).default(""),
});
const recipientListQuery = reviewListQuery.extend({
  status: z.enum(["", "pending", "draft", "submitted"]).default(""),
});
const searchPattern = (q) => q ? `%${q.replace(/[!%_]/g, "!$&")}%` : "";
const pageResult = (items, page, pageSize, total) => ({
  items, page, pageSize, total, pages: Math.max(1, Math.ceil(total / pageSize)),
});

const isOpen = (v) => v.state === "published" && (!v.deadline || Date.parse(v.deadline.replace(" ", "T")+"Z") > Date.now());

async function scopedGrant(u, item, version, db, notify = true, automatic = false) {
  const scope = version?.created_by ? "creator" : "team";
  if (scope === "creator") {
    const recipient = await forms.recipient(version.id, u.id, db);
    ensure(recipient?.id && recipient.id === item.recipient_id, 404, "Formulario no disponible.");
  }
  const existing = await repo.query("SELECT id FROM questionnaire_consents WHERE submission_id=? AND active_scope=?", [item.id, scope], db);
  if (existing.length) return;
  const record = await repo.create("questionnaire_consents", {
    submission_id: item.id, scope, policy_version: automatic ? "questionnaire-sharing-v3" : "questionnaire-sharing-v2",
  }, db);
  await repo.audit(u.id, automatic ? "questionnaire.private.team_access" : "questionnaire.private.consent", record.id, db);
  if (scope === "creator" && notify) await repo.notify(version.created_by, "Tienes una respuesta autorizada a un formulario.", db);
}
const review = z.object({
  observation: z.string().trim().max(8000),
  recommendation: z.string().trim().max(5000).default(""),
  activity: z.enum(["", "Respirar conscientemente", "Caminar", "Tomar agua", "Pausa de descanso"]).default(""),
  suggestAppointment: z.boolean().default(false),
  reviewed: z.boolean().default(false),
  share: z.boolean().default(false),
});

async function grant(user, submission, assignmentId, db) {
  const assigned = await assignments.active(user, db);
  ensure(assigned && assigned.id === assignmentId, 409, "La asignación cambió. Revisa a quién deseas autorizar.");
  if (await access.active(submission, assigned.id, db)) return;
  const consent = await repo.create("questionnaire_consents", {
    submission_id: submission, assignment_id: assigned.id, policy_version: policy,
  }, db);
  await repo.audit(user, "questionnaire.private.consent", consent.id, db);
  await repo.notify(assigned.professional_id, "Tienes una evaluación autorizada para revisar.", db);
}

export const questionnaires = {
  async student(u) {
    const [catalog, history, assignment, consents, recommendations, assignedForms] = await Promise.all([
      versions.list(true), submissions.own(u.id), assignments.active(u.id), access.forStudent(u.id), access.shared(u.id), forms.assigned(u.id),
    ]);
    return { catalog, history, assignment: assignment ?? null, consents, recommendations, assignedForms };
  },
  start(u, versionId) {
    uuid.parse(versionId);
    return transaction(async (db) => {
      await assignments.lockUser(u.id, db);
      const version = await versions.get(versionId, db);
      ensure(version && isOpen(version), 404, "Cuestionario no disponible.");
      const recipient = version.created_by ? await forms.recipient(versionId, u.id, db) : null;
      ensure(!version.created_by || recipient, 404, "Cuestionario no disponible.");

      if (recipient) {
        const [previous] = await repo.query("SELECT id FROM questionnaires WHERE recipient_id=?", [recipient.id], db);
        if (previous) return previous;
      } else {
        const completed = await submissions.completed(u.id, version.id, db);
        if (completed) return completed;
      }
      const draft = await submissions.draft(u.id, versionId, db);
      return draft ?? repo.create("questionnaires", {
        user_id: u.id, version_id: versionId, recipient_id: recipient?.id ?? null, state: "draft",
        answers: JSON.stringify(json(version.questions).map(() => null)),
      }, db);
    });
  },
  save(u, id, input) {
    uuid.parse(id);
    const d = edit.parse(input);
    return transaction(async (db) => {
      await assignments.lockUser(u.id, db);
      const item = await submissions.lock(id, u.id, db);
      ensure(item, 404, "Evaluación no encontrada.");
      if (!item.recipient_id) {
        ensure(item.state !== "submitted" && !await submissions.completed(u.id, item.version_id, db),
          409, "Ya respondiste esta versión. Consulta tus respuestas en el historial.");
      }
      ensure(item.state === "draft" && Number(item.revision) === d.revision, 409, "La evaluación cambió. Vuelve a abrirla para recuperar la versión guardada.");
      const version = await versions.get(item.version_id, db);
      ensure(version, 409, "La versión de este cuestionario no está disponible.");
      if (version.created_by) {
        const recipient = await forms.recipient(version.id, u.id, db);
        ensure(recipient?.id && recipient.id === item.recipient_id, 404, "Formulario no disponible.");
        ensure(isOpen(version), 409, "El formulario está cerrado.");
      }
      const questions = json(version.questions);
      ensure(d.answers.length === questions.length && d.answers.every((v,i) => validAnswer(questions[i], v, d.finish)), 400, "Revisa todas las respuestas antes de enviar.");
      const revision = d.revision + 1;
      await repo.update("questionnaires", id, {
        answers: JSON.stringify(d.answers), revision, ...(d.finish ? { state: "submitted", submitted_at: new Date() } : {}),
      }, db);
      if (d.finish && !version.created_by) await scopedGrant(u, item, version, db, false, true);
      else if (d.finish && d.shareResponses) await scopedGrant(u, item, version, db, false);
      if (d.finish && version.created_by) await repo.notify(version.created_by, "Un usuario respondió uno de tus formularios.", db);
      await repo.audit(u.id, d.finish ? "questionnaire.private.submit" : "questionnaire.private.save", id, db);
      return { revision };
    });
  },
  share(u, id, input) {
    uuid.parse(id);
    const { assignmentId } = z.object({ assignmentId: uuid.optional(), consent: z.literal(true) }).parse(input);
    return transaction(async (db) => {
      const item = await submissions.lock(id, u.id, db);
      ensure(item?.state === "submitted", 404, "Evaluación no encontrada.");
      const version = item.version_id ? await versions.get(item.version_id, db) : null;
      if (assignmentId && !version?.created_by) await grant(u.id, id, assignmentId, db);
      else await scopedGrant(u, item, version, db);
    });
  },
  revoke(u, id) {
    uuid.parse(id);
    return transaction(async (db) => {
      const c = await access.owned(id, u.id, db);
      ensure(c, 404, "Autorización no encontrada.");
      if (c.revoked_at) return;
      await repo.update("questionnaire_consents", id, { revoked_at: new Date() }, db);
      await repo.audit(u.id, "questionnaire.private.revoke", id, db);
    });
  },
  async queue(u, input = {}) {
    const { page: requestedPage, pageSize, q, status } = recipientListQuery.parse(input);
    const pattern = searchPattern(q);
    const count = await access.queueCount(u.id, status, pattern);
    const total = Number(count.total);
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(requestedPage, pages);
    const items = await access.queue(u.id, status, pattern, pageSize, (page - 1) * pageSize);
    return pageResult(items, page, pageSize, total);
  },
  async general(input = {}) {
    const { page: requestedPage, pageSize, q, status } = reviewListQuery.parse(input);
    const pattern = searchPattern(q);
    const count = await forms.teamCount(status, pattern);
    const total = Number(count.total);
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(requestedPage, pages);
    const items = await forms.team(status, pattern, pageSize, (page - 1) * pageSize);
    return pageResult(items, page, pageSize, total);
  },
  detail(u, id) {
    uuid.parse(id);
    return transaction(async (db) => {
      const item = await access.reviewable(id, u.id, db);
      ensure(item, 404, "Evaluación no encontrada.");
      await repo.audit(u.id, "questionnaire.private.read", id, db);
      const { user_id, ...detail } = item;
      detail.can_review = item.scope !== "team" || !item.reviewer_id || item.reviewer_id === u.id;
      if (!detail.can_review) detail.observation = null;
      return detail;
    });
  },
  review(u, id, input) {
    uuid.parse(id);
    const d = review.parse(input);
    ensure(!d.share || d.recommendation || d.activity || d.suggestAppointment, 400, "Añade algo que compartir con la persona usuaria.");
    return transaction(async (db) => {
      const item = await access.reviewable(id, u.id, db);
      ensure(item, 404, "Evaluación no encontrada.");
      ensure(item.scope !== "team" || !item.reviewer_id || item.reviewer_id === u.id, 403, "Otro profesional está a cargo de esta revisión.");
      const values = {
        state: d.reviewed ? "reviewed" : "in_review", observation: d.observation, reviewer_id: u.id,
        ...(d.share ? { recommendation: d.recommendation, activity: d.activity,
          suggest_appointment: d.suggestAppointment, shared_at: new Date() } : {}),
      };
      if (item.review_id) await repo.update("questionnaire_reviews", item.review_id, values, db);
      else await repo.create("questionnaire_reviews", {
        consent_id: id, recommendation: "", ...values,
      }, db);
      if (d.share) await repo.notify(item.user_id, "Tienes una recomendación nueva en Cuestionarios.", db);
      await repo.audit(u.id, d.share ? "questionnaire.private.recommend" : "questionnaire.private.review", id, db);
    });
  },
  catalog: () => versions.list(false),
  async admin() {
    const [catalog, people, stats] = await Promise.all([
      versions.list(false), assignments.people(), submissions.statistics(),
    ]);
    return { catalog, people, stats: Number(stats.participants) >= 5 ? stats : null };
  },
  async currentAssignment(studentId) {
    uuid.parse(studentId);
    return assignments.forStudent(studentId);
  },
  saveVersion(u, input) {
    const d = definition.extend({ previousId: uuid.optional() }).parse(input);
    return transaction(async (db) => {
      const id = randomUUID();
      let family_id = id;
      let version = 1;
      if (d.previousId) {
        const previous = await versions.get(d.previousId, db);
        ensure(previous && !previous.created_by, 404, "Cuestionario no encontrado.");
        family_id = previous.family_id;
        const family = await versions.family(family_id, db);
        version = Number(family.at(-1).version) + 1;
      }
      const { previousId, questions, ...data } = d;
      const result = await repo.create("questionnaire_versions", {
        ...data, id, family_id, version, questions: JSON.stringify(questions),
      }, db);
      await repo.audit(u.id, "questionnaire.version.create", id, db);
      return { id: result.id };
    });
  },
  validate(u, id) {
    uuid.parse(id);
    return transaction(async (db) => {
      const version = await versions.get(id, db);
      ensure(version && !version.created_by && version.state === "draft", 409, "La versión ya no está pendiente de validación.");
      await repo.update("questionnaire_versions", id, { state: "validated", validated_by: u.id }, db);
      await repo.audit(u.id, "questionnaire.version.validate", id, db);
    });
  },
  publish(u, id, input) {
    uuid.parse(id);
    const { active } = z.object({ active: z.boolean() }).parse(input);
    return transaction(async (db) => {
      const version = await versions.get(id, db);
      ensure(version && !version.created_by && (active ? ["validated", "inactive"].includes(version.state) : version.state === "published"), 409, "La versión debe estar validada antes de publicarse.");
      if (active) {
        const family = await versions.family(version.family_id, db);
        for (const row of family.filter((item) => item.state === "published")) {
          await repo.update("questionnaire_versions", row.id, { state: "inactive" }, db);
        }
      }
      await repo.update("questionnaire_versions", id, { state: active ? "published" : "inactive" }, db);
      await repo.audit(u.id, active ? "questionnaire.version.publish" : "questionnaire.version.archive", id, db);
    });
  },
  assign(u, input) {
    const { studentId, professionalId } = z.object({ studentId: uuid, professionalId: uuid.nullable() }).parse(input);
    return transaction(async (db) => {
      const [student] = await assignments.lockUser(studentId, db);
      ensure(student?.role === "student", 400, "Usuario no disponible.");
      if (professionalId) {
        const [professional] = await assignments.lockUser(professionalId, db);
        ensure(professional?.role === "professional", 400, "Profesional no disponible.");
        const current = await assignments.active(studentId, db);
        if (current?.professional_id === professionalId) return;
      }
      await repo.query("UPDATE questionnaire_assignments SET ended_at=UTC_TIMESTAMP() WHERE active_student_id=?", [studentId], db);
      if (professionalId) await repo.create("questionnaire_assignments", {
        student_id: studentId, professional_id: professionalId,
      }, db);
      await repo.audit(u.id, "questionnaire.private.assignment", studentId, db);
    });
  },
  myForms: (u) => forms.owned(u.id),
  async form(u, id) {
    uuid.parse(id);
    const form = await forms.detail(id, u.id);
    ensure(form, 404, "Formulario no encontrado.");
    return form;
  },
  students(input = {}) {
    const { q, selectedId } = z.object({
      q: z.string().trim().max(120).default(""),
      selectedId: uuid.optional(),
    }).parse(input);
    const pattern = q ? `%${q.replace(/[!%_]/g, "!$&")}%` : "";
    return forms.students({ pattern, selectedId });
  },
  roster: (u, id, input = {}) => {
    uuid.parse(id);
    return transaction(async (db) => {
      const form = await versions.get(id, db);
      ensure(form?.created_by === u.id, 404, "Formulario no encontrado.");
      const { page: requestedPage, pageSize, q, status } = reviewListQuery.parse(input);
      const pattern = searchPattern(q);
      const count = await forms.recipientsCount(id, u.id, pattern, status);
      const total = Number(count.total);
      const pages = Math.max(1, Math.ceil(total / pageSize));
      const page = Math.min(requestedPage, pages);
      const items = await forms.recipients(
        id, u.id, pattern, status, pageSize, (page - 1) * pageSize,
      );
      return pageResult(items, page, pageSize, total);
    });
  },
  saveForm(u, id, input) {
    if (id) uuid.parse(id);
    const publish = z.boolean().default(false).parse(input?.publish);
    const d = (publish ? formDefinition : draftDefinition).parse(input);
    return transaction(async (db) => {
      const previous = id ? await versions.get(id, db) : null;
      if (id) {
        ensure(previous?.created_by === u.id, 404, "Formulario no encontrado.");
        ensure(previous.state === "draft", 409, "Solo se pueden editar borradores.");
      }
      const formId = id ?? randomUUID();
      let familyId = formId;
      let revision = 1;
      if (!id && d.previousId) {
        const previousVersion = await versions.get(d.previousId, db);
        ensure(previousVersion?.created_by === u.id, 404, "Formulario no encontrado.");
        familyId = previousVersion.family_id;
        const family = await versions.family(familyId, db);
        revision = Number(family.at(-1).version) + 1;
      }
      if (publish && d.deadline) ensure(Date.parse(d.deadline) > Date.now(), 400, "La fecha límite debe ser futura.");
      if (d.audience === "individual" && d.studentId) {
        const [target] = await assignments.lockUser(d.studentId, db);
        ensure(target?.role === "student", 400, "Usuario no disponible.");
      }
      const fields = {
        title: d.title, description: d.description, category: "Formulario profesional", questions: JSON.stringify(d.questions),
        deadline: d.deadline ? new Date(d.deadline) : null, audience: d.audience, target_student_id: d.audience === "individual" ? d.studentId ?? null : null,
        state: publish ? "published" : "draft",
      };
      if (id) await repo.update("questionnaire_versions", id, fields, db);
      else await repo.create("questionnaire_versions", { ...fields, id: formId, family_id: familyId, version: revision, created_by: u.id }, db);
      if (publish) {
        const recipients = await repo.query(
          "SELECT id FROM users WHERE role='student' AND active=1 AND deleted_at IS NULL AND (?='all' OR id=?) FOR UPDATE",
          [d.audience, d.studentId ?? null], db,
        );
        ensure(recipients.length, 400, "No hay usuarios activos para esta asignación.");
        const inserted = await repo.query(
          `INSERT INTO questionnaire_recipients (id,version_id,student_id)
           SELECT UUID(),?,id FROM users
           WHERE role='student' AND active=1 AND deleted_at IS NULL AND (?='all' OR id=?)`,
          [formId, d.audience, d.studentId ?? null], db,
        );
        ensure(inserted.affectedRows === recipients.length, 409, "La lista de destinatarios cambió. Vuelve a intentarlo.");
        await repo.query(
          `INSERT INTO notifications (id,user_id,message)
           SELECT UUID(),student_id,'Tienes un formulario nuevo en Cuestionarios.'
           FROM questionnaire_recipients WHERE version_id=?`,
          [formId], db,
        );
      }
      await repo.audit(u.id, publish ? "questionnaire.private.form.publish" : "questionnaire.private.form.save", formId, db);
      return { id: formId };
    });
  },
  archiveForm(u, id) {
    uuid.parse(id);
    return transaction(async (db) => {
      const form = await versions.get(id, db);
      ensure(form?.created_by === u.id, 404, "Formulario no encontrado.");
      await repo.update("questionnaire_versions", id, { state: "inactive" }, db);
      await repo.audit(u.id, "questionnaire.private.form.archive", id, db);
    });
  },
};
