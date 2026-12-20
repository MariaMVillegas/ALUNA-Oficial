import { repo } from "../infrastructure/repository.js";
import { transaction } from "../infrastructure/database.js";
import { ensure } from "../domain/errors.js";
import * as s from "../domain/schemas.js";
import { z } from "zod";
import { maySignIn } from "../domain/onboarding.js";

async function notifyWall(role, author, db) {
  const users = await repo.execute("wall_recipients", [role, author], db);
  const message = role === "admin"
    ? "Hay una nueva publicación del muro pendiente de moderación."
    : "Hay una nueva publicación en el muro de la comunidad.";
  await repo.notifyMany(users.filter(maySignIn).map(user => user.id), message, db);
}

async function moderatePost(id, status, actor, db) {
  // Serialize approval and report resolution before checking the first publication.
  const [post] = await repo.execute("wall_lock", [id], db);
  ensure(post, 404, "Publicación no encontrada.");
  if (post.status === status) return;
  await repo.update("posts", id, { status }, db);
  if (status === "published" && !(await repo.execute("wall_announced", [id], db)).length) {
    await notifyWall("professional", post.user_id, db);
    await repo.audit(actor, "wall.announced", id, db);
  }
}
const pageFields = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().trim().max(120).default(""),
};
const pageResult = (items, page, pageSize, total) => ({
  items, page, pageSize, total, pages: Math.max(1, Math.ceil(total / pageSize)),
});
const searchPattern = (q) => q ? `%${q.replace(/[!%_]/g, "!$&")}%` : "";
async function visible(u, id) {
  s.uuid.parse(id);
  const [p] = await repo.query(
    "SELECT status FROM posts WHERE id=? AND (status='published' OR user_id=?)",
    [id, u.id],
  );
  ensure(p, 404, "Publicación no encontrada.");
  ensure(p.status !== "pending", 403, "La publicación está pendiente de moderación.");
}
export const community = {
  publicPosts: () => repo.execute("community_19"),
  async posts(u, input = {}) {
    const query = z.object({
      ...pageFields,
      status: z.enum(["", "published", "pending", "hidden"]).default(""),
      category: z.string().trim().max(60).default(""),
    }).parse(input);
    const pattern = searchPattern(query.q);
    const params = [
      u.id, query.status, query.status, query.category, query.category,
      pattern, pattern, pattern,
    ];
    const [count] = await repo.execute("community_posts_count", params);
    const total = Number(count.total);
    const pages = Math.max(1, Math.ceil(total / query.pageSize));
    const page = Math.min(query.page, pages);
    const items = await repo.execute("community_posts_page", [
      u.id, u.id, ...params, query.pageSize, (page - 1) * query.pageSize,
    ]);
    return pageResult(items, page, query.pageSize, total);
  },
  async post(u, input) {
    const fields = s.post.parse(input);
    return transaction(async db => {
      const post = await repo.create("posts", { user_id: u.id, ...fields }, db);
      await notifyWall("admin", u.id, db);
      return post;
    });
  },
  async like(u, id) {
    await visible(u, id);
    await repo.execute("community_3", [u.id, id]);
  },
  async unlike(u, id) {
    await visible(u, id);
    await repo.execute("community_4", [u.id, id]);
  },
  async comments(u, id, input, queryInput = {}) {
    await visible(u, id);
    if (input) {
      const body = z.string().trim().min(1).max(2000).parse(input.body);
      return repo.create("comments", { post_id: id, user_id: u.id, body });
    }
    const query = z.object(pageFields).parse(queryInput);
    const [count] = await repo.query(
      "SELECT COUNT(*) AS total FROM comments WHERE post_id=? AND (status='published' OR user_id=?)",
      [id, u.id],
    );
    const total = Number(count.total);
    const pages = Math.max(1, Math.ceil(total / query.pageSize));
    const page = Math.min(query.page, pages);
    const items = await repo.query(
      `SELECT id,body,status,created_at FROM comments
        WHERE post_id=? AND (status='published' OR user_id=?)
        ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?`,
      [id, u.id, query.pageSize, (page - 1) * query.pageSize],
    );
    return pageResult(items, page, query.pageSize, total);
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
        await moderatePost(r.post_id, d.status, u.id, db);
        await repo.update("reports", r.id, { resolved: true }, db);
      } else if (d.kind === "post") {
        await moderatePost(d.id, d.status, u.id, db);
      } else {
        await repo.update(
          "comments",
          d.id,
          { status: d.status },
          db,
        );
      }
      await repo.audit(u.id, "moderation." + d.status, d.id, db);
    });
  },
  async content(u, input) {
    if (!input || Object.keys(input).length === 0)
      return repo.execute("community_10", [u.id, u.id]);

    const query = z.object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(100).default(24),
      q: z.string().trim().max(120).default(""),
      kind: z.enum(["", "story", "resource"]).default(""),
      category: z.string().trim().max(80).default(""),
      favorite: z.enum(["true", "false"]).default("false"),
    }).parse(input);
    const pattern = query.q ? `%${query.q.replace(/[!%_]/g, "!$&")}%` : "";
    const favorite = query.favorite === "true" ? 1 : 0;
    const filterParams = [
      u.id, query.kind, query.kind, query.category, query.category,
      favorite, u.id, pattern, pattern, pattern, pattern,
    ];
    const [count] = await repo.execute("community_content_count", filterParams);
    const total = Number(count.total);
    const pages = Math.max(1, Math.ceil(total / query.pageSize));
    const page = Math.min(query.page, pages);
    const offset = (page - 1) * query.pageSize;
    const items = await repo.execute("community_content_page", [
      u.id, u.id, ...filterParams.slice(1), query.pageSize, offset,
    ]);
    const categories = await repo.execute("community_content_categories", [
      u.id, query.kind, query.kind,
    ]);
    return {
      items,
      categories: categories.map((row) => row.category),
      page,
      pageSize: query.pageSize,
      total,
      pages,
    };
  },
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
