# Arquitectura en capas

La separación se aplica tanto al backend como al frontend. Astro sigue siendo el punto de entrada del sitio, y React mantiene las interacciones existentes dentro de una isla `client:load`.

## Backend

```mermaid
flowchart TD
  A[Cliente HTTP] --> B[Presentación: rutas y permisos]
  B --> C[Aplicación: casos de uso]
  C --> D[Infraestructura: repositorio y consultas]
  D --> E[(MySQL)]
  C --> F[Dominio: validaciones y errores]
```

| Capa | Archivos | Responsabilidad |
|---|---|---|
| Presentación | `src/presentation/routes.js`, `src/app.js` | HTTP, cookies, CORS, rate limit, autorización por rol y respuestas |
| Aplicación | `src/application/*-service.js` | Registro/login, gestión de cuentas, bienestar, citas, comunidad y contenidos |
| Dominio | `src/domain/schemas.js`, `errors.js` | Reglas de datos y errores del negocio; sin Express ni consultas SQL |
| Infraestructura | `database.js`, `repository.js`, `statements.js`, `security.js`, `mail.js` | Pool MySQL, transacciones, consultas parametrizadas, hash de contraseñas y correo |

Las consultas SQL se encuentran en `statements.js`; los servicios llaman `repo.execute` con una clave interna y parámetros. Las inserciones y actualizaciones usan una lista interna de tablas y campos construidos en los servicios, nunca nombres enviados directamente por el navegador. Es arquitectura en capas pragmática; no implementa contenedores de inyección de dependencias ni exige una clase por tabla.

**Ejemplo: reserva de cita.** La ruta valida la sesión y el rol estudiante. El servicio valida el horario, bloquea el registro dentro de una transacción, comprueba superposición y ocupación, crea la cita y sus notificaciones, y confirma la transacción. Si dos personas intentan reservar el mismo horario, una recibe un conflicto 409.

## Frontend

```mermaid
flowchart TD
  A[Páginas Astro y layout] --> B[Presentación: pantallas React]
  B --> C[Aplicación: servicios y hooks]
  C --> D[Infraestructura: cliente HTTP]
  D --> E[API Node.js]
  B --> F[Dominio: modelos y constantes]
  C --> F
```

| Capa | Carpeta | Ejemplo |
|---|---|---|
| Presentación | `src/presentation/` | `Accounts.tsx`, `Appointments.tsx`, `Wellbeing.tsx` |
| Aplicación | `src/application/` | `services.ts` coordina operaciones; `hooks.ts` controla carga, errores y envíos |
| Dominio | `src/domain/` | Roles, usuario, preguntas, actividades y formato de fechas |
| Infraestructura | `src/infrastructure/` | `http.ts` ejecuta fetch con cookie y traduce errores HTTP |

Los componentes no escriben en MySQL ni utilizan localStorage para registros o credenciales. Los datos se vuelven a consultar después de guardar para que la pantalla refleje el estado del servidor. Las cookies de sesión no están disponibles para JavaScript. Los componentes muestran carga, estados vacíos y errores; no simulan éxito si la API falla.

El anterior `AlunaApp.tsx` de 5.774 líneas se dividió en módulos. El archivo de presentación conserva portada, autenticación y marco visual. Las pantallas privadas fueron reconstruidas para trabajar con datos reales; no se promete identidad píxel a píxel con todas las pantallas del prototipo.

## Modelo de datos

| Tabla | Datos y relación principal |
|---|---|
| users | Datos comunes, rol, estado y hash; especialidad/colegiatura para profesionales |
| sessions | Hash del token de sesión, usuario y vencimiento |
| password_resets | Hash del token de recuperación de un solo uso |
| moods | Estado de ánimo y nota privados de un usuario |
| activity_completions | Actividad por usuario y día, sin duplicados |
| questionnaires | Ocho respuestas por envío; JSON, sin puntaje clínico |
| slots | Intervalos publicados por profesionales |
| appointments | Estudiante, horario, motivo y estado |
| session_notes | Una nota editable por cita, acceso del profesional asignado |
| posts | Publicaciones del muro y estado de moderación |
| comments | Comentarios asociados a publicaciones y moderación |
| likes | Apoyo de un usuario a una publicación, sin duplicados |
| reports | Reportes de publicaciones y resolución |
| content | Recursos y cuentos publicados por profesionales/administradores |
| favorites | Contenidos guardados por usuario |
| notifications | Notificaciones internas por usuario |
| audit_log | Operación, actor, registro afectado y fecha |

```mermaid
erDiagram
  users ||--o{ slots : publica
  users ||--o{ appointments : reserva
  slots ||--o{ appointments : historial
  appointments ||--o| session_notes : tiene
```

Un horario puede tener varias citas históricas canceladas, pero el servicio permite una sola reserva vigente. El bloqueo transaccional protege esta regla. No agregues citas directamente por SQL omitiendo esa validación.

```mermaid
erDiagram
  users ||--o{ posts : crea
  posts ||--o{ comments : recibe
  posts ||--o{ reports : recibe
  posts ||--o{ likes : recibe
```

## Permisos y decisiones

- El registro público jamás permite crear administradores. Un profesional registrado públicamente queda inactivo hasta su activación administrativa.
- El administrador establece una contraseña permanente al crear cualquier cuenta. No hay cambio obligatorio ni contraseñas expuestas en listados.
- Desactivar conserva la cuenta, cierra sesiones e invalida solicitudes pendientes. Reactivar restablece el acceso conforme a las reglas de verificación y aprobación.
- Eliminar requiere confirmación en el panel. Quita la fila de `users` en una transacción junto con sus sesiones, credenciales temporales, perfil auxiliar, reacciones, favoritos, notificaciones y horarios sin citas.
- Si existen citas, evaluaciones, registros de bienestar o contenido y moderación vinculados, la API devuelve 409. La cuenta y sus registros quedan disponibles para su conservación. La auditoría que permite una eliminación conserva la referencia UUID del actor en `retained_actor_id`.
- El backend protege la cuenta del administrador que realiza la acción y el acceso del último administrador habilitado.
- Las notas de atención solo se exponen al profesional de esa cita. La administración no obtiene acceso clínico mediante sus rutas de gestión.
- Las notas de ánimo y cuestionarios solo se devuelven a su propietario. No se envían automáticamente a otros profesionales.
- El muro oculta el nombre del autor a otros participantes; el sistema conserva la autoría internamente para permisos y moderación. No es anonimato absoluto frente al operador del sistema.
- Los tokens se almacenan como hashes en la base, las contraseñas con scrypt y sal individual. El cambio de contraseña y la desactivación revocan sesiones.
- Las escrituras requieren un Origin exacto además de la sesión. Para Postman agrega `Origin: http://localhost:4321`.
- Las fechas de almacenamiento usan UTC. La presentación usa America/Lima. Las actividades diarias también usan el día de Lima.

## Alcance de funcionalidades externas

SMTP necesita credenciales reales. Los enlaces de videollamadas se introducen manualmente por el profesional. No se incluyen proveedor de video, envío SMS, push del sistema operativo, diagnóstico automático, triaje de emergencias, carga de documentos o exportaciones clínicas. Las consultas y alertas profesionales muestran notificaciones operativas reales de citas.

Los contenidos iniciales se crean desde el panel: no se han insertado historias clínicas ni cuentas de ejemplo en el SQL entregado. La portada conserva categorías editoriales ilustrativas, pero los conteos internos proceden de la base de datos.
