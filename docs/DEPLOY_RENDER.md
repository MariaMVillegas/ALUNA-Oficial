# Despliegue de ALUNA en Render

El archivo `render.yaml` define dos servicios gratuitos: una API Node.js 24 y el frontend estático Astro (los sitios estáticos de Render no tienen plan de cómputo). La aplicación requiere una base MySQL externa; el Blueprint conserva MySQL en Aiven y Render no crea una base para este servicio.

## Antes de desplegar

1. En Aiven, habilita las conexiones desde Render y carga el esquema vigente de `database/aluna.sql`. Comprueba que las migraciones de ese esquema correspondan a la versión del código que vas a publicar. Descarga el certificado CA de Aiven.
2. Desde Render, crea un **Blueprint** conectado a este repositorio y confirma la creación de `aluna-api` y `aluna-web`.
3. En Render, agrega el certificado CA descargado de Aiven como **Secret File** con el nombre `ca.pem`; quedará disponible en `/etc/secrets/ca.pem`. Al configurar el Blueprint, introduce `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y `DB_NAME` con los datos de Aiven. El Blueprint ya configura `DB_SSL_CA=/etc/secrets/ca.pem` y `DB_SSL=true`. El backend lee el contenido del archivo y lo entrega a mysql2 como CA, conservando la validación del certificado y del nombre del servidor (`rejectUnauthorized` y `verifyIdentity`). No desactives estas comprobaciones. `NODE_EXTRA_CA_CERTS` no es necesario para la conexión mysql2, que recibe la CA explícitamente.
4. Si necesitas correo saliente, configura SMTP con un proveedor que permita conexiones desde Render por un puerto no bloqueado; el Blueprint propone `SMTP_PORT=2525` y `SMTP_SECURE=false`. Proporciona `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` y `SMTP_FROM` según el proveedor. El Blueprint genera `EMAIL_OTP_SECRET` automáticamente.
5. Espera a que la API y el frontend terminen el despliegue. La API ofrece `https://aluna-api.onrender.com/api/health`; esa comprobación también confirma que puede consultar MySQL. La API escucha obligatoriamente en el puerto `3003`, configurado en el Blueprint.

Los nombres `aluna-api` y `aluna-web` determinan las direcciones incluidas en `PUBLIC_API_URL` y `FRONTEND_URL`. Si cambias los nombres, actualiza esas variables para que el frontend llame a la API y la API permita el origen correcto.

## Límites del plan gratuito

- **Almacenamiento:** el servicio gratuito no tiene disco persistente y su sistema de archivos es efímero. Los audios que suban usuarios al backend pueden perderse al reiniciar, desplegar o al entrar en inactividad; los enlaces de esos archivos guardados en MySQL dejarían de funcionar. Los audios incluidos en `frontend/public/aluna/audio` se conservan en el repositorio y se publican con el frontend; no se eliminan ni dependen del disco de la API.
- **Disponibilidad:** el backend gratuito se suspende después de 15 minutos sin tráfico, puede tardar alrededor de un minuto en despertar y puede reiniciarse. Render incluye 750 horas gratuitas de instancia por espacio de trabajo al mes, sujetas a límites de ancho de banda y compilación.
- **Correo:** Render bloquea el tráfico SMTP saliente en los puertos 25, 465 y 587 para servicios gratuitos. Por eso Gmail y otros SMTP en esos puertos no enviarán mensajes. Usa un proveedor que ofrezca un puerto SMTP alternativo permitido, como 2525, y verifica que funcione desde Render. Si no hay SMTP accesible, el registro/verificación por correo y la recuperación de contraseña no podrán enviar sus mensajes.
- **Base de datos:** Aiven es un servicio externo y sus costos, cuotas y disponibilidad son independientes de Render. El servicio gratuito también está sujeto a límites de uso y Render advierte que puede suspender aplicaciones que generen tráfico externo inusualmente alto.

El plan gratuito no ofrece Shell ni trabajos puntuales. Para crear el primer administrador, ejecuta `npm run admin` en un entorno local configurado con las variables de Aiven y SMTP, o utiliza un método administrativo seguro conectado a la base. El script solicita nombre, correo y contraseña; no guardes contraseñas en el repositorio.

Para limitaciones vigentes, consulta [Render Free](https://render.com/docs/free).
