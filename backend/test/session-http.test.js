import test from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/app.js";
import { pool } from "../src/infrastructure/database.js";
import { repo } from "../src/infrastructure/repository.js";
import { auth } from "../src/application/auth-service.js";

test("CORS permite el frontend configurado y logout limpia la cookie", async () => {
  assert.equal(app.get("trust proxy"), 1);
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

    const unauthenticated = await fetch(`${base}/auth/me`, {
      headers: { Origin: origin },
    });
    assert.equal(unauthenticated.status, 401);
    assert.deepEqual(await unauthenticated.json(), {
      error: "Inicia sesión para continuar.",
    });

    const originalCurrent = auth.current;
    auth.current = async () => ({ id: "student", role: "student" });
    try {
      const unauthorizedRole = await fetch(`${base}/users`, {
        headers: { Origin: origin },
      });
      assert.equal(unauthorizedRole.status, 403);
      assert.ok((await unauthorizedRole.json()).error);
    } finally {
      auth.current = originalCurrent;
    }

    const invalid = await fetch(`${base}/auth/login`, {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(invalid.status, 400);
    assert.ok((await invalid.json()).error);

    const savedConsoleError = console.error;
    const proxyWarnings = [];
    console.error = (...args) => proxyWarnings.push(args.join(" "));
    try {
      const forwarded = await fetch(`${base}/auth/register`, {
        method: "POST",
        headers: {
          Origin: origin,
          "Content-Type": "application/json",
          "X-Forwarded-For": "198.51.100.23",
        },
        body: JSON.stringify({}),
      });
      assert.equal(forwarded.status, 400);
      assert.ok(!(await forwarded.json()).data);
      assert.doesNotMatch(proxyWarnings.join(" "), /ERR_ERL_UNEXPECTED_X_FORWARDED_FOR/);
    } finally {
      console.error = savedConsoleError;
    }

    const originalCurrentForUnknownRoute = auth.current;
    auth.current = async () => ({ id: "student", role: "student" });
    try {
      const missingRoute = await fetch(`${base}/not-a-route`, {
        headers: { Origin: origin },
      });
      assert.equal(missingRoute.status, 404);
      assert.ok((await missingRoute.json()).error);
    } finally {
      auth.current = originalCurrentForUnknownRoute;
    }

    const originalExecute = repo.execute;
    repo.execute = async () => [];
    try {
      const empty = await fetch(`${base}/posts/public`, {
        headers: { Origin: origin },
      });
      assert.equal(empty.status, 200);
      assert.deepEqual(await empty.json(), { data: [] });

      const originalCurrent = auth.current;
      auth.current = async () => ({ id: "professional", role: "professional" });
      try {
        const missingResource = await fetch(
          `${base}/professionals/00000000-0000-4000-8000-000000000000/photo`,
          { headers: { Origin: origin } },
        );
        assert.equal(missingResource.status, 404);
        assert.ok((await missingResource.json()).error);
      } finally {
        auth.current = originalCurrent;
      }
    } finally {
      repo.execute = originalExecute;
    }

    const originalQuery = pool.query;
    const originalConsoleError = console.error;
    pool.query = () => Promise.reject(new Error("database unavailable"));
    console.error = () => {};
    try {
      const failure = await fetch(`${base}/health`, {
        headers: { Origin: origin },
      });
      assert.equal(failure.status, 500);
      assert.deepEqual(await failure.json(), {
        error: "No se pudo completar la operación.",
      });
    } finally {
      pool.query = originalQuery;
      console.error = originalConsoleError;
    }
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
