# ALUNA | Astro 6 + Tailwind 4 + Node.js 24 + MySQL

## Inicio local (Windows / XAMPP)
1. Inicia MySQL en XAMPP. Importa `database/bd_aluna.sql` desde phpMyAdmin en una instalación nueva. Si ya existe aluna, respáldala y usa una base nueva para evitar conflictos de IDs o esquemas previos. El SQL no borra datos.
2. Instala Node.js 24. En `backend`, verifica `.env` (root sin clave es solo el ejemplo local de XAMPP). Ejecuta `npm install` y `npm run dev`.
3. En otra terminal, entra a `frontend`, ejecuta `npm install` y `npm run dev`.
4. Abre http://localhost:3003. API: http://localhost:3000/api/health.

## Cuentas ficticias activas
Todas usan `Aluna1234!` (solo demostración).

- admin@aluna.test : admin
- profesional1@aluna.test : professional
- profesional2@aluna.test : professional
- estudiante1@aluna.test : student
- estudiante2@aluna.test : student

La base incluye 17 tablas, perfiles, citas, horarios, publicaciones, recursos, favoritos y notificaciones de prueba. Las sesiones se generan al iniciar sesión. No hay datos clínicos reales. Los horarios se calculan al importar por primera vez. No uses estas cuentas en producción.

Se conserva la arquitectura en capas y diseño original. Los lockfiles anteriores se retiraron para resolver las nuevas dependencias mediante npm install. La instalación y compilación con Node 24 y la importación en MySQL deben verificarse localmente; el entorno de entrega no tiene acceso al registro npm ni MySQL.
