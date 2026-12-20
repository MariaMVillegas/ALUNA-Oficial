import nodemailer from "nodemailer";
import { AppError } from "../domain/errors.js";

const messageComposer = nodemailer.createTransport({
  streamTransport: true,
  buffer: true,
  newline: "unix",
});
let cachedAccessToken;
let tokenRequest;

export function requireMail() {
  const frontendUrl = process.env.FRONTEND_URL || "";
  const url = URL.parse(frontendUrl);
  const invalid = [];
  if (!url || !["http:", "https:"].includes(url.protocol) || url.href !== url.origin + "/")
    invalid.push("FRONTEND_URL");

  const host = process.env.SMTP_HOST?.trim() || "";
  const localGmail = process.env.NODE_ENV === "development" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(url?.hostname) &&
    !host && process.env.GMAIL_CLIENT_ID?.trim();
  if (process.env.NODE_ENV === "production" || localGmail) {
    const clientId = process.env.GMAIL_CLIENT_ID?.trim() || "";
    const clientSecret = process.env.GMAIL_CLIENT_SECRET || "";
    const refreshToken = process.env.GMAIL_REFRESH_TOKEN || "";
    const user = process.env.GMAIL_USER?.trim() || "";
    if (!clientId) invalid.push("GMAIL_CLIENT_ID");
    if (!clientSecret) invalid.push("GMAIL_CLIENT_SECRET");
    if (!refreshToken) invalid.push("GMAIL_REFRESH_TOKEN");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user)) invalid.push("GMAIL_USER");
    if (invalid.length) {
      console.error("Gmail API: configuración incompleta o inválida.", { fields: invalid });
      throw new AppError(503, "El envío de correo aún no está configurado. Contacta al administrador.");
    }
    return { provider: "gmail", clientId, clientSecret, refreshToken, user };
  }

  const from = process.env.SMTP_FROM?.trim() || "";
  const port = Number(process.env.SMTP_PORT || 587);
  const secureValue = process.env.SMTP_SECURE?.trim();
  const user = process.env.SMTP_USER || "";
  const password = process.env.SMTP_PASS || process.env.SMTP_PASSWORD;
  if (!host) invalid.push("SMTP_HOST");
  if (!from) invalid.push("SMTP_FROM");
  if (!Number.isInteger(port) || port < 1 || port > 65535) invalid.push("SMTP_PORT");
  if (secureValue !== undefined && !["true", "false"].includes(secureValue))
    invalid.push("SMTP_SECURE");
  if (Boolean(user) !== Boolean(password)) invalid.push("SMTP_USER y SMTP_PASS (o SMTP_PASSWORD)");
  if (invalid.length) {
    console.error("SMTP: configuración incompleta o inválida.", { fields: invalid });
    throw new AppError(
      503,
      "El envío de correo aún no está configurado. Contacta al administrador.",
    );
  }
  return {
    provider: "smtp",
    host,
    port,
    from,
    user,
    password,
    secure: secureValue === undefined ? port === 465 : secureValue === "true",
  };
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
  const settings = requireMail();
  if (settings.provider === "gmail") {
    await sendWithGmail(settings, { to: email, subject, text, html });
    return;
  }

  const transport = nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    requireTLS: !settings.secure && (Boolean(settings.user) || process.env.NODE_ENV === "production"),
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: settings.user
      ? { user: settings.user, pass: settings.password }
      : undefined,
  });
  try {
    const result = await transport.sendMail({ from: settings.from, to: email, subject, text, html });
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

async function gmailAccessToken(settings) {
  if (cachedAccessToken?.refreshToken === settings.refreshToken &&
      cachedAccessToken.expiresAt > Date.now() + 30_000)
    return cachedAccessToken.value;
  if (tokenRequest?.refreshToken === settings.refreshToken) return tokenRequest.promise;

  const promise = (async () => {
    let response;
    try {
      response = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        signal: AbortSignal.timeout(10_000),
        body: new URLSearchParams({
          client_id: settings.clientId,
          client_secret: settings.clientSecret,
          refresh_token: settings.refreshToken,
          grant_type: "refresh_token",
        }),
      });
    } catch {
      console.error("Gmail OAuth: no se pudo conectar al endpoint de tokens.");
      throw new AppError(503, "No pudimos conectar con el servicio de correo.");
    }

    let payload;
    try { payload = await response.json(); } catch { payload = {}; }
    if (!response.ok || typeof payload.access_token !== "string") {
      console.error("Gmail OAuth: renovación de token fallida.", {
        status: response.status,
        code: typeof payload.error === "string" && /^[a-zA-Z0-9_.-]+$/.test(payload.error)
          ? payload.error : "unknown",
      });
      throw new AppError(503, "No pudimos autenticar el servicio de correo.");
    }

    const lifetime = Number(payload.expires_in) || 3600;
    cachedAccessToken = {
      refreshToken: settings.refreshToken,
      value: payload.access_token,
      expiresAt: Date.now() + lifetime * 1000,
    };
    return payload.access_token;
  })();

  tokenRequest = { refreshToken: settings.refreshToken, promise };
  try {
    return await promise;
  } finally {
    if (tokenRequest?.promise === promise) tokenRequest = undefined;
  }
}

async function sendWithGmail(settings, message) {
  try {
    const composed = await messageComposer.sendMail({ from: settings.user, ...message });
    const raw = composed.message.toString("base64url");
    const accessToken = await gmailAccessToken(settings);
    const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({ raw }),
    });
    if (!response.ok) {
      let payload;
      try { payload = await response.json(); } catch { payload = {}; }
      console.error("Gmail API: envío fallido.", {
        status: response.status,
        code: typeof payload.error?.status === "string" ? payload.error.status : "unknown",
      });
      throw new AppError(503, "No pudimos enviar el correo. Inténtalo más tarde.");
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Gmail API: error de transporte.", {
      code: /^[A-Z][A-Z0-9_]*$/.test(error?.code || "") ? error.code : "UNKNOWN",
    });
    throw new AppError(503, "No pudimos enviar el correo. Inténtalo más tarde.");
  }
}
