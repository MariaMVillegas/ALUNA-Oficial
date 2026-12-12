import { http } from "../infrastructure/http";
import type { PageResult } from "../domain/models";

export type QuestionType = "short" | "long" | "single" | "multiple" | "boolean" | "rating";
export type Answer = number | string | boolean | number[] | null;
export type Question = { text: string; options?: string[]; type?: QuestionType; required?: boolean; min?: number; max?: number };
export type Definition = { title: string; description: string; category: string; questions: Question[] };
export type Version = Omit<Definition, "questions"> & {
  id: string; family_id: string; version: number; questions: Question[] | string;
  state: "draft" | "validated" | "published" | "inactive";
};
export type Submission = {
  id: string; version_id: string | null; title: string | null; category: string | null;
  questions: Question[] | string | null; answers: Answer[] | string;
  creator_name: string | null; deadline: string | null;
  state: "draft" | "submitted"; revision: number; created_at: string; submitted_at: string | null;
};
export type Assignment = { id: string; professional_id: string; name: string };
export type Consent = { id: string; submission_id: string; assignment_id: string | null; scope: "team" | "creator" | "assignment"; name: string | null; revoked_at: string | null; ended_at: string | null };
export type QueueItem = Pick<Submission, "id" | "title" | "created_at" | "submitted_at"> & {
  consent_id: string; name: string; review_state: "pending" | "in_review" | "reviewed";
};
type Recommendation = { id: string; id_subm: string; recommendation: string; activity: string; suggest_appointment: boolean; shared_at: string };
type ReviewDetail = Submission & Omit<Recommendation, "id" | "id_subm"> & { observation: string | null; review_state: QueueItem["review_state"] | null; can_review: boolean };
type Person = { id: string; name: string; role: "student" | "professional" };
export type StudentEvaluations = {
  catalog: Version[]; history: Submission[]; assignment: Assignment | null; consents: Consent[]; recommendations: Recommendation[];
  assignedForms: AssignedForm[];
};
type AssignedForm = { id: string; recipient_id: string; title: string; description: string; creator_name: string; assigned_at: string; deadline: string | null; state: Version["state"]; response_state: "pending" | "draft" | "submitted"; submission_id: string | null };
export type ProfessionalForm = Version & { audience: "individual" | "all"; target_student_id: string | null; target_name: string | null; deadline: string | null; created_at: string; assigned_count: number; responded_count: number };
export type FormInput = { title: string; description: string; questions: Question[]; audience: "individual" | "all"; studentId?: string; previousId?: string; deadline: string | null; publish: boolean };
type Recipient = { name: string; career: string; assigned_at: string; submitted_at: string | null; response_state: AssignedForm["response_state"]; consent_id: string | null };

export const evaluationService = {
  student: () => http<StudentEvaluations>("/evaluations/student"),
  start: (versionId: string) => http<{ id: string }>("/evaluations/drafts", "POST", { versionId }),
  save: (id: string, input: { revision: number; answers: Answer[]; finish: boolean; shareResponses?: boolean }) =>
    http<{ revision: number }>("/evaluations/drafts/" + id, "PATCH", input),
  share: (id: string) => http("/evaluations/consents/" + id, "POST", { consent: true }),
  revoke: (id: string) => http("/evaluations/consents/" + id, "DELETE"),
  queue: (options: { page: number; pageSize: number; q: string; status: string }) => {
    const query = new URLSearchParams({
      page: String(options.page), pageSize: String(options.pageSize), q: options.q, status: options.status,
    });
    return http<PageResult<QueueItem>>("/evaluations/reviews?" + query);
  },
  general: (options: { page: number; pageSize: number; q: string; status: string }) => {
    const query = new URLSearchParams({
      page: String(options.page), pageSize: String(options.pageSize), q: options.q, status: options.status,
    });
    return http<PageResult<QueueItem & { career: string }>>("/evaluations/general?" + query);
  },
  forms: () => http<ProfessionalForm[]>("/evaluations/forms"),
  formStudents: (q = "", selectedId = "") => {
    const query = new URLSearchParams({ q });
    if (selectedId) query.set("selectedId", selectedId);
    return http<{ id: string; name: string; career: string }[]>("/evaluations/form-students?" + query);
  },
  assignmentStudents: (q = "", selectedId = "") => {
    const query = new URLSearchParams({ q });
    if (selectedId) query.set("selectedId", selectedId);
    return http<{ id: string; name: string; career: string }[]>("/evaluations/assignment-students?" + query);
  },
  currentAssignment: (studentId: string) =>
    http<{ professional_id: string } | null>("/evaluations/assignments/" + studentId),
  saveForm: (id: string | undefined, input: FormInput) => http<{ id: string }>(id ? "/evaluations/forms/" + id : "/evaluations/forms", id ? "PUT" : "POST", input),
  archiveForm: (id: string) => http("/evaluations/forms/" + id + "/archive", "PATCH", {}),
  recipients: (id: string, options: { page: number; pageSize: number; q: string; status: string }) => {
    const query = new URLSearchParams({
      page: String(options.page), pageSize: String(options.pageSize), q: options.q, status: options.status,
    });
    return http<PageResult<Recipient>>("/evaluations/forms/" + id + "/recipients?" + query);
  },
  detail: (id: string) => http<ReviewDetail>("/evaluations/reviews/" + id),
  review: (id: string, input: unknown) => http("/evaluations/reviews/" + id, "PUT", input),
  catalog: () => http<Version[]>("/evaluations/catalog"),
  validate: (id: string) => http("/evaluations/catalog/" + id + "/validate", "POST", {}),
  admin: () => http<{ catalog: Version[]; people: Person[]; stats: { submissions: number; participants: number } | null }>("/evaluations/admin"),
  version: (input: Definition & { previousId?: string }) => http("/evaluations/catalog", "POST", input),
  publish: (id: string, active: boolean) => http("/evaluations/catalog/" + id, "PATCH", { active }),
  assign: (studentId: string, professionalId: string | null) => http("/evaluations/assignments", "PUT", { studentId, professionalId }),
};
