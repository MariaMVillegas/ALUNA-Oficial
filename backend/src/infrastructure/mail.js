import nodemailer from "nodemailer";
import { AppError } from "../domain/errors.js";
export function requireMail() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_FROM || !process.env.FRONTEND_URL ||
      (process.env.SMTP_USER && !(process.env.SMTP_PASS || process.env.SMTP_PASSWORD)))
    throw new AppError(
      503,
      "El envío de correo aún no está configurado. Contacta al administrador.",
    );
}
export async function sendReset(email, token) {
  return sendEmail(email, "Restablecer acceso a ALUNA",
    `Abre ${process.env.FRONTEND_URL}/?reset=${token}\nEl enlace vence en 30 minutos. Si no lo solicitaste, ignóralo.`);
}

const escapeHtml = value => value.replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

export async function sendVerification({ email, name, code, invitation, expiresMinutes }) {
  const url = invitation && new URL(`/#activate=${invitation}`, process.env.FRONTEND_URL).href;
  const instructions = url ? `Abre ${url} para establecer tu contraseña.\n` : "";
  return sendEmail(email, "Verifica tu correo en ALUNA",
    `Hola, ${name}.\n${instructions}Tu código de verificación es ${code}. Vence en ${expiresMinutes} minutos.\nSi no esperabas este correo, ignóralo y no compartas el código.\nEquipo ALUNA`,
    `<!doctype html><html lang="es"><body style="background:#f5f6fc;color:#172554;font-family:Arial,sans-serif;padding:24px">
      <main style="max-width:520px;margin:auto;background:#fff;border-radius:20px;padding:24px">
        <p style="font-weight:bold;color:#5040c5">ALUNA · Salud mental y acompañamiento</p>
        <h1 style="font-size:24px">Verifica tu correo electrónico</h1>
        <p>Hola, ${escapeHtml(name)}.</p>
        ${url ? `<p><a href="${escapeHtml(url)}">Abre tu invitación y establece tu contraseña</a></p>` : ""}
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
    requireTLS: !secure && process.env.NODE_ENV === "production",
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || process.env.SMTP_PASSWORD }
      : undefined,
  });
  try {
    const result = await transport.sendMail({ from: process.env.SMTP_FROM, to: email, subject, text, html });
    if (!result.accepted.length) throw new Error("SMTP rechazó el destinatario");
  } catch {
    throw new AppError(503, "No pudimos enviar el correo. Inténtalo más tarde.");
  }
}
