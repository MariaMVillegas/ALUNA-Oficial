# API ALUNA

Node.js 24, Express 5, mysql2. Configura `.env` antes de arrancar.

```bash
npm install
npm run admin
npm run dev
```

Rutas documentadas en `../docs/API.md`. Arquitectura en `../docs/ARQUITECTURA.md`.

## Correo: Gmail API en Render, SMTP local

En producción, las notificaciones usan Gmail API por HTTPS y OAuth 2.0. En desarrollo local se mantiene SMTP. Los flujos de registro, OTP, recuperación de contraseña y creación de cuentas administradas siguen usando `sendVerification` o `sendReset` sin cambios de lógica.

### Configurar Google Cloud

1. Crea o selecciona un proyecto en Google Cloud Console y habilita **Gmail API**.
2. Configura la pantalla de consentimiento OAuth. Añade la cuenta propietaria de ALUNA como usuario de prueba mientras configuras la integración. Antes de operar públicamente, revisa el estado de publicación y verificación que Google requiera para el alcance Gmail.
3. Crea un ID de cliente OAuth de tipo **Aplicación web**. Añade `https://developers.google.com/oauthplayground` como URI de redirección autorizada.
4. Abre OAuth 2.0 Playground y, en la configuración (icono de engranaje), activa **Use your own OAuth credentials**. Introduce el ID y secreto del cliente recién creado.
5. Solicita únicamente el alcance `https://www.googleapis.com/auth/gmail.send`, autoriza con la misma cuenta Gmail que enviará los mensajes y canjea el código por tokens.
6. Copia el `refresh_token` devuelto. No lo compartas ni lo añadas al repositorio. Confirma que `GMAIL_USER` sea exactamente la cuenta que concedió el acceso.

Las aplicaciones OAuth externas en estado de pruebas pueden recibir refresh tokens con vigencia limitada. Para producción estable, configura la publicación/consentimiento según los requisitos actuales de Google; no desactives la verificación OAuth ni amplíes el alcance.

### Variables en Render

Configura en el servicio `aluna-api`:

| Variable | Valor/formato |
|---|---|
| `GMAIL_CLIENT_ID` | ID de cliente OAuth de Google, normalmente termina en `.apps.googleusercontent.com`. |
| `GMAIL_CLIENT_SECRET` | Secreto del mismo cliente OAuth. |
| `GMAIL_REFRESH_TOKEN` | Refresh token obtenido con el alcance `gmail.send`. |
| `GMAIL_USER` | Dirección completa de la cuenta Gmail autorizada, por ejemplo `aluna@gmail.com`. |
| `FRONTEND_URL` | Origen de la web, por ejemplo `https://aluna-web-978p.onrender.com`, sin ruta final. |
| `EMAIL_OTP_SECRET` | Clave aleatoria de al menos 32 bytes; Render ya la genera como secreto. |

Render debe mantener `NODE_ENV=production` y `PORT=3003`. En producción el código usa exclusivamente Gmail API; las variables `SMTP_*` se conservan para ejecución local. El access token OAuth se solicita por HTTPS, se guarda solo en memoria hasta su expiración y no se escribe en logs. Los mensajes MIME se envían a `users/me/messages/send` con codificación base64url.

No se requiere abrir conexiones SMTP desde Render. En caso de error se registran el estado HTTP y un código no sensible, nunca el secreto, refresh token, access token ni el contenido del mensaje.

La API se ejecuta detrás de un único proxy de Render. `trust proxy` se limita a un salto para obtener la IP cliente que usa `express-rate-limit`, sin confiar en todos los saltos de `X-Forwarded-For`.

`npm test` ejecuta pruebas unitarias sin base de datos. `npm run test:integration` ejecuta peticiones HTTP reales y escribe datos de prueba: úsalo únicamente con una base de pruebas vacía cuyo nombre termine en `_test`, creada con el esquema incluido. Sus correos tienen sufijos aleatorios para evitar colisiones. Las pruebas conservan sus registros para inspección.

## Datos sintéticos para evaluación heurística

El seed puede usar la base existente `aluna` o una base dedicada `_eval`/`_evaluation`. Con `aluna`, los datos sintéticos compartirán la base y el backend de Render con los datos actuales. Los cinco administradores sintéticos tendrán el rol administrador existente y podrán acceder a información preexistente según los permisos actuales del sistema; el seed no implementa aislamiento por cuenta. No lo ejecutes si eso no es aceptable. Para `aluna`, el preflight permite únicamente las cinco cuentas de demostración fijadas por el esquema y las cuentas del propio seed; cualquier otra cuenta hace abortar la carga para evitar exponer datos personales o psicológicos. El script no actualiza registros existentes, rechaza colisiones de IDs/correos y no envía correos. Usa `DB_*`, `DB_SSL=true`, `DB_SSL_CA` y `EVALUATION_DATABASE_NAME=aluna` en el `.env` local ignorado.

Antes de ejecutar contra `aluna`, realiza y comprueba un respaldo Aiven restaurable. Desde Codespaces, en `backend/`, ejecuta primero el preflight de solo lectura con `--confirm-existing-test-data`, que reconoce la confirmación del operador solo si se mantienen exactamente dos administradores, dos profesionales, tres estudiantes y los conteos de datos de prueba revisados. Si los conteos cambian, **detente**; no eludas esa comprobación. Después revisa el plan y ejecuta la carga explícita:

```bash
npm run seed:evaluation -- --check-shared-data --confirm-database=aluna --confirm-existing-test-data
npm run seed:evaluation -- --plan
npm run seed:evaluation -- --confirm-database=aluna --backup-confirmed --acknowledge-shared-data --confirm-existing-test-data
```

La carga exige que `DB_NAME`, `EVALUATION_DATABASE_NAME` y `--confirm-database` sean exactamente `aluna`, además de `--backup-confirmed`, `--acknowledge-shared-data` y `--confirm-existing-test-data`. El script no forma parte de los comandos de build o start de Render; no se ejecuta durante despliegues. `--check-shared-data` es de solo lectura y requiere conexión; `--plan` no se conecta a MySQL. Tras la carga, `npm run seed:evaluation -- --verify --confirm-database=aluna --confirm-existing-test-data` comprueba cantidades, fotos JPEG únicas, estados de cuenta y hashes de las tres credenciales representativas sin imprimirlas. Para retirar los registros del seed después de evaluar, la misma base y confirmaciones son obligatorias: añade `--remove`. La retirada elimina únicamente IDs reservados por el seed; si cuentas existentes tienen favoritos sobre contenido sintético, o hay otras relaciones externas que impidan borrar, se detiene y la transacción revierte los cambios.

Para generar o reemplazar el CSV en otro entorno, define en el `.env` ignorado `EVALUATION_ADMIN_PASSWORD`, `EVALUATION_PROFESSIONAL_PASSWORD` y `EVALUATION_STUDENT_PASSWORD`, y ejecuta `npm run seed:evaluation:credentials`. El archivo `.private-data/evaluation-credentials.csv` tiene permisos privados y está excluido de Git; no lo compartas ni lo subas al repositorio.

Las respuestas exitosas usan `{ "data": ... }`; una lista sin resultados se devuelve como `200` con `data: []`, no como error. Los errores HTTP incluyen `{ "error": "..." }` y se distinguen por su estado: `400` validación, `401` falta de autenticación, `403` falta de autorización, `404` recurso o ruta inexistente, y `5xx` fallo del servidor o servicio. Un error de conexión, timeout o bloqueo de CORS que impida recibir una respuesta HTTP no tiene estado ni cuerpo de API: el frontend debe detectarlo y resolver su presentación/recuperación; no se convierte en un error backend `5xx`.

Los audios MP3 de cuentos se guardan en `uploads/story-audio` (máximo 30 MB por archivo), separados de MySQL. La ruta de reproducción es pública y usa nombres aleatorios; sube solo audios que puedan compartirse públicamente. Incluye esa carpeta en los respaldos junto con la base de datos.
