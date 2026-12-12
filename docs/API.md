# API REST de ALUNA

Base local: `http://localhost:3003/api`.

Respuestas de éxito: `{ "data": ... }`. Errores: `{ "error": "mensaje" }`.

La autenticación utiliza la cookie HttpOnly `aluna_session` con ruta `/api`. En producción usa `SameSite=None; Secure`; en desarrollo local usa `SameSite=Lax` sin `Secure`. En el navegador el cliente usa `credentials: "include"`. CORS permite el origen indicado por `FRONTEND_URL` y las escrituras requieren que `Origin` coincida exactamente con ese valor. En Postman conserva la cookie que recibes al iniciar sesión y envía `Origin: http://localhost:4321` en POST, PUT, PATCH y DELETE. Para cuerpos JSON añade `Content-Type: application/json`.

## Autenticación

| Método | Ruta | Acceso / cuerpo |
|---|---|---|
| GET | /health | Público: verifica la base |
| POST | /auth/register | `{firstName,lastName,email,phone,password,confirmPassword,accepted:true}`. Crea un estudiante pendiente de verificación. |
| POST | /auth/login | `{email,password,remember:true}`. Puede devolver una verificación pendiente con contraseña válida. |
| POST | /auth/verify-email | `{verificationToken,code}`. Verifica el correo sin abrir sesión. |
| POST | /auth/resend-email | `{verificationToken}`. Reenvío dentro de los límites. |
| POST | /auth/correct-email | `{verificationToken,email,password}`. Estudiante pendiente con contraseña válida. |
| POST | /auth/invitation-status | `{verificationToken}`. Estado del código de la invitación profesional. |
| POST | /auth/activate-professional | `{verificationToken,code,password,confirmPassword}`. Completa la verificación y guarda la contraseña elegida. |
| POST | /auth/logout | Revoca la sesión actual |
| GET | /auth/me | Sesión: perfil actual |
| PATCH | /auth/me | Sesión: `{name,phone,career}`. Administración gestiona nombre, especialidad y colegiatura profesionales. |
| PUT | /auth/password | Sesión: `{currentPassword,password}`; revoca todas sus sesiones |
| POST | /auth/recover | `{email}`; requiere SMTP |
| POST | /auth/reset | `{token,password}`; token recibido por correo |

## Administración y panel

| Método | Ruta | Acceso / cuerpo |
|---|---|---|
| GET | /dashboard | Sesión: indicadores del rol |
| GET | /users?role=student&page=1&pageSize=25&q=&status=all | Admin; devuelve `{items,page,pageSize,total,pages}`; `status` acepta all, true o false. `pageSize` máximo 100. |
| POST | /users | Admin: profesional con `{role:"professional",firstName,lastName,email,phone,specialty,license}`; otros roles con `{name,email,password,role,active:true}`. |
| PATCH | /users/:id | Admin: edita contacto y credenciales. Para la primera habilitación profesional, envía `{active:true,approveProfessional:true}` tras comprobar la colegiatura. |
| POST | /users/:id/resend-invite | Admin: reenvía la activación de un estudiante pendiente, la invitación de un profesional pendiente o la activación de otro administrador. Devuelve `{delivered}`. |
| DELETE | /users/:id | Admin: eliminación definitiva. Devuelve 409 si la cuenta tiene registros sujetos a conservación |
| GET | /audit | Admin: últimas 200 operaciones |

Una verificación pendiente devuelve `{pending:true,email,verificationToken,delivered,expiresAt,resendAt}`. Los tiempos son milisegundos Unix. `delivered:true` significa que el servidor SMTP aceptó el correo. Configuración y migración en [Acceso y verificación de correo](onboarding.md).

## Bienestar y notificaciones

| Método | Ruta | Acceso / cuerpo |
|---|---|---|
| GET / POST | /moods | Estudiante; crear `{mood:1..5,note}` |
| GET / POST | /activities | Estudiante; crear `{activity}` usando una actividad del catálogo |
| GET / POST | /questionnaires | Estudiante; crear `{answers:[0,1,2,3,0,1,2,3]}` |
| GET | /notifications?page=1&pageSize=25&q=&status= | Sesión: notificaciones propias paginadas; `status` acepta `read` o `unread`, tamaño máximo 100 |
| GET | /notifications/unread-count | Sesión: total de notificaciones no leídas |
| PATCH | /notifications/:id | Sesión: marcar notificación propia como leída |

Actividades: Respirar conscientemente, Caminar, Tomar agua, Pausa de descanso. Una finalización por actividad, usuario y día. Las ocho respuestas del cuestionario corresponden al orden definido en `frontend/src/domain/models.ts`.

### Evaluaciones de bienestar

Los formularios requieren las tablas de cuestionarios y destinatarios descritas por el código. Las migraciones incrementales mencionadas en versiones anteriores no están incluidas. No importes el volcado completo sobre una base existente; compara el esquema activo y usa una migración revisada antes de desplegar cambios de estructura.

| Método | Ruta | Acceso |
| --- | --- | --- |
| GET | /evaluations/student | Estudiante, catálogo disponible e historial propio |
| POST / PATCH | /evaluations/drafts[/:id] | Estudiante, iniciar y guardar borrador propio usando revisión; finalizar con `finish: true` |
| POST / DELETE | /evaluations/consents/:id | Estudiante, autorizar con el ID del envío o revocar con el ID de autorización |
| GET / PUT | /evaluations/reviews[/:id] | Profesional; la cola acepta `page`, `pageSize`, `q`, `status`; detalle por ID de consentimiento con alcance vigente de equipo, creador o asignación |
| GET | /evaluations/general | Profesional activo, bandeja común paginada; acepta `page`, `pageSize`, `q`, `status` |
| GET / POST | /evaluations/forms | Profesional, listar formularios propios o crear un borrador o publicación |
| GET / PUT | /evaluations/forms/:id | Profesional creador, consultar el formulario o editar su borrador |
| PATCH | /evaluations/forms/:id/archive | Profesional creador, cerrar el formulario conservando las respuestas |
| GET | /evaluations/forms/:id/recipients | Profesional creador, destinatarios paginados; acepta `page`, `pageSize`, `q`, `status`. Solo devuelve un ID de acceso si el estudiante autorizó |
| GET | /evaluations/form-students?q=&selectedId= | Profesional, búsqueda de estudiantes activos, máximo 25 resultados |
| GET / POST | /evaluations/catalog | Profesional consulta versiones; administrador crea borradores de nuevas versiones |
| POST | /evaluations/catalog/:id/validate | Profesional, valida una versión borrador |
| PATCH | /evaluations/catalog/:id | Administrador, publica una versión validada o la desactiva |
| GET | /evaluations/admin | Administrador: catálogo, profesionales activos y totales desde cinco participantes |
| GET | /evaluations/assignment-students?q=&selectedId= | Administrador, búsqueda de estudiantes activos para asignación, máximo 25 resultados |
| GET | /evaluations/assignments/:studentId | Administrador: asignación vigente del estudiante |
| PUT | /evaluations/assignments | Administrador, gestión de una asignación vigente por estudiante |

Los permisos previos mantienen su alcance. Al finalizar un cuestionario general desde la ruta de borradores, el servidor concede acceso al equipo profesional activo y registra el acceso en la auditoría. Un formulario profesional conserva un único propietario para leer respuestas, incluso cuando se publica para todos. La asignación masiva registra a cada usuario vigente al publicar. La revocación desde el historial bloquea futuras consultas. La auditoría clínica se excluye de la vista administrativa general.

## Citas y atención

| Método | Ruta | Acceso / cuerpo |
|---|---|---|
| GET | /professionals | Sesión: profesionales activos |
| GET | /slots | Sesión: horarios futuros disponibles |
| POST | /slots | Profesional: `{starts_at,ends_at,modality,location}` |
| GET | /appointments?page=1&pageSize=25&q=&status= | Estudiante/profesional: citas propias paginadas; tamaño máximo 100; estado opcional `confirmed`, `cancelled` o `completed` |
| POST | /appointments | Estudiante: `{slot_id,motive}` |
| PATCH | /appointments/:id | Participante: `{status:"cancelled"}`; profesional asignado puede completar con `completed` |
| GET | /patients?page=1&pageSize=25&q= | Profesional: estudiantes con citas vinculadas no canceladas, paginados; tamaño máximo 100 |
| GET / PUT | /appointments/:id/notes | Profesional asignado; guardar `{notes,next_steps}` |

Los identificadores son UUID. `starts_at` y `ends_at` se envían en ISO 8601 con zona UTC, por ejemplo `2027-01-20T15:00:00.000Z`. `modality` acepta `Videollamada` o `Presencial`.

## Comunidad y contenido

| Método | Ruta | Acceso / cuerpo |
|---|---|---|
| GET | /posts?page=1&pageSize=25&q=&status=&category= | Sesión: publicaciones aprobadas y propias paginadas; tamaño máximo 100 |
| POST | /posts | Sesión: `{body,category}`; queda pendiente |
| PUT / DELETE | /posts/:id/like | Sesión: agregar/quitar apoyo |
| GET / POST | /posts/:id/comments?page=1&pageSize=25 | Sesión; comentarios paginados; crear `{body}` queda pendiente |
| POST | /posts/:id/reports | Sesión: `{reason}` |
| GET | /moderation | Admin: publicaciones, comentarios y reportes pendientes |
| POST | /moderation | Admin: `{kind,id,status}`; kind post/comment/report, status published/hidden |
| GET | /content | Sesión: contenido publicado y borradores propios. Con `page`, `pageSize`, `q`, `kind`, `category` y `favorite` devuelve `{items,categories,page,pageSize,total,pages}`; tamaño máximo 100. |
| POST | /content | Profesional/admin: `{kind,title,category,body,url,published}` |
| PUT | /content/:id | Autor profesional o admin: editar/publicar/despublicar |
| PUT / DELETE | /content/:id/favorite | Sesión: agregar/quitar favorito |

`category` del muro: Apoyo, Logros, Dudas o Consejos. `kind` de contenido: story o resource. `url` puede ser vacío o una URL http/https. Para retirar un recurso de la vista pública, guarda `published:false`.

## Ejemplo: crear un estudiante como administrador

Inicia sesión y conserva su cookie. Después:

```http
POST /api/users
Origin: http://localhost:4321
Content-Type: application/json
Cookie: aluna_session=TOKEN_DE_TU_SESION
```

```json
{
  "name": "María López",
  "email": "maria@tu-institucion.edu",
  "password": "UnaClavePropia123",
  "role": "student",
  "active": true
}
```

El frontend nunca obtiene `password_hash`. La contraseña no aparece en el listado ni puede recuperarse en texto plano.

## Códigos de respuesta

- 200: operación completada (incluidas las creaciones).
- 400: validación fallida o token de recuperación inválido.
- 401: sesión ausente/vencida, o credenciales incorrectas.
- 403: rol/origen no permitido o cuenta inactiva.
- 404: ruta o recurso no disponible para ese usuario.
- 409: duplicado, horario ocupado o estado incompatible.
- 429: demasiadas solicitudes.
- 503: SMTP no configurado.

Los listados de cuentas, citas y contenido son apropiados para el proyecto académico. Antes de un despliegue grande, añade paginación del servidor y políticas de archivo. El muro limita el resultado a 200 publicaciones; ánimo y actividades a 365 registros, auditoría a 200 y notificaciones a 100.
