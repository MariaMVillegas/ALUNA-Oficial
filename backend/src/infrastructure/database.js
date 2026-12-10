import { readFileSync } from "node:fs";
import mysql from "mysql2/promise";

const sslEnabled = process.env.DB_SSL === "true";
const sslCaPath = process.env.DB_SSL_CA;

if (sslEnabled && !sslCaPath) {
  throw new Error("DB_SSL_CA debe apuntar al archivo CA de MySQL cuando DB_SSL=true.");
}

export const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "aluna",
  connectionLimit: 10,
  timezone: "Z",
  dateStrings: true,
  charset: "utf8mb4",
  ...(sslEnabled ? {
    ssl: {
      ca: readFileSync(sslCaPath, "utf8"),
      rejectUnauthorized: true,
      verifyIdentity: true,
    },
  } : {}),
});
// Aplicar UTC a cada conexión del pool, también a las creadas después del arranque.
pool.on("connection", (connection) => {
  connection.query("SET time_zone='+00:00'");
});
export async function query(sql, params = [], db = pool) {
  const [rows] = await db.execute(sql, params);
  return rows;
}
export async function transaction(fn) {
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const result = await fn(db);
    await db.commit();
    return result;
  } catch (e) {
    await db.rollback();
    throw e;
  } finally {
    db.release();
  }
}
