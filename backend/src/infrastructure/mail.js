import nodemailer from "nodemailer";
import { AppError } from "../domain/errors.js";
export function requireMail() {
  const url = URL.parse(process.env.FRONTEND_URL || "");
  const port = Number(process.env.SMTP_PORT || 587);
  const password = process.env.SMTP_PASS || process.env.SMTP_PASSWORD;
  if (!process.env.SMTP_HOST?.trim() || !process.env.SMTP_FROM?.trim() ||
      !url || !["http:", "https:"].includes(url.protocol) || url.href !== url.origin + "/" ||
      !Number.isInteger(port) || port < 1 || port > 65535 ||
      Boolean(process.env.SMTP_USER) !== Boolean(password)) {
    console.error("SMTP: configuración incompleta o inválida.");
    throw new AppError(
      503,
      "El envío de correo aún no está configurado. Contacta al administrador.",
    );
  }
}
export async function sendReset(email, token) {
  return sendEmail(email, "Restablecer acceso a ALUNA",
    `Abre ${process.env.FRONTEND_URL}/?reset=${token}\nEl enlace vence en 30 minutos. Si no lo solicitaste, ignóralo.`);
}

const escapeHtml = value => value.replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

export async function sendVerification({ email, name, code, activation, requiresPassword, expiresMinutes }) {
  const url = activation && new URL(`/#activate=${activation}`, process.env.FRONTEND_URL).href;
  const action = requiresPassword ? "establecer tu contraseña" : "activar tu cuenta";
  const instructions = url ? `Abre ${url} para ${action}.\n` : "";
  return sendEmail(email, url ? "Activa tu cuenta de ALUNA" : "Verifica tu correo en ALUNA",
    `Hola, ${name}.\n${instructions}Tu código de verificación es ${code}. Vence en ${expiresMinutes} minutos.\nSi no esperabas este correo, ignóralo y no compartas el código.\nEquipo ALUNA`,
    `<!doctype html><html lang="es"><body style="background:#f5f6fc;color:#172554;font-family:Arial,sans-serif;padding:24px">
      <main style="max-width:520px;margin:auto;background:#fff;border-radius:20px;padding:24px">
        <p style="font-weight:bold;color:#5040c5">ALUNA · Salud mental y acompañamiento</p>
        <h1 style="font-size:24px">Verifica tu correo electrónico</h1>
        <p>Hola, ${escapeHtml(name)}.</p>
        ${url ? `<p><a href="${escapeHtml(url)}">Abre el enlace para ${action}</a></p>` : ""}
        <p>Introduce este código. Vence en ${expiresMinutes} minutos.</p>
        <p style="background:#ede9fe;padding:16px;text-align:center;font-size:28px;letter-spacing:.35em"><strong>${code}</strong></p>
        <p>Si no esperabas este correo, ignóralo y no compartas el código.</p>
        <p>Equipo ALUNA</p>
      </main></body></html>`);
}

async function sendEmail(email, subject, text, html) {
  requireMail();
  const secure = process.env.SMTP_SECURE === undefined
    ? process.env.SMTP_PORT === "465" : process.env.SMTP_SECURE === "true";
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure,
    requireTLS: !secure && (Boolean(process.env.SMTP_USER) || process.env.NODE_ENV === "production"),
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || process.env.SMTP_PASSWORD }
      : undefined,
  });
  try {
    const result = await transport.sendMail({ from: process.env.SMTP_FROM, to: email, subject, text, html });
    if (!result.accepted.some(address => address.toLowerCase() === email.toLowerCase()))
      throw Object.assign(new Error("SMTP rechazó el destinatario"), { code: "ERECIPIENT" });
  } catch (error) {
    console.error("SMTP: envío fallido.", {
      code: /^[A-Z][A-Z0-9_]*$/.test(error.code || "") ? error.code : "UNKNOWN",
      responseCode: Number.isInteger(error.responseCode) ? error.responseCode : undefined,
    });
    throw new AppError(503, "No pudimos enviar el correo. Inténtalo más tarde.");
  }
}
