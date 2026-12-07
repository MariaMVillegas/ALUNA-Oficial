import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { accounts } from "../src/application/account-service.js";
import { repo } from "../src/infrastructure/repository.js";
import { pool } from "../src/infrastructure/database.js";
import { hashPassword } from "../src/infrastructure/security.js";
import { account } from "../src/domain/schemas.js";
const rl = createInterface({ input: stdin, output: stdout });
try {
  const [count] = await repo.query(
    "SELECT COUNT(*) AS n FROM users WHERE role='admin' AND active=1 AND deleted_at IS NULL",
  );
  if (count.n)
    throw Error(
      "Ya existe un administrador. Crea los siguientes desde el panel.",
    );
  const name = await rl.question("Nombre: ");
  const email = await rl.question("Correo: ");
  const password = await rl.question(
    "Contraseña (se verá mientras escribes, mínimo 8 caracteres): ",
  );
  const d = account.parse({ name, email, password, role: "admin" });
  await repo.create("users", {
    name: d.name,
    email: d.email,
    role: "admin",
    onboarding: "email",
    password_hash: await hashPassword(d.password),
  });
  console.log("Administrador creado.");
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await pool.end();
}
