# Rediseño integral del frontend de ALUNA

## Criterio de integración

El proyecto original se mantiene como fuente de verdad. La referencia visual se usó para trasladar jerarquía, espaciado, navegación lateral, tarjetas, formularios, estados y comportamiento responsive sin sustituir los servicios ni concentrar la aplicación en un componente monolítico.

## Matriz de correspondencia

| Función original | Presentación integrada | Conexión conservada |
| --- | --- | --- |
| Inicio por rol | Dashboard, métricas, accesos rápidos y tarjetas bento | `dataService.dashboard()` y servicios de citas, ánimo, actividades y contenido |
| Cuestionarios | Catálogo, formularios, borradores, consentimiento y revisión | API de evaluaciones y permisos por rol |
| Bienestar | Registro de ánimo, tendencia, actividades y progreso | API de estados de ánimo y actividades |
| Citas | Selector de profesional, fecha y horario; agenda y atención | API de disponibilidad, reservas y estados |
| Muro anónimo | Compositor, moderación, reacciones y comentarios | API de comunidad; identidad no expuesta |
| Recursos y cuentos | Catálogo responsive, favoritos y reproductor | API de contenido y audio real |
| Notificaciones | Contador, listado y estados de lectura | API de notificaciones |
| Perfil y cuentas | Formularios, gestión administrativa y confirmaciones | API de perfil, cuentas, roles y auditoría |
| Accesibilidad | Panel, idioma, contraste, modo oscuro, filtros, lector y teclado | Preferencias locales e i18n español/Qhichwa |
| Interacción multimodal | Estados visuales y anuncios accesibles | Scripts de voz, audio y retroalimentación existentes |

## Mejoras aplicadas

- Diseño responsive con sidebar adaptable, topbar, tarjetas, tablas desplazables y formularios con objetivos táctiles de al menos 44 px.
- Estados loading, empty, error, éxito y contenido disponible en los módulos conectados.
- Navegación por teclado, foco visible, confirmaciones accesibles y respeto a movimiento reducido.
- Acceso persistente a ayuda inmediata conectado al diálogo ya existente, sin simular atención clínica.
- Enlace “Saltar al contenido principal” para usuarios de teclado y lectores de pantalla.
- Cobertura visual del modo oscuro para campos, opciones, modales, tablas y utilidades de Flowbite.
- Conservación de la paleta violeta/azul de ALUNA, tipografías Nunito Sans/Poppins y componentes Flowbite/Tailwind.

## Arquitectura conservada

- `presentation`: pantallas y componentes visuales.
- `application`: casos de uso, servicios, búsqueda, evaluaciones y hooks.
- `domain`: modelos y reglas compartidas.
- `infrastructure`: cliente HTTP centralizado.
- Backend por capas con autenticación, autorización y validación en servidor.

No se copiaron los datos demostrativos ni la arquitectura monolítica del frontend de referencia. Tampoco se modificaron endpoints, reglas de roles, credenciales, base de datos o contratos de API.

## Validación ejecutada

```text
frontend: npm run check
frontend: npm run build
backend:  npm test
```

Resultados de esta entrega:

- Astro Check: 38 archivos, 0 errores, 0 advertencias y 0 sugerencias.
- Build de Astro: 2 rutas estáticas generadas correctamente.
- Backend: 9 pruebas unitarias superadas.
- Ejecución local: frontend HTTP 200 y `/api/health` con estado `ok`.
- Integración pública: `/api/posts/public` respondió correctamente con datos de MySQL.
- Roles: inicio y cierre de sesión correctos para estudiante, profesional y administrador; cada cuenta obtuvo HTTP 200 en un recurso permitido y HTTP 403 en uno ajeno a su rol.

La prueba de integración completa requiere MySQL con el esquema del proyecto y las variables reales de `backend/.env`; no deben sustituirse por credenciales inventadas.
