import { app } from "./app.js";
import { pool } from "./infrastructure/database.js";
await pool.query("SET time_zone='+00:00'");
const server = app.listen(Number(process.env.PORT || 3000), () =>
  console.log("ALUNA API lista en puerto", process.env.PORT || 3000),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () =>
    server.close(async () => {
      await pool.end();
      process.exit(0);
    }),
  );
