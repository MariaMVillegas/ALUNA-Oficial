# Despliegue de ALUNA en Render

El archivo `render.yaml` define dos servicios: una API Node.js 24 y el frontend estático Astro. La aplicación requiere una base MySQL externa; Render no crea una base MySQL para este Blueprint.

## Antes de desplegar

1. Crea una base MySQL compatible con el proyecto en un proveedor externo, habilita conexiones desde Render y carga el esquema vigente de `database/aluna.sql`. Comprueba que las migraciones de ese esquema correspondan a la versión del código que vas a publicar. Configura TLS si tu proveedor lo ofrece.
2. Desde Render, crea un **Blueprint** conectado a este repositorio y confirma la creación de `aluna-api` y `aluna-web`.
3. Al configurar el Blueprint, introduce las variables `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` y `DB_SSL` que correspondan a tu proveedor. `DB_SSL` debe ser `true` si la conexión se configuró para TLS; si la base requiere una CA privada, configura también `DB_SSL_CA` en el servicio `aluna-api`.
4. Completa SMTP con un host y remitente autorizados. Para SMTP autenticado, proporciona `SMTP_USER` y `SMTP_PASS`; ambos pueden quedar vacíos si el proveedor no requiere autenticación. El Blueprint genera `EMAIL_OTP_SECRET` automáticamente. Sin una configuración SMTP válida, registro, verificación y recuperación por correo no estarán disponibles.
5. Espera a que la API y el frontend terminen el despliegue. La API ofrece `https://aluna-api.onrender.com/api/health`; esa comprobación también confirma que puede consultar MySQL.

Los nombres `aluna-api` y `aluna-web` determinan las direcciones incluidas en `PUBLIC_API_URL` y `FRONTEND_URL`. Si cambias los nombres, actualiza esas variables para que el frontend llame a la API y la API permita el origen correcto.

## Persistencia y administrador

La API guarda los audios subidos en `/var/data/story-audio`, respaldado por un disco persistente de 1 GB. El plan `0.5c-512mb` y el disco son de pago en Render; revisa sus precios antes de confirmar. No quites el disco en producción: el sistema de archivos efímero puede borrar los audios después de un redeploy o reinicio y dejar enlaces guardados en MySQL sin su archivo.

Cuando la API esté sana, abre el Shell del servicio `aluna-api` y ejecuta `npm run admin` para crear el primer administrador. El script solicita nombre, correo y contraseña. Después, comprueba el correo de verificación con el SMTP configurado.

Los archivos de audio incluidos en `frontend/public/aluna/audio` se publican junto al frontend y no necesitan el disco persistente.
