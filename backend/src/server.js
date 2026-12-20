import { detectSchedules, startRenewal } from "./application/schedule-service.js";
import { app } from "./app.js";
import { pool } from "./infrastructure/database.js";
const port = Number(process.env.PORT || 3003);
if (port !== 3003)
  throw new Error("ALUNA API requiere PORT=3003.");
await pool.query("SET time_zone='+00:00'");
await detectSchedules();
const stopRenewal = startRenewal();
const server = app.listen(port, () =>
  console.log(`ALUNA API lista en puerto ${port}`),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    stopRenewal();
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  });
