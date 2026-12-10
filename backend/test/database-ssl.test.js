import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const originalDbSsl = process.env.DB_SSL;
const originalDbSslCa = process.env.DB_SSL_CA;
const directory = mkdtempSync(join(tmpdir(), "aluna-db-ssl-"));
const caPath = join(directory, "ca.pem");
const caContents = "-----BEGIN CERTIFICATE-----\ntest CA\n-----END CERTIFICATE-----\n";
writeFileSync(caPath, caContents);
process.env.DB_SSL = "true";
process.env.DB_SSL_CA = caPath;

const { pool } = await import("../src/infrastructure/database.js");

test.after(async () => {
  await pool.end();
  rmSync(directory, { recursive: true, force: true });
  if (originalDbSsl === undefined) delete process.env.DB_SSL;
  else process.env.DB_SSL = originalDbSsl;
  if (originalDbSslCa === undefined) delete process.env.DB_SSL_CA;
  else process.env.DB_SSL_CA = originalDbSslCa;
});

test("mysql2 recibe el contenido de la CA y mantiene la validación TLS", () => {
  const { ssl } = pool.pool.config.connectionConfig;
  assert.equal(ssl.ca, caContents);
  assert.equal(ssl.rejectUnauthorized, true);
  assert.equal(ssl.verifyIdentity, true);
});
