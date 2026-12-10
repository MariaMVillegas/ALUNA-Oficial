import test from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/app.js";

test("CORS permite el frontend configurado y logout limpia la cookie", async () => {
  const origin = process.env.FRONTEND_URL || "http://localhost:4321";
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));

  try {
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const logout = await fetch(`${base}/auth/logout`, {
      method: "POST",
      headers: { Origin: origin },
    });
    assert.equal(logout.status, 200);
    assert.equal(logout.headers.get("access-control-allow-origin"), origin);
    assert.equal(logout.headers.get("access-control-allow-credentials"), "true");
    const clearedCookie = logout.headers.get("set-cookie");
    assert.match(clearedCookie, /aluna_session=;/);
    assert.match(clearedCookie, /Path=\/api/);
    assert.match(clearedCookie, /HttpOnly/);
    assert.match(
      clearedCookie,
      process.env.NODE_ENV === "production" ? /SameSite=None/ : /SameSite=Lax/,
    );
    assert.equal(
      /;\s*Secure(?:;|$)/i.test(clearedCookie),
      process.env.NODE_ENV === "production",
    );

    const forbidden = await fetch(`${base}/auth/logout`, {
      method: "POST",
      headers: { Origin: "https://evil.example" },
    });
    assert.equal(forbidden.status, 403);
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
