# ALUNA como PWA

El frontend sirve el manifiesto y el service worker desde la raíz de su propio origen. El worker precarga el shell público, la página sin conexión y los iconos; después puede guardar archivos estáticos públicos de Astro y `/aluna/`. No intercepta ni almacena rutas de API, formularios, imágenes privadas, solicitudes con credenciales, peticiones `POST`, rangos multimedia ni URLs con parámetros.

Al recuperar la conexión, ALUNA actualiza únicamente recursos públicos en caché. No existe una cola offline de acciones personales: respuestas de bienestar, citas, credenciales y cualquier cambio de cuenta deben enviarse de nuevo cuando haya conexión. Las preferencias de accesibilidad existentes se limitan al almacenamiento local del navegador.

Las versiones del worker se distinguen con el prefijo `VERSION` en `frontend/public/sw.js`. Una nueva versión espera confirmación en la interfaz antes de activarse; la página se recarga solo después de que el usuario acepte.

El modo de instalación y la página offline requieren HTTPS en despliegues públicos; `localhost` también permite probar service workers. El servidor estático debe servir `sw.js` desde `/sw.js` con alcance `/`, y ofrecer las rutas `/404/` y `/500/` como páginas de recuperación.

Desde `frontend`, valida con `npm test`, `npx tsc --noEmit`, `npm run check` y `npm run build`.
