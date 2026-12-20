import { readSchedule, saveSchedule } from "../application/schedule-service.js";
import { Router, raw } from "express";
import { auth } from "../application/auth-service.js";
import { myAccount } from "../application/my-account-service.js";
import { accounts } from "../application/account-service.js";
import { emailVerification } from "../application/email-verification-service.js";
import { appointments } from "../application/appointment-service.js";
import { wellbeing } from "../application/wellbeing-service.js";
import { questionnaires } from "../application/questionnaire-service.js";
import { community } from "../application/community-service.js";
import { saveStoryAudio } from "../infrastructure/story-audio.js";
import { ensure } from "../domain/errors.js";
import { rateLimit } from "express-rate-limit";
import { sessionCookieOptions } from "../infrastructure/session-cookie.js";
export const router = Router();
const cookie = sessionCookieOptions();
const send = (fn) => async (req, res) =>
  res.json({ data: (await fn(req, res)) ?? null });
const sendPhoto = (load) => async (req, res) => {
  const photo = await load(req);
  ensure(photo, 404, "La foto no está disponible.");
  res.set("Cache-Control", "private, no-store").type("image/jpeg").send(photo);
};
const roles =
  (...allowed) =>
  (req, res, next) => {
    ensure(
      allowed.includes(req.user.role),
      403,
      "No tienes permiso para esta operación.",
    );
    next();
  };
const limitAuthentication = () => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Demasiados intentos. Inténtalo más tarde." },
});
const authLimiter = limitAuthentication();
const verifyLimiter = limitAuthentication();
const loginLimiter = limitAuthentication();
router.use("/auth", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
for (const action of ["login", "register"])
  router.post(
    "/auth/" + action,
    action === "login" ? loginLimiter : authLimiter,
    send(async (req, res) => {
      const result = await auth[action](req.body);
      if (result.token) {
        res.cookie("aluna_session", result.token, {
          ...cookie,
          ...(result.remember ? { maxAge: 30 * 86400000 } : {}),
        });
      }
      return result.pending ? result : result.user;
    }),
  );
for (const [path, operation] of [
  ["verify-email", input => emailVerification.verify(input)],
  ["resend-email", input => emailVerification.resend(input)],
  ["correct-email", input => emailVerification.correct(input)],
  ["invitation-status", input => emailVerification.status(input)],
  ["activate-professional", input => emailVerification.verify(input, true)],
]) router.post("/auth/" + path, verifyLimiter, send(req => operation(req.body)));
router.post(
  "/auth/recover",
  authLimiter,
  send((req) => auth.recover(req.body)),
);
router.post(
  "/auth/reset",
  authLimiter,
  send((req) => auth.reset(req.body)),
);
router.get(
  "/posts/public",
  send(() => community.publicPosts()),
);
router.post(
  "/auth/logout",
  send(async (req, res) => {
    await auth.logout(req.cookies.aluna_session);
    res.clearCookie("aluna_session", cookie);
  }),
);
router.use(async (req, res, next) => {
  req.user = await auth.current(req.cookies.aluna_session);
  ensure(req.user, 401, "Inicia sesión para continuar.");
  next();
});
router.post(
  "/auth/activity",
  send((req) => {
    ensure(req.body?.sessionId === req.user.sessionId, 401, "Inicia sesión para continuar.");
    return auth.activity(req.cookies.aluna_session, req.body.ageSeconds);
  }),
);
router.get(
  "/auth/me",
  send((req) => req.user),
);
router.patch(
  "/auth/me",
  send((req) => auth.profile(req.user, req.body)),
);
router.get("/auth/account", send((req) => myAccount.get(req.user.id)));
router.get("/auth/account/photo", sendPhoto((req) => myAccount.photo(req.user.id)));
router.patch("/auth/account", send((req) => myAccount.save(req.user.id, req.body)));
router.post("/auth/account/email", verifyLimiter, send((req) => myAccount.requestEmail(req.user.id, req.body)));
router.post("/auth/account/email/confirm", verifyLimiter,
  send((req) => myAccount.confirmEmail(req.user.id, req.cookies.aluna_session, req.body)));
router.put(
  "/auth/password",
  send((req) => auth.password(req.user, req.body)),
);
router.get(
  "/dashboard",
  send((req) => community.dashboard(req.user)),
);
router.get(
  "/users",
  roles("admin"),
  send((req) => accounts.list(req.query.role, req.query)),
);
router.post(
  "/users",
  roles("admin"),
  send((req) => accounts.create(req.user, req.body)),
);
router.patch(
  "/users/:id",
  roles("admin"),
  send((req) => accounts.update(req.user, req.params.id, req.body)),
);
router.post(
  "/users/:id/resend-invite",
  roles("admin"),
  authLimiter,
  send((req) => accounts.invite(req.params.id)),
);
router.delete(
  "/users/:id",
  roles("admin"),
  send((req) => accounts.remove(req.user, req.params.id)),
);
router.get(
  "/professionals",
  send(() => appointments.professionals()),
);
router.get("/professionals/:id/photo", sendPhoto((req) => appointments.professionalPhoto(req.params.id)));
router.get("/schedule", roles("professional"), send(req => readSchedule(req.user.id)));
router.put("/schedule", roles("professional"), send(req => saveSchedule(req.user.id, req.body)));
router.get(
  "/slots",
  send((req) => appointments.slots(req.user, req.query.professionalId)),
);
router.post(
  "/slots",
  roles("professional"),
  send((req) => appointments.addSlot(req.user, req.body)),
);
router.get(
  "/appointments",
  roles("student", "professional"),
  send((req) => appointments.list(req.user, req.query)),
);
router.post(
  "/appointments",
  roles("student"),
  send((req) => appointments.book(req.user, req.body)),
);
router.patch(
  "/appointments/:id",
  roles("student", "professional"),
  send((req) => appointments.change(req.user, req.params.id, req.body)),
);
router.get(
  "/patients",
  roles("professional"),
  send((req) => appointments.patients(req.user, req.query)),
);
router.get(
  "/appointments/:id/notes",
  roles("professional"),
  send((req) => appointments.notes(req.user, req.params.id)),
);
router.put(
  "/appointments/:id/notes",
  roles("professional"),
  send((req) => appointments.notes(req.user, req.params.id, req.body)),
);
router.use(["/evaluations", "/questionnaires"], (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
for (const path of ["moods", "activities", "questionnaires"])
  router.get(
    "/" + path,
    roles("student"),
    send((req) => wellbeing[path](req.user)),
  );
router.post(
  "/moods",
  roles("student"),
  send((req) => wellbeing.addMood(req.user, req.body)),
);
router.post(
  "/activities",
  roles("student"),
  send((req) => wellbeing.complete(req.user, req.body)),
);
router.post(
  "/questionnaires",
  roles("student"),
  send((req) => wellbeing.answer(req.user, req.body)),
);
router.get("/evaluations/student", roles("student"), send((req) => questionnaires.student(req.user)));
router.post("/evaluations/drafts", roles("student"), send((req) => questionnaires.start(req.user, req.body?.versionId)));
router.patch("/evaluations/drafts/:id", roles("student"), send((req) => questionnaires.save(req.user, req.params.id, req.body)));
router.post("/evaluations/consents/:id", roles("student"), send((req) => questionnaires.share(req.user, req.params.id, req.body)));
router.delete("/evaluations/consents/:id", roles("student"), send((req) => questionnaires.revoke(req.user, req.params.id)));
router.get("/evaluations/reviews", roles("professional"), send((req) => questionnaires.queue(req.user, req.query)));
router.get("/evaluations/general", roles("professional"), send((req) => questionnaires.general(req.query)));
router.get("/evaluations/forms", roles("professional"), send((req) => questionnaires.myForms(req.user)));
router.get("/evaluations/forms/:id", roles("professional"), send((req) => questionnaires.form(req.user, req.params.id)));
router.get("/evaluations/form-students", roles("professional"), send((req) => questionnaires.students(req.query)));
router.post("/evaluations/forms", roles("professional"), send((req) => questionnaires.saveForm(req.user, null, req.body)));
router.put("/evaluations/forms/:id", roles("professional"), send((req) => questionnaires.saveForm(req.user, req.params.id, req.body)));
router.patch("/evaluations/forms/:id/archive", roles("professional"), send((req) => questionnaires.archiveForm(req.user, req.params.id)));
router.get("/evaluations/forms/:id/recipients", roles("professional"), send((req) => questionnaires.roster(req.user, req.params.id, req.query)));
router.get("/evaluations/reviews/:id", roles("professional"), send((req) => questionnaires.detail(req.user, req.params.id)));
router.put("/evaluations/reviews/:id", roles("professional"), send((req) => questionnaires.review(req.user, req.params.id, req.body)));
router.get("/evaluations/catalog", roles("professional"), send(() => questionnaires.catalog()));
router.post("/evaluations/catalog/:id/validate", roles("professional"), send((req) => questionnaires.validate(req.user, req.params.id)));
router.get("/evaluations/admin", roles("admin"), send(() => questionnaires.admin()));
router.get("/evaluations/assignment-students", roles("admin"), send((req) => questionnaires.students(req.query)));
router.get("/evaluations/assignments/:studentId", roles("admin"), send((req) => questionnaires.currentAssignment(req.params.studentId)));
router.post("/evaluations/catalog", roles("admin"), send((req) => questionnaires.saveVersion(req.user, req.body)));
router.patch("/evaluations/catalog/:id", roles("admin"), send((req) => questionnaires.publish(req.user, req.params.id, req.body)));
router.put("/evaluations/assignments", roles("admin"), send((req) => questionnaires.assign(req.user, req.body)));
router.get(
  "/notifications",
  send((req) => wellbeing.notifications(req.user, req.query)),
);
router.get(
  "/notifications/unread-count",
  send((req) => wellbeing.unreadCount(req.user)),
);
router.patch(
  "/notifications/:id",
  send((req) => wellbeing.read(req.user, req.params.id)),
);
router.get(
  "/posts",
  send((req) => community.posts(req.user, req.query)),
);
router.post(
  "/posts",
  send((req) => community.post(req.user, req.body)),
);
router.put(
  "/posts/:id/like",
  send((req) => community.like(req.user, req.params.id)),
);
router.delete(
  "/posts/:id/like",
  send((req) => community.unlike(req.user, req.params.id)),
);
router.get(
  "/posts/:id/comments",
  send((req) => community.comments(req.user, req.params.id, undefined, req.query)),
);
router.post(
  "/posts/:id/comments",
  send((req) => community.comments(req.user, req.params.id, req.body)),
);
router.post(
  "/posts/:id/reports",
  send((req) => community.report(req.user, req.params.id, req.body)),
);
router.get(
  "/moderation",
  roles("admin"),
  send(() => community.moderation()),
);
router.post(
  "/moderation",
  roles("admin"),
  send((req) => community.moderate(req.user, req.body)),
);
router.post(
  "/content/audio",
  roles("admin", "professional"),
  raw({ type: "application/octet-stream", limit: "30mb" }),
  send(async (req) => ({ filename: await saveStoryAudio(req.body) })),
);
router.get(
  "/content",
  send((req) => community.content(req.user, req.query)),
);
router.post(
  "/content",
  roles("admin", "professional"),
  send((req) => community.saveContent(req.user, null, req.body)),
);
router.put(
  "/content/:id",
  roles("admin", "professional"),
  send((req) => community.saveContent(req.user, req.params.id, req.body)),
);
router.put(
  "/content/:id/favorite",
  send((req) => community.favorite(req.user, req.params.id, true)),
);
router.delete(
  "/content/:id/favorite",
  send((req) => community.favorite(req.user, req.params.id, false)),
);
router.get(
  "/audit",
  roles("admin"),
  send(() => community.audit()),
);
