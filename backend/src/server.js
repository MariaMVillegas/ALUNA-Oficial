import { app } from "./app.js";
import { pool } from "./infrastructure/database.js";
if (process.env.PORT && process.env.PORT !== "3003")
  throw new Error("ALUNA API requiere PORT=3003.");
await pool.query("SET time_zone='+00:00'");
const server = app.listen(3003, () =>
  console.log("ALUNA API lista en puerto 3003"),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () =>
    server.close(async () => {
      await pool.end();
      process.exit(0);
    }),
  );
