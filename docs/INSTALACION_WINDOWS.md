# Instalación de ALUNA en Windows

## Base de datos existente

No hay migraciones incrementales versionadas en el repositorio para actualizar una base existente. No importes `database/aluna.sql` sobre una base con datos ni ejecutes scripts SQL no versionados. Antes de desplegar cambios de esquema, compara la estructura activa con la requerida por la aplicación y prepara una migración revisada, con respaldo completo almacenado fuera del repositorio y una ventana de mantenimiento.

Conserva también `backend/uploads/story-audio` al respaldar o mover la aplicación.

## Instalación nueva

1. Inicia MySQL o MariaDB en XAMPP. El volcado [aluna.sql](../database/aluna.sql) contiene estructura y sentencias `INSERT`; úsalo únicamente en una base nueva y después de revisar localmente su contenido. No lo importes en producción ni sobre una base existente.
2. Instala Node.js 24. En `backend`, configura `.env` a partir de `.env.example`, incluido el [SMTP](onboarding.md#smtp). Ejecuta `npm install`, `npm run admin` para crear el primer administrador y `npm run dev`.
3. En `frontend`, configura `.env` a partir de `.env.example` y ejecuta `npm install` y `npm run dev`. Abre <http://localhost:4321>. La API usa <http://localhost:3003/api/health>.

El audio de cuatro cuentos se sirve desde `frontend/public/aluna/audio`. El quinto se sirve desde `backend/uploads/story-audio`. Conserva ambas carpetas al desplegar.
