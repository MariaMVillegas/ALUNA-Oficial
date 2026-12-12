# ALUNA | Astro 6 + Tailwind 4 + Node.js 24 + MySQL

## Inicio local (Windows / XAMPP)

1. Inicia MySQL o MariaDB. El repositorio incluye [aluna.sql](database/aluna.sql), un volcado con estructura y datos; úsalo únicamente en una base nueva y después de revisar su contenido. No lo importes sobre una base existente. Los archivos SQL de migración incremental mencionados en versiones anteriores no están incluidos en el repositorio.
2. Instala Node.js 24 y configura `backend/.env`, incluida la [configuración SMTP](docs/onboarding.md#smtp). En `backend` ejecuta `npm install`, crea el primer administrador real con `npm run admin` en una instalación nueva y ejecuta `npm run dev`.
3. En `frontend`, ejecuta `npm install` y `npm run dev`. Abre <http://localhost:4321>. La API responde en <http://localhost:3003/api/health>.

El proyecto usa arquitectura en capas con Express, Astro 6 y Tailwind CSS 4. Consulta la [guía de pruebas](docs/onboarding.md#pruebas).

La instalación como PWA, el almacenamiento limitado a recursos públicos y las restricciones de privacidad offline se describen en la [guía PWA](docs/PWA.md).

## Despliegue en Render

El Blueprint está en [render.yaml](render.yaml). Antes de desplegar, configura la base MySQL externa y las variables SMTP siguiendo la [guía de Render](docs/DEPLOY_RENDER.md).
