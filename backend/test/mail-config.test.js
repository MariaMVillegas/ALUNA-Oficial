import test from "node:test";
import assert from "node:assert/strict";
import { requireMail, sendReset, sendVerification } from "../src/infrastructure/mail.js";

const keys = [
  "SMTP_HOST", "SMTP_PORT", "SMTP_SECURE", "SMTP_USER", "SMTP_PASS",
  "SMTP_PASSWORD", "SMTP_FROM", "FRONTEND_URL", "NODE_ENV", "GMAIL_CLIENT_ID",
  "GMAIL_CLIENT_SECRET", "GMAIL_REFRESH_TOKEN", "GMAIL_USER",
];

async function withEnvironment(values, run) {
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  for (const key of keys) delete process.env[key];
  Object.assign(process.env, values);
  try {
    await run();
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

test("el entorno local conserva SMTP con STARTTLS", async () => {
  await withEnvironment({
    NODE_ENV: "development",
    SMTP_HOST: "smtp.example.test",
    SMTP_PORT: "2525",
    SMTP_SECURE: "false",
    SMTP_USER: "aluna@example.test",
    SMTP_PASS: "fictitious-test-password",
    SMTP_FROM: "ALUNA <no-reply@example.test>",
    FRONTEND_URL: "https://aluna.example.test",
  }, () => {
    assert.deepEqual(requireMail(), {
      provider: "smtp",
      host: "smtp.example.test",
      port: 2525,
      from: "ALUNA <no-reply@example.test>",
      user: "aluna@example.test",
      password: "fictitious-test-password",
      secure: false,
    });
  });
});

test("localhost usa OAuth sin SMTP y respeta un servidor SMTP explícito", async () => {
  await withEnvironment({
    NODE_ENV: "development",
    FRONTEND_URL: "http://localhost:4321",
    SMTP_HOST: "",
    SMTP_FROM: "aluna@example.test",
    GMAIL_CLIENT_ID: "test-client-id",
    GMAIL_CLIENT_SECRET: "test-client-secret",
    GMAIL_REFRESH_TOKEN: "test-refresh-token",
    GMAIL_USER: "aluna@example.test",
  }, () => {
    assert.equal(requireMail().provider, "gmail");
    process.env.SMTP_HOST = "localhost";
    assert.equal(requireMail().provider, "smtp");
  });
});

test("la configuración SMTP inválida indica nombres de campos sin exponer valores", async () => {
  await withEnvironment({
    NODE_ENV: "development",
    SMTP_HOST: "",
    SMTP_PORT: "2525",
    SMTP_SECURE: "false",
    SMTP_FROM: "",
    FRONTEND_URL: "https://aluna.example.test",
  }, () => {
    const originalConsoleError = console.error;
    let diagnostic;
    console.error = (...args) => { diagnostic = args; };
    try {
      assert.throws(() => requireMail(), { status: 503 });
      assert.deepEqual(diagnostic[1], { fields: ["SMTP_HOST", "SMTP_FROM"] });
      assert.doesNotMatch(JSON.stringify(diagnostic), /example\.test/);
    } finally {
      console.error = originalConsoleError;
    }
  });
});

test("producción selecciona Gmail API con OAuth y valida las variables necesarias", async () => {
  await withEnvironment({
    NODE_ENV: "production",
    FRONTEND_URL: "https://aluna.example.test",
    GMAIL_CLIENT_ID: "client-id",
    GMAIL_CLIENT_SECRET: "client-secret",
    GMAIL_REFRESH_TOKEN: "refresh-token",
    GMAIL_USER: "aluna@gmail.com",
  }, () => {
    assert.deepEqual(requireMail(), {
      provider: "gmail",
      clientId: "client-id",
      clientSecret: "client-secret",
      refreshToken: "refresh-token",
      user: "aluna@gmail.com",
    });
  });
});

test("verificación y recuperación se envían por Gmail API sobre HTTPS", async () => {
  await withEnvironment({
    NODE_ENV: "production",
    FRONTEND_URL: "https://aluna.example.test",
    GMAIL_CLIENT_ID: "test-client-id",
    GMAIL_CLIENT_SECRET: "test-client-secret",
    GMAIL_REFRESH_TOKEN: "test-refresh-token",
    GMAIL_USER: "aluna@gmail.com",
  }, async () => {
    const originalFetch = globalThis.fetch;
    const calls = [];
    globalThis.fetch = async (url, options) => {
      calls.push({ url: String(url), options });
      if (String(url) === "https://oauth2.googleapis.com/token")
        return new Response(JSON.stringify({ access_token: "test-access-token", expires_in: 3600 }));
      return new Response(JSON.stringify({ id: "test-message" }));
    };
    try {
      await sendVerification({
        email: "student@example.test", name: "Estudiante", code: "123456", expiresMinutes: 10,
      });
      await sendReset("student@example.test", "a".repeat(64));

      assert.equal(calls.filter(({ url }) => url.endsWith("/token")).length, 1);
      const sends = calls.filter(({ url }) => url.includes("/messages/send"));
      assert.equal(sends.length, 2);
      for (const { options } of sends) {
        assert.equal(options.headers.Authorization, "Bearer test-access-token");
        const { raw } = JSON.parse(options.body);
        const mime = Buffer.from(raw, "base64url").toString("utf8");
        assert.match(mime, /student@example\.test/);
      }
      assert.match(Buffer.from(JSON.parse(sends[0].options.body).raw, "base64url").toString(), /123456/);
      assert.match(Buffer.from(JSON.parse(sends[1].options.body).raw, "base64url").toString(), /reset=/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
