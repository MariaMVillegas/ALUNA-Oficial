# Informe Técnico Ejecutivo de ALUNA

## 1. Sitemap completo

### Páginas públicas

| Ruta o estado | Propósito |
|---|---|
| `/` | Página principal pública y presentación de ALUNA. |
| `/` - sección `#como-funciona` | Explicación del proceso de uso. |
| `/` - sección `#acompanamiento` | Presentación de acompañamiento y bienestar. |
| `/` - sección `#recursos` | Presentación de recursos disponibles. |
| `/` - sección `#quienes-somos` | Presentación institucional. |
| `/` - sección `#muro-anonimo` | Visualización pública del muro anónimo. |
| `/` - estado `login` | Inicio de sesión. |
| `/` - estado `register` | Registro de cuenta. |
| `/` - estado `recover` | Solicitud de recuperación de contraseña. |
| `/?reset=...` | Restablecimiento de contraseña. |
| `/#activate=...` | Activación de cuenta o cuenta profesional. |
| `/boton-multimodal` | Página demostrativa de controles multimodales. |
| `/offline` | Presentación de la aplicación sin conexión. |
| `/404` | Recurso no encontrado. |
| `/500` | Error interno o recuperación. |

### Módulo privado de estudiante

| Módulo | Funciones principales |
|---|---|
| Inicio | Resumen, navegación y acceso rápido a funciones. |
| Cuestionarios | Cuestionario inicial y seguimiento de evaluaciones. |
| Bienestar | Registro de ánimo y actividades de bienestar. |
| Mis citas | Consulta y gestión de citas de estudiante. |
| Muro | Publicaciones y comentarios de la comunidad. |
| Cuentos | Consulta y selección de cuentos. |
| Recursos | Consulta de recursos publicados. |
| Notificaciones | Consulta de avisos y estados de lectura. |
| Configuración / Mi perfil | Datos personales, contraseña, correo y fotografía. |
| Ayuda | Orientación de uso y soporte. |
| Búsqueda | Búsqueda interna por secciones y contenido permitido. |

### Módulo privado de profesional

| Módulo | Funciones principales |
|---|---|
| Inicio | Resumen operativo del profesional. |
| Cuestionarios | Creación y administración de formularios propios. |
| Evaluaciones y seguimiento | Revisión de evaluaciones compartidas y seguimiento. |
| Agenda | Publicación de horarios y consulta de citas. |
| Consultas y alertas | Consulta de citas, observaciones y notificaciones. |
| Pacientes | Consulta de estudiantes asignados y atención. |
| Atención | Gestión de citas activas y notas de sesión. |
| Recursos | Administración o consulta de recursos. |
| Cuentos | Administración o consulta de cuentos. |
| Muro | Participación y moderación según permisos. |
| Configuración / Mi perfil | Datos profesionales y personales. |
| Búsqueda | Búsqueda interna por secciones y contenido permitido. |

### Módulo privado de administrador

| Módulo | Funciones principales |
|---|---|
| Inicio | Resumen administrativo. |
| Gestión de cuestionarios | Administración del catálogo, versiones y asignaciones. |
| Usuarios | Administración de cuentas con rol estudiante. |
| Profesionales | Administración de cuentas profesionales. |
| Administradores | Administración de cuentas con rol administrador. |
| Moderación | Moderación de publicaciones, comentarios y reportes. |
| Recursos | Creación y edición de recursos. |
| Cuentos | Creación y edición de cuentos. |
| Configuración / Mi perfil | Datos y configuración de la cuenta. |
| Auditoría | Consulta de eventos registrados. |
| Notificaciones | Consulta de avisos. |
| Búsqueda | Búsqueda interna por secciones y contenido permitido. |

## 2. Árbol de directorios

```text
frontend/
├── public/
│   ├── aluna/
│   │   ├── audio/
│   │   └── fonts/
│   ├── icons/
│   ├── manifest.webmanifest
│   └── sw.js
├── src/
│   ├── application/
│   │   ├── evaluations.ts
│   │   ├── feedback.ts
│   │   ├── hooks.ts
│   │   ├── search.ts
│   │   └── services.ts
│   ├── components/
│   │   ├── AccessibilityPanel.astro
│   │   ├── ColorVisionFilters.astro
│   │   ├── MultimodalButton.astro
│   │   ├── MultimodalSearch.astro
│   │   ├── PwaInstallButton.astro
│   │   └── RecoveryPage.astro
│   ├── domain/
│   │   └── models.ts
│   ├── i18n/
│   ├── infrastructure/
│   │   ├── favorite-outbox.ts
│   │   └── http.ts
│   ├── layouts/
│   │   └── Layout.astro
│   ├── pages/
│   │   ├── 404.astro
│   │   ├── 500.astro
│   │   ├── boton-multimodal.astro
│   │   ├── index.astro
│   │   └── offline.astro
│   ├── presentation/
│   │   ├── Accessibility.tsx
│   │   ├── Accounts.tsx
│   │   ├── AlunaApp.tsx
│   │   ├── Appointments.tsx
│   │   ├── Community.tsx
│   │   ├── Dashboard.tsx
│   │   ├── EvaluationManagement.tsx
│   │   ├── MoodTrend.tsx
│   │   ├── MyAccount.tsx
│   │   ├── Profile.tsx
│   │   ├── ProfessionalForms.tsx
│   │   ├── ProfessionalDirectory.tsx
│   │   ├── Questionnaires.tsx
│   │   ├── RolePage.tsx
│   │   ├── SearchResults.tsx
│   │   ├── SpecialistTest.tsx
│   │   ├── VerificationFlow.tsx
│   │   ├── Wellbeing.tsx
│   │   └── ui.tsx
│   ├── scripts/
│   │   ├── multimodal-feedback.ts
│   │   └── pwa-client.ts
│   └── styles/
│       ├── accessibility.css
│       ├── design-system.css
│       └── global.css

backend/
├── scripts/
│   ├── create-admin.js
│   ├── integration.js
│   ├── seed-evaluation.js
│   └── smtp-fixture.js
├── src/
│   ├── application/
│   │   ├── account-service.js
│   │   ├── appointment-service.js
│   │   ├── auth-service.js
│   │   ├── community-service.js
│   │   ├── email-verification-service.js
│   │   ├── my-account-service.js
│   │   ├── questionnaire-service.js
│   │   └── wellbeing-service.js
│   ├── domain/
│   │   ├── account-photo.js
│   │   ├── errors.js
│   │   ├── form-questions.js
│   │   ├── onboarding.js
│   │   └── schemas.js
│   ├── infrastructure/
│   │   ├── database.js
│   │   ├── mail.js
│   │   ├── questionnaire-repository.js
│   │   ├── repository.js
│   │   ├── security.js
│   │   ├── session-cookie.js
│   │   └── story-audio.js
│   └── presentation/
│       └── routes.js
├── test/
├── uploads/
│   └── story-audio/
├── app.js
├── server.js
├── package.json
└── README.md
```

## 3. Diagrama ERD

```mermaid
erDiagram
    USERS ||--o| ACCOUNT_PROFILES : "tiene"
    USERS ||--o| ACCOUNT_EMAIL_CHANGES : "solicita"
    USERS ||--o{ EMAIL_VERIFICATIONS : "recibe"
    USERS ||--o{ PASSWORD_RESETS : "solicita"
    USERS ||--o{ SESSIONS : "posee"

    USERS ||--o{ ACTIVITY_COMPLETIONS : "completa"
    USERS ||--o{ MOODS : "registra"
    USERS ||--o{ NOTIFICATIONS : "recibe"

    USERS ||--o{ POSTS : "publica"
    POSTS ||--o{ COMMENTS : "incluye"
    USERS ||--o{ COMMENTS : "escribe"
    POSTS ||--o{ LIKES : "recibe"
    USERS ||--o{ LIKES : "emite"
    POSTS ||--o{ REPORTS : "recibe"
    USERS ||--o{ REPORTS : "emite"

    USERS ||--o{ CONTENT : "crea"
    USERS }o--o{ CONTENT : "FAVORITES"
    USERS ||--o{ SLOTS : "publica como profesional"

    SLOTS ||--o{ APPOINTMENTS : "contiene"
    USERS ||--o{ APPOINTMENTS : "reserva como estudiante"
    APPOINTMENTS ||--o| SESSION_NOTES : "documenta"

    USERS ||--o{ QUESTIONNAIRE_ASSIGNMENTS : "como estudiante"
    USERS ||--o{ QUESTIONNAIRE_ASSIGNMENTS : "como profesional"
    USERS ||--o{ QUESTIONNAIRE_RECIPIENTS : "recibe"
    USERS ||--o{ QUESTIONNAIRE_VERSIONS : "crea"
    USERS ||--o{ QUESTIONNAIRE_VERSIONS : "valida"
    USERS ||--o{ QUESTIONNAIRE_VERSIONS : "es destinatario"

    QUESTIONNAIRE_VERSIONS ||--o{ QUESTIONNAIRE_RECIPIENTS : "genera"
    QUESTIONNAIRE_VERSIONS ||--o{ QUESTIONNAIRES : "versiona"
    USERS ||--o{ QUESTIONNAIRES : "responde"
    QUESTIONNAIRE_RECIPIENTS o|--o| QUESTIONNAIRES : "destina"

    QUESTIONNAIRE_ASSIGNMENTS ||--o{ QUESTIONNAIRE_CONSENTS : "autoriza"
    QUESTIONNAIRES ||--o{ QUESTIONNAIRE_CONSENTS : "se comparte"
    QUESTIONNAIRE_CONSENTS ||--o| QUESTIONNAIRE_REVIEWS : "genera"
    USERS o|--o{ QUESTIONNAIRE_REVIEWS : "revisa"

    USERS o|--o{ AUDIT_LOG : "actúa"
```

### Claves principales y foráneas

| Tabla | Clave primaria | Claves foráneas principales |
|---|---|---|
| `users` | `id` | Ninguna propia. |
| `account_email_changes` | `user_id` | `user_id -> users.id`. |
| `account_profiles` | `user_id` | `user_id -> users.id`. |
| `activity_completions` | `id`; única `user_id, activity, day` | `user_id -> users.id`. |
| `appointments` | `id` | `slot_id -> slots.id`; `student_id -> users.id`. |
| `audit_log` | `id` | `actor_id -> users.id`. |
| `comments` | `id` | `post_id -> posts.id`; `user_id -> users.id`. |
| `content` | `id` | `created_by -> users.id`. |
| `email_verifications` | `id` | `user_id -> users.id` con eliminación en cascada. |
| `favorites` | Compuesta `user_id, content_id` | `user_id -> users.id`; `content_id -> content.id`. |
| `likes` | Compuesta `user_id, post_id` | `user_id -> users.id`; `post_id -> posts.id`. |
| `moods` | `id` | `user_id -> users.id`. |
| `notifications` | `id` | `user_id -> users.id`. |
| `password_resets` | `token_hash` | `user_id -> users.id` con eliminación en cascada. |
| `posts` | `id` | `user_id -> users.id`. |
| `questionnaires` | `id` | `user_id -> users.id`; `version_id -> questionnaire_versions.id`; `recipient_id -> questionnaire_recipients.id`. |
| `questionnaire_assignments` | `id` | `student_id -> users.id`; `professional_id -> users.id`. |
| `questionnaire_consents` | `id` | `submission_id -> questionnaires.id`; `assignment_id -> questionnaire_assignments.id`. |
| `questionnaire_recipients` | `id` | `version_id -> questionnaire_versions.id`; `student_id -> users.id`. |
| `questionnaire_reviews` | `id` | `consent_id -> questionnaire_consents.id`; `reviewer_id -> users.id`. |
| `questionnaire_versions` | `id` | `validated_by -> users.id`; `created_by -> users.id`; `target_student_id -> users.id`. |
| `reports` | `id`; única `post_id, user_id` | `post_id -> posts.id`; `user_id -> users.id`. |
| `sessions` | `token_hash` | `user_id -> users.id` con eliminación en cascada. |
| `session_notes` | `id` | `appointment_id -> appointments.id`. |
| `slots` | `id` | `professional_id -> users.id`. |

## 4. Diccionario de datos de las tablas principales

| Tabla | Campos principales | Tipo o función |
|---|---|---|
| `users` | `id`, `name`, `email`, `role`, `active`, `deleted_at`, `career`, `specialty`, `license`, `created_at` | Identidad, rol y datos generales de cuenta. |
| `account_profiles` | `user_id`, `professional_description`, `professional_headline`, `professional_education`, `professional_experience`, `professional_care_areas`, `photo` | Perfil profesional y fotografía. |
| `account_email_changes` | `user_id`, `new_email`, `credentials_hash`, `token_hash`, `code_hash`, `expires_at`, `attempts` | Estado temporal de cambio de correo. |
| `sessions` | `token_hash`, `user_id`, `expires_at` | Sesión activa o expirada. |
| `password_resets` | `token_hash`, `user_id`, `expires_at` | Solicitud temporal de restablecimiento. |
| `email_verifications` | `id`, `user_id`, `email`, `expires_at`, `attempts`, `consumed_at` | Verificación temporal del correo. |
| `slots` | `id`, `professional_id`, `starts_at`, `ends_at`, `modality`, `location` | Horario publicado por profesional. |
| `appointments` | `id`, `slot_id`, `student_id`, `motive`, `status`, `created_at` | Cita confirmada, cancelada o completada. |
| `session_notes` | `id`, `appointment_id`, `notes`, `next_steps`, `updated_at` | Registro posterior de atención. |
| `moods` | `id`, `user_id`, `mood`, `note`, `created_at` | Registro de estado de ánimo. |
| `activity_completions` | `id`, `user_id`, `activity`, `day` | Actividad completada por usuario y día. |
| `posts` | `id`, `user_id`, `category`, `body`, `status`, `created_at` | Publicación comunitaria. |
| `comments` | `id`, `post_id`, `user_id`, `body`, `status`, `created_at` | Comentario asociado a una publicación. |
| `likes` | `user_id`, `post_id` | Marcador N:M de reacción. |
| `favorites` | `user_id`, `content_id` | Marcador N:M de contenido favorito. |
| `reports` | `id`, `post_id`, `user_id`, `reason`, `resolved` | Reporte de publicación. |
| `content` | `id`, `kind`, `title`, `category`, `body`, `url`, `published`, `created_by` | Cuento o recurso publicado. |
| `notifications` | `id`, `user_id`, `message`, `is_read`, `created_at` | Aviso dirigido a usuario. |
| `audit_log` | `id`, `actor_id`, `action`, `target_id`, `created_at` | Registro de acción administrativa. |
| `questionnaire_versions` | `id`, `family_id`, `version`, `title`, `questions`, `state`, `audience`, `deadline` | Versión de un cuestionario. |
| `questionnaires` | `id`, `user_id`, `answers`, `version_id`, `state`, `revision`, `recipient_id` | Borrador o envío de evaluación. |
| `questionnaire_assignments` | `id`, `student_id`, `professional_id`, `created_at`, `ended_at` | Asignación activa o finalizada. |
| `questionnaire_recipients` | `id`, `version_id`, `student_id`, `assigned_at` | Destinatario de cuestionario asignado. |
| `questionnaire_consents` | `id`, `submission_id`, `assignment_id`, `policy_version`, `scope`, `revoked_at` | Consentimiento para compartir respuestas. |
| `questionnaire_reviews` | `id`, `consent_id`, `reviewer_id`, `state`, `observation`, `recommendation`, `activity` | Revisión y recomendación profesional. |

Los campos sensibles se describen por función y no se muestran valores ni credenciales.

## 5. Conteo actual de registros por tabla

Consulta aplicada a cada tabla real:

```sql
SELECT COUNT(*) AS total FROM <tabla>;
```

| Tabla | Registros actuales |
|---|---:|
| `account_email_changes` | 0 |
| `account_profiles` | 1000 |
| `activity_completions` | 30 |
| `appointments` | 500 |
| `audit_log` | 19 |
| `comments` | 500 |
| `content` | 105 |
| `email_verifications` | 2 |
| `favorites` | 1 |
| `likes` | 0 |
| `moods` | 1503 |
| `notifications` | 1000 |
| `password_resets` | 0 |
| `posts` | 201 |
| `questionnaire_assignments` | 950 |
| `questionnaire_consents` | 501 |
| `questionnaire_recipients` | 0 |
| `questionnaire_reviews` | 250 |
| `questionnaire_versions` | 21 |
| `questionnaires` | 504 |
| `reports` | 0 |
| `session_notes` | 40 |
| `sessions` | 47 |
| `slots` | 500 |
| `users` | 1011 |

Los resultados son valores reales obtenidos mediante consultas de lectura. No se modificaron filas ni estructuras.

## 6. Design Tokens reales

### Colores del modo claro

| Token | Código |
|---|---|
| Página | `#F4F7FF` |
| Superficie | `#FFFFFF` |
| Texto principal | `#172554` |
| Texto secundario | `#52627C` |
| Líneas | `#E7EBF5` |
| Primario | `#7057F5` |
| Primario hover | `#5040C5` |
| Primario profundo | `#253C9B` |
| Azul suave | `#DCEBFF` |
| Lavanda | `#EAE7FF` |
| Rosa suave | `#FCE7F3` |
| Menta suave | `#DDF5E9` |
| Turquesa | `#24B99A` |
| Peligro | `#DC2626` |
| Éxito | `#16835C` |

### Colores del modo oscuro

| Token | Código |
|---|---|
| Página | `#0D132B` |
| Superficie | `#171F3D` |
| Texto principal | `#F4F6FF` |
| Texto secundario | `#BDC6DF` |
| Líneas | `#3A4569` |
| Primario | `#A495FF` |
| Primario profundo | `#C7CEFF` |
| Azul suave | `#1D365C` |
| Lavanda | `#302B68` |
| Rosa suave | `#512B4A` |
| Menta suave | `#173F3D` |
| Turquesa | `#70DDC8` |
| Peligro | `#FF98A4` |

### Tipografías

| Uso | Familia | Pesos disponibles |
|---|---|---|
| Texto general | `Nunito Sans` | 400, 500, 600, 700, 800 |
| Títulos | `Poppins` | 500, 600, 700 |
| Fragmentos específicos | `system-ui`, `sans-serif` | Según contexto CSS |

### Espaciados y radios

| Token o uso | Valor |
|---|---|
| Espacio 1 | `0.5rem` = `8px` |
| Espacio 2 | `1rem` = `16px` |
| Espacio 3 | `1.5rem` = `24px` |
| Espacio 4 | `2rem` = `32px` |
| Espacio 5 | `2.5rem` = `40px` |
| Espacio 6 | `3rem` = `48px` |
| Radio principal | `1.125rem` = `18px` |
| Gap principal | `1rem` = `16px` |
| Radios frecuentes | `6px`, `8px`, `12px`, `14px`, `16px`, `18px`, `22px`, `28px`, `999px` |
| Altura mínima de controles | `44px` |
| Botón flotante PWA, círculo interior | `40px` |
| Contenedor flotante PWA | `44px` |
| H1 de portada | `32px` a `60px`, adaptativo |
| H1 de módulos privados | `24px` a `44px`, adaptativo |
| H2 de panel | `18px` a `24px`, adaptativo |

### Sombras y animación

| Token | Valor |
|---|---|
| Sombra estándar | `0 10px 32px rgb(37 60 155 / 6%)` |
| Sombra destacada | `0 24px 70px rgb(37 60 155 / 9%)` |
| Transición estándar | `180ms ease` |

### Modo claro y oscuro

El tema claro utiliza las variables de `:root` y el tema oscuro se activa mediante `.theme-dark`, que reemplaza las variables semánticas de página, superficie, texto, líneas y colores suaves.

## 7. Componentes Astro, hidratación y arquitectura

### Componentes Astro

| Componente | Responsabilidad |
|---|---|
| `Layout.astro` | Documento HTML, metadatos, estilos globales y carga de scripts. |
| `AccessibilityPanel.astro` | Controles de accesibilidad. |
| `PwaInstallButton.astro` | Botón flotante de instalación PWA y aviso alternativo. |
| `RecoveryPage.astro` | Presentación de páginas de recuperación. |
| `MultimodalButton.astro` | Botón del sistema multimodal. |
| `MultimodalSearch.astro` | Interfaz de búsqueda multimodal. |
| `ColorVisionFilters.astro` | Filtros SVG de visión cromática. |

### Directivas de hidratación

| Archivo | Directiva | Alcance |
|---|---|---|
| `frontend/src/pages/index.astro` | `client:load` | Monta `AlunaApp` al cargar la página. |

No se encontraron otras directivas `client:*` en las páginas Astro actuales. Las demás funciones interactivas se agrupan dentro de la isla React principal o se gestionan con scripts nativos ligeros.

### Arquitectura multicapa

| Capa | Frontend | Backend |
|---|---|---|
| Presentación | Astro, React, componentes visuales y rutas de interfaz. | Express y rutas HTTP. |
| Aplicación | Hooks, servicios, búsquedas y gestión de favoritos. | Servicios de cuentas, citas, comunidad, correo, evaluaciones y bienestar. |
| Dominio | Modelos, tipos y reglas de interfaz. | Esquemas, errores, formularios y reglas de onboarding. |
| Infraestructura | Cliente HTTP, IndexedDB y almacenamiento favorito. | Pool MySQL, repositorios, seguridad, correo y audio. |

El frontend se integra como una isla React dentro de Astro. El backend expone una API Express bajo `/api` y separa presentación, casos de uso, dominio e infraestructura.

## 8. Configuración PWA, Service Worker, IndexedDB y sincronización offline

### Manifiesto PWA

| Propiedad | Valor |
|---|---|
| Nombre largo | `ALUNA | Salud mental y acompañamiento` |
| Nombre corto | `ALUNA` |
| Idioma | `es-PE` |
| URL inicial | `/` |
| Alcance | `/` |
| Modo de visualización | `standalone` |
| Fondo | `#F4F7FF` |
| Color de tema | `#7057F5` |
| Aplicaciones relacionadas | Desactivada |
| Icono 192 px | `/icons/aluna-192.png` |
| Icono 512 px | `/icons/aluna-512.png` |
| Icono maskable | `/icons/aluna-maskable-512.png` |

### Service Worker

| Elemento | Configuración real |
|---|---|
| Archivo | `/sw.js` |
| Alcance | `/` |
| Versión | `aluna-pwa-v2` |
| Caché de shell | `aluna-pwa-v2-shell` |
| Caché de activos | `aluna-pwa-v2-assets` |
| Shell precacheado | `/`, `/offline/`, manifiesto e iconos principales |
| Navegación | Red primero; página offline como alternativa. |
| Activos públicos | Caché de activos públicos con actualización disponible. |
| Solicitudes privadas | No interceptadas ni almacenadas en caché. |
| Eliminación de cachés | Se eliminan cachés anteriores con prefijo `aluna-pwa-`. |
| Actualización pública | Refresco al recuperar conexión o mediante `REFRESH_PUBLIC_CACHE`. |

### Registro y actualización PWA

- El registro se realiza únicamente en contexto seguro HTTPS y cuando existe soporte de Service Worker.
- Se utiliza `updateViaCache: "none"` para comprobar el worker sin depender de la caché HTTP normal.
- Las actualizaciones disponibles esperan el ciclo seguro del navegador y no fuerzan recargas constantes.
- Las sesiones y formularios en curso no deben interrumpirse mediante recarga automática.

### Botón de instalación

- Conserva un círculo visible de `40px` dentro de un contenedor interactivo de `44px`.
- Se oculta en modo `standalone`, cuando el navegador reporta `appinstalled` o al confirmar que la aplicación está instalada.
- Puede volver a aparecer cuando se reciba nuevamente `beforeinstallprompt` y no se esté en modo instalado.
- No se oculta basándose únicamente en que el usuario haya pulsado el botón.
- Las instrucciones alternativas solo se presentan al pulsar el botón cuando no existe evento de instalación nativa disponible.

### IndexedDB de favoritos

| Elemento | Configuración real |
|---|---|
| Base de datos | `aluna-offline-favorites` |
| Versión | `1` |
| Object store | `changes` |
| Clave compuesta | `accountKey + contentId` |
| Índice | `accountKey` |
| Datos pendientes | Estado favorito, revisión, momento y partición de cuenta |
| Identificador de cuenta | Hash SHA-256 local derivado de la cuenta y una etiqueta fija |

### Sincronización offline

- Los favoritos pueden cambiarse sin conexión.
- Los cambios se conservan en IndexedDB hasta que exista conexión.
- Al recuperar conexión se sincronizan con el servidor.
- Un cambio se elimina de la cola únicamente si su revisión local coincide con la pendiente.
- Si falla la sincronización, los cambios pendientes permanecen locales y se informa el estado.
- Las acciones privadas no se consideran datos persistentes offline, salvo la cola específica de favoritos.
- El navegador puede utilizar `SyncManager` o el mensaje al Service Worker como mecanismo de refresco público.
