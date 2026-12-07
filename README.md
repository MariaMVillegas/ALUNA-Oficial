# ALUNA | Astro 6 + Tailwind 4 + Node.js 24 + MySQL

## Inicio local (Windows / XAMPP)
1. Inicia MySQL en XAMPP. En una instalación nueva importa `database/bd_aluna.sql` y aplica las migraciones pendientes en orden. Sobre una base existente aplica solo las que falten. La sección Mi cuenta requiere [07_my_account.sql](database/07_my_account.sql). El envío del código para cambiar el correo usa el mismo SMTP descrito en la [guía de migración y correo](docs/onboarding.md).
2. Instala Node.js 24. En `backend`, verifica `.env` (root sin clave es solo el ejemplo local de XAMPP). Ejecuta `npm install` y `npm run dev`.
3. En otra terminal, entra a `frontend`, ejecuta `npm install` y `npm run dev`.
4. Abre http://localhost:3003. API: http://localhost:3000/api/health.

## Cuentas ficticias para desarrollo

Las cuentas iniciales usan `Aluna1234!` si conservan su clave original. En `NODE_ENV=development`, estas cinco cuentas predeterminadas pueden iniciar sesión con su contraseña sin código de correo.

- admin@aluna.test : admin
- profesional1@aluna.test : professional
- profesional2@aluna.test : professional
- estudiante1@aluna.test : student
- estudiante2@aluna.test : student

El volcado inicial incluye perfiles, citas, horarios, publicaciones, recursos, favoritos y notificaciones de prueba. Los horarios se calculan al importar por primera vez. Usa estas cuentas exclusivamente en desarrollo.

El proyecto usa arquitectura en capas. La verificación con Node 24 y MySQL se describe en la [guía de pruebas](docs/onboarding.md#pruebas).
