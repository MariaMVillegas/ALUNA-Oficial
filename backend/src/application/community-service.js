import { repo } from "../infrastructure/repository.js";
import { transaction } from "../infrastructure/database.js";
import { ensure } from "../domain/errors.js";
import * as s from "../domain/schemas.js";
import { z } from "zod";
async function visible(u, id) {
  s.uuid.parse(id);
  const [p] = await repo.execute("community_1", [id, u.id]);
  ensure(p, 404, "Publicación no encontrada.");
}
export const community = {
  publicPosts: () => repo.execute("community_19"),
  posts: (u) => repo.execute("community_2", [u.id, u.id, u.id]),
  post: (u, input) =>
    repo.create("posts", { user_id: u.id, ...s.post.parse(input) }),
  async like(u, id) {
    await visible(u, id);
    await repo.execute("community_3", [u.id, id]);
  },
  async unlike(u, id) {
    s.uuid.parse(id);
    await repo.execute("community_4", [u.id, id]);
  },
  async comments(u, id, input) {
    await visible(u, id);
    if (input) {
      const body = z.string().trim().min(1).max(2000).parse(input.body);
      return repo.create("comments", { post_id: id, user_id: u.id, body });
    }
    return repo.execute("community_5", [id, u.id]);
  },
  async report(u, id, input) {
    await visible(u, id);
    const reason = z.string().trim().min(3).max(500).parse(input.reason);
    return repo.create("reports", { post_id: id, user_id: u.id, reason });
  },
  moderation: async () => ({
    posts: await repo.execute("community_6"),
    comments: await repo.execute("community_7"),
    reports: await repo.execute("community_8"),
  }),
  async moderate(u, input) {
    const d = z
      .object({
        kind: z.enum(["post", "comment", "report"]),
        id: s.uuid,
        status: z.enum(["published", "hidden"]),
      })
      .parse(input);
    return transaction(async (db) => {
      if (d.kind === "report") {
        const [r] = await repo.execute("community_9", [d.id], db);
        ensure(r, 404, "Reporte no encontrado.");
        await repo.update("posts", r.post_id, { status: d.status }, db);
        await repo.update("reports", r.id, { resolved: true }, db);
      } else {
        await repo.update(
          d.kind === "post" ? "posts" : "comments",
          d.id,
          { status: d.status },
          db,
        );
      }
      await repo.audit(u.id, "moderation." + d.status, d.id, db);
    });
  },
  content: (u) => repo.execute("community_10", [u.id, u.id]),
  async saveContent(u, id, input) {
    const d = s.content.parse(input);
    if (id) {
      s.uuid.parse(id);
      const [c] = await repo.execute("community_11", [id]);
      ensure(
        c && (u.role === "admin" || c.created_by === u.id),
        404,
        "Contenido no encontrado.",
      );
      await repo.update("content", id, d);
      await repo.audit(u.id, "content.update", id);
      return { id, ...d };
    }
    const c = await repo.create("content", { ...d, created_by: u.id });
    await repo.audit(u.id, "content.create", c.id);
    return c;
  },
  async favorite(u, id, on) {
    s.uuid.parse(id);
    const [c] = await repo.execute("community_12", [id]);
    ensure(c, 404, "Contenido no encontrado.");
    if (on) await repo.execute("community_13", [u.id, id]);
    else await repo.execute("community_14", [u.id, id]);
  },
  audit: () => repo.execute("community_15"),
  async dashboard(u) {
    if (u.role === "admin") {
      const [counts] = await repo.execute("community_16");
      const [pending] = await repo.execute("community_17");
      return { ...counts, ...pending };
    }
    const [counts] = await repo.execute("community_18", [u.id, u.id]);
    return counts;
  },
};
