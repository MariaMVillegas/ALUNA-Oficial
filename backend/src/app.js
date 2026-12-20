import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { AppError } from "./domain/errors.js";
import { z, ZodError } from "zod";
import { router } from "./presentation/routes.js";
import { pool } from "./infrastructure/database.js";
import { storyAudioDirectory } from "./infrastructure/story-audio.js";
// Explicit messages on individual schemas still take precedence.
z.setErrorMap(issue => {
  if (issue.code === "invalid_string" && issue.validation === "email")
    return { message: "Ingresa un correo válido." };
  if (issue.code === "too_small" && issue.path.at(-1) === "name" && issue.minimum === 2)
    return { message: "Ingresa tu nombre con al menos dos caracteres." };
  if (issue.code === "too_big")
    return { message: "El valor supera el límite permitido. Redúcelo e inténtalo de nuevo." };
  if (issue.code === "invalid_type" && issue.received === "undefined")
    return { message: "Completa los campos obligatorios." };
  return { message: "Revisa el formato de los datos e inténtalo de nuevo." };
});

export const app = express();
app.set("trust proxy", 1);
const origin = process.env.FRONTEND_URL || "http://localhost:4321";
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin, credentials: true }));
app.use((req, res, next) => {
  if (
    !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
    req.headers.origin !== origin
  )
    return res.status(403).json({ error: "Origen de solicitud no permitido." });
  next();
});
app.use("/api/evaluations", express.json({ limit: "512kb" }));
app.patch("/api/auth/account", express.json({ limit: "3mb" }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(
  "/api",
  rateLimit({
    windowMs: 60000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Demasiados intentos. Inténtalo más tarde." },
  }),
);
app.get("/api/health", async (req, res) => {
  await pool.query("SELECT 1");
  res.json({ data: { status: "ok" } });
});
app.use(
  "/api/story-audio",
  express.static(storyAudioDirectory, {
    index: false,
    dotfiles: "deny",
    setHeaders(res) {
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  }),
);
app.use("/api", router);
app.use((req, res) => res.status(404).json({ error: "Ruta no encontrada." }));
app.use((err, req, res, next) => {
  if (err instanceof ZodError)
    return res
      .status(400)
      .json({ error: err.issues[0].message });
  if (err.code === "ER_DUP_ENTRY")
    return res
      .status(409)
      .json({ error: "Ya existe un registro con esos datos." });
  if (err.status)
    return res.status(err.status).json({
      error:
        err instanceof AppError ? err.message : "Revisa el formato de los datos e inténtalo de nuevo.",
    });
  console.error("Request error:", err.code || err.name);
  res.status(500).json({ error: "No se pudo completar la operación." });
});
