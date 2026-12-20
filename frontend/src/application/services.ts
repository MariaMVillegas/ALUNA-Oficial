import { http, HttpError, invalidateSessionRequests, uploadStoryAudio } from "../infrastructure/http";
import type { User, Role, Row, ContentItem, PublicPost, MyAccount, DirectoryProfessional, PageResult } from "../domain/models";

function normalizePageResult<T>(payload: PageResult<T> | T[], pageSize: number): PageResult<T> {
  if (Array.isArray(payload)) {
    const total = payload.length;
    return { items: payload, page: 1, pageSize: pageSize || total, total, pages: total ? Math.ceil(total / pageSize) : 1 };
  }
  return payload;
}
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
  clearSession() { invalidateSessionRequests(); currentUser = null; },
  activity: (sessionId: string, ageSeconds: number) =>
    http("/auth/activity", "POST", { sessionId, ageSeconds }),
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
    if ("role" in result) {
      invalidateSessionRequests();
      currentUser = result;
    }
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
    invalidateSessionRequests();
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
  list: (role: Role, options: { page: number; pageSize: number; q: string; status: string }) => {
    const query = new URLSearchParams({
      role,
      page: String(options.page),
      pageSize: String(options.pageSize),
      q: options.q,
      status: options.status,
    });
    return http<PageResult<User> | User[]>("/users?" + query)
      .then((payload) => normalizePageResult(payload, options.pageSize));
  },
  create: (d: unknown) => http<User & { delivered?: boolean }>("/users", "POST", d),
  resendInvite: (id: string) => http<{ delivered: boolean }>("/users/" + id + "/resend-invite", "POST", {}),
  update: (id: string, d: unknown) => http("/users/" + id, "PATCH", d),
  remove: (id: string) => http<{ id: string; deleted: true }>("/users/" + id, "DELETE"),
};
// Este catálogo fija las rutas; la presentación usa operaciones de aplicación.
type TimeRange = { start: string; end: string };
export type ScheduleSettings = {
  duration: number; modality: string; location: string;
  days: (TimeRange & { day: number; breaks: TimeRange[] })[];
  absences: { from: string; to: string }[];
};
export const dataService = {
  async getSchedule() {
    try {
      return await http<{ available: false } | { available: true; settings: ScheduleSettings | null; revision: number }>("/schedule");
    } catch (error) {
      // During a rolling release the previous API has no weekly schedule route.
      if (error instanceof HttpError && error.status === 404) return { available: false } as const;
      throw error;
    }
  },
  saveSchedule: (settings: ScheduleSettings, revision: number) =>
    http<{ revision: number }>("/schedule", "PUT", { settings, revision }),
  uploadStoryAudio,
  health: () => http<{ status: string }>("/health", "GET", undefined, { suppressUnauthorized: true }),
  dashboard: () => http<Record<string, number>>("/dashboard"),
  slots: (professionalId: string) =>
    http<Row[]>(professionalId ? "/slots?professionalId=" + encodeURIComponent(professionalId) : "/slots"),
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
  appointmentsPage: (options: { page: number; pageSize: number; q: string; status: string }) => {
    const query = new URLSearchParams({
      page: String(options.page),
      pageSize: String(options.pageSize),
      q: options.q,
      status: options.status,
    });
    return http<PageResult<Row>>("/appointments?" + query);
  },
  patientsPage: (options: { page: number; pageSize: number; q: string }) => {
    const query = new URLSearchParams({
      page: String(options.page),
      pageSize: String(options.pageSize),
      q: options.q,
    });
    return http<PageResult<Row>>("/patients?" + query);
  },
  notificationPage: (options: { page: number; pageSize: number; q: string; status: string }) => {
    const query = new URLSearchParams({
      page: String(options.page),
      pageSize: String(options.pageSize),
      q: options.q,
      status: options.status,
    });
    return http<PageResult<Row>>("/notifications?" + query);
  },
  unreadNotifications: () => http<{ count: number }>("/notifications/unread-count"),
  postsPage: (options: { page: number; pageSize: number; q: string; status: string; category: string }) => {
    const query = new URLSearchParams({
      page: String(options.page),
      pageSize: String(options.pageSize),
      q: options.q,
      status: options.status,
      category: options.category,
    });
    return http<PageResult<Row>>("/posts?" + query);
  },
  contentPage: (options: {
    page: number;
    pageSize: number;
    q: string;
    kind?: "story" | "resource";
    category?: string;
    favorite?: boolean;
  }) => {
    const query = new URLSearchParams({
      page: String(options.page),
      pageSize: String(options.pageSize),
      q: options.q,
      kind: options.kind ?? "",
      category: options.category ?? "",
      favorite: String(options.favorite ?? false),
    });
    return http<(PageResult<ContentItem> & { categories: string[] }) | ContentItem[]>("/content?" + query)
      .then((payload) => {
        if (Array.isArray(payload)) {
          return {
            ...normalizePageResult(payload, options.pageSize),
            categories: [],
          };
        }
        return payload;
      });
  },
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
  commentsPage: (id: string, page: number, pageSize: number) => {
    const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    return http<PageResult<Row>>("/posts/" + id + "/comments?" + query);
  },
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
