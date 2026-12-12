# ALUNA como PWA

El frontend sirve el manifiesto y el service worker desde la raíz de su propio origen. El worker precarga el shell público, la página sin conexión y los iconos; después puede guardar archivos estáticos públicos de Astro y `/aluna/`. No intercepta ni almacena rutas de API, formularios, imágenes privadas, solicitudes con credenciales, peticiones `POST`, rangos multimedia ni URLs con parámetros.

Al recuperar la conexión, ALUNA actualiza únicamente recursos públicos en caché y sincroniza los favoritos pendientes con las rutas autenticadas existentes. IndexedDB conserva solo el UUID del contenido, el estado favorito, una revisión y una partición SHA-256 derivada del UUID de cuenta; no conserva el UUID de cuenta, identidad, contraseña, sesión, respuestas psicológicas ni texto del cuento. La clave compuesta por cuenta y contenido coalesce cambios repetidos; operaciones `PUT`/`DELETE` idempotentes permiten reintentar sin duplicar favoritos. Las preferencias de accesibilidad existentes siguen limitadas al almacenamiento local del navegador.

Respuestas de bienestar, citas, credenciales y cambios de cuenta no se encolan offline. Si falla la persistencia local, el favorito no se envía al servidor. Si falla la sincronización, el cambio permanece pendiente en IndexedDB hasta una nueva conexión de la misma cuenta.

Las versiones del worker se distinguen con el prefijo `VERSION` en `frontend/public/sw.js`. Una nueva versión espera confirmación en la interfaz antes de activarse; la página se recarga solo después de que el usuario acepte.

El modo de instalación y la página offline requieren HTTPS en despliegues públicos; `localhost` también permite probar service workers. El servidor estático debe servir `sw.js` desde `/sw.js` con alcance `/`, y ofrecer las rutas `/404/` y `/500/` como páginas de recuperación.

Desde `frontend`, valida con `npm test`, `npx tsc --noEmit`, `npm run check` y `npm run build`.
