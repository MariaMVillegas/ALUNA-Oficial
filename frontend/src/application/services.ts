import { http, uploadStoryAudio } from "../infrastructure/http";
import type { User, Role, Row, PublicPost, MyAccount, DirectoryProfessional } from "../domain/models";
export let currentUser: User | null = null;
export type EmailChallenge = {
  pending: true;
  email: string;
  verificationToken: string;
  delivered: boolean;
  requiresPassword: boolean;
  expiresAt: number;
  resendAt: number;
};
function refreshNotifications() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("aluna:notifications"));
}
function updateAccount(account: MyAccount) {
  currentUser = account;
  window.dispatchEvent(new Event("aluna:profile"));
  return account;
}
export const authService = {
  async me(options: { allowAnonymous?: boolean } = {}) {
    currentUser = await http<User>(
      "/auth/me",
      "GET",
      undefined,
      { suppressUnauthorized: options.allowAnonymous },
    );
    return currentUser;
  },
  async login(input: unknown) {
    const result = await http<User | EmailChallenge>("/auth/login", "POST", input);
    if ("role" in result) currentUser = result;
    return result;
  },
  register: (input: unknown) => http<EmailChallenge>("/auth/register", "POST", input),
  verify: (input: unknown, invitation: boolean) =>
    http<{ verified: true }>(invitation ? "/auth/activate-professional" : "/auth/verify-email", "POST", input),
  resend: (verificationToken: string) =>
    http<EmailChallenge>("/auth/resend-email", "POST", { verificationToken }),
  correct: (input: unknown) => http<EmailChallenge>("/auth/correct-email", "POST", input),
  invitation: (verificationToken: string) =>
    http<EmailChallenge>("/auth/invitation-status", "POST", { verificationToken }),
  async logout() {
    await http("/auth/logout", "POST");
    currentUser = null;
  },
  async profile(input: unknown) {
    currentUser = await http<User>("/auth/me", "PATCH", input);
    window.dispatchEvent(new Event("aluna:profile"));
    return currentUser;
  },
  account: () => http<MyAccount>("/auth/account"),
  async saveAccount(input: unknown) {
    return updateAccount(await http<MyAccount>("/auth/account", "PATCH", input));
  },
  requestAccountEmail: (input: unknown) => http<{ email: string; token: string }>("/auth/account/email", "POST", input),
  async confirmAccountEmail(input: unknown) {
    return updateAccount(await http<MyAccount>("/auth/account/email/confirm", "POST", input));
  },
  password: (input: unknown) => http("/auth/password", "PUT", input),
  recover: (email: string) => http("/auth/recover", "POST", { email }),
  reset: (token: string, password: string) =>
    http("/auth/reset", "POST", { token, password }),
};
export const accountService = {
  list: (role: Role) => http<User[]>("/users?role=" + role),
  create: (d: unknown) => http<User & { delivered?: boolean }>("/users", "POST", d),
  resendInvite: (id: string) => http<{ delivered: boolean }>("/users/" + id + "/resend-invite", "POST", {}),
  update: (id: string, d: unknown) => http("/users/" + id, "PATCH", d),
  remove: (id: string) => http<{ id: string; deleted: true }>("/users/" + id, "DELETE"),
};
// Este catálogo fija las rutas; la presentación usa operaciones de aplicación.
export const dataService = {
  uploadStoryAudio,
  health: () => http<{ status: string }>("/health", "GET", undefined, { suppressUnauthorized: true }),
  dashboard: () => http<Record<string, number>>("/dashboard"),
  professionals: () => http<DirectoryProfessional[]>("/professionals"),
  publicPosts: () =>
    http<PublicPost[]>("/posts/public", "GET", undefined, {
      suppressUnauthorized: true,
    }),
  list: (
    name:
      | "moods"
      | "activities"
      | "questionnaires"
      | "appointments"
      | "slots"
      | "patients"
      | "notifications"
      | "posts"
      | "content"
      | "audit",
  ) => http<Row[]>("/" + name),
  add: (
    name:
      | "moods"
      | "activities"
      | "questionnaires"
      | "appointments"
      | "slots"
      | "posts"
      | "content",
    input: unknown,
  ) => http("/" + name, "POST", input).then((result) => {
    if (name === "appointments") refreshNotifications();
    return result;
  }),
  appointment: (id: string, status: string) => http("/appointments/" + id, "PATCH", { status }).then((result) => {
    refreshNotifications();
    return result;
  }),
  notes: (id: string) => http("/appointments/" + id + "/notes"),
  saveNotes: (id: string, input: unknown) =>
    http("/appointments/" + id + "/notes", "PUT", input),
  read: (id: string) => http("/notifications/" + id, "PATCH", {}).then((result) => {
    refreshNotifications();
    return result;
  }),
  like: (id: string, on: boolean) =>
    http("/posts/" + id + "/like", on ? "PUT" : "DELETE"),
  comments: (id: string) => http<Row[]>("/posts/" + id + "/comments"),
  comment: (id: string, body: string) =>
    http("/posts/" + id + "/comments", "POST", { body }),
  report: (id: string, reason: string) =>
    http("/posts/" + id + "/reports", "POST", { reason }),
  moderation: () =>
    http<{ posts: Row[]; comments: Row[]; reports: Row[] }>("/moderation"),
  moderate: (kind: string, id: string, status: string) =>
    http("/moderation", "POST", { kind, id, status }),
  content: (id: string, input: unknown) => http("/content/" + id, "PUT", input),
  favorite: (id: string, on: boolean) =>
    http("/content/" + id + "/favorite", on ? "PUT" : "DELETE"),
};
