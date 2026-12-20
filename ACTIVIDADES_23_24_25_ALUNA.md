# ALUNA · Actividades prácticas 23, 24 y 25

Rama `desarrollo` · 18 de diciembre de 2026 · Validación técnica local

Se conservan las interacciones y los tiempos de [MOTION_SPEC_ALUNA.md](MOTION_SPEC_ALUNA.md). Las pruebas de navegador usaron Chrome, el frontend compilado y una API simulada en la interfaz local de red. No hubo acceso a producción, reservas reales, envíos de cuestionarios ni evaluaciones con usuarios. Las rutas de Express y las operaciones de MySQL se verificaron por lectura del código.

## 23 · Microinteracciones y mensajes

| Acción | Respuesta comprobada | Decisión |
|---|---|---|
| Pulsar dos veces el control de visibilidad de la contraseña | El campo cambió a texto y después volvió a contraseña. El botón tiene un nombre accesible según su estado. | Se conserva el control de `AlunaApp.tsx`. |
| Pulsar Reintentar tras un fallo al consultar profesionales | Tras el primer GET fallido, un segundo GET mostró el directorio en Mis citas sin recargar la página. | Se reutilizan `Feedback` y `useLoad`. |
| Confirmar una reserva durante una solicitud pendiente | El botón quedó deshabilitado y el bloqueo de `useAction` impidió el segundo POST incluso al enviar el formulario dos veces seguidas. | Se conserva el bloqueo existente. |

Las ubicaciones siguientes son relativas a `frontend/src`. «Se conserva» indica que el texto anterior sigue vigente.

| Caso | Antes | Ahora | Ubicación |
|---|---|---|---|
| Correo con formato incorrecto | Ingresa un correo válido. | Se conserva. | `presentation/AlunaApp.tsx`, validación de correo |
| Búsqueda vacía de resultados | No encontramos coincidencias. Prueba otra palabra. | Se conserva. | `presentation/SearchResults.tsx` |
| Motivo vacío o con espacios | Validación nativa para el vacío. Los espacios podían avanzar y fallar al validar en la API. | Escribe brevemente el motivo de tu cita. | `presentation/Appointments.tsx`, campo `motive` |
| Fallo de red | No se pudo conectar con el servidor. Puede estar iniciándose o la conexión estar bloqueada; comprueba tu conexión e inténtalo de nuevo. | No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo. | `infrastructure/http.ts`, fallo de conexión |
| Contador OTP agotado | Solicita otro código para continuar. | El código venció. Pulsa Reenviar código para recibir otro. | `presentation/VerificationFlow.tsx`, contador. No cambian la caducidad ni el reenvío. |
| Sin horarios | No hay horarios disponibles para esta selección. | No hay horarios disponibles. Prueba otra fecha o profesional. | `presentation/Appointments.tsx`, segundo paso |
| Horario retirado u ocupado | No encontramos la información solicitada. / Este horario ya fue reservado. | Ese horario ya no está disponible. Elige otro. | `presentation/Appointments.tsx`, `submitBooking`, 404 y 409 de ocupación |
| Cruce con otra cita propia | Ya tienes una cita en ese horario. | Ya tienes una cita en ese horario. Elige otra hora. | `presentation/Appointments.tsx`, 409 de solapamiento |
| Resultado de reserva incierto | Mensaje genérico de conexión, espera o servidor. | No pudimos confirmar la reserva. Revisa Próximas citas antes de volver a intentarlo. | `presentation/Appointments.tsx`, errores reintentables. No hay reenvío automático. |
| Fallo al cargar un documento | Ocurrió un problema temporal. Vuelve al inicio e inténtalo de nuevo; no guardamos información sensible en esta página. | No pudimos cargar esta página. Espera un momento y vuelve a intentarlo. | `pages/500.astro` |

Se añadieron ocho pares de mensajes en `i18n/es.json` y `i18n/qu.json`. Las traducciones nuevas requieren revisión lingüística, especialmente las de caducidad y conflictos de horario. Se reutilizan los estilos de error, foco y contraste existentes. El motivo inválido recibe el foco, `aria-invalid`, una descripción asociada y una alerta. No se almacenan sus valores en la caché ni en el almacenamiento del navegador.

## 24 · Recuperación de errores

| Condición provocada | Evidencia local | Recuperación |
|---|---|---|
| Ruta inexistente | Astro Preview respondió HTTP 404 a `/ruta-inexistente-actividad24` y devolvió el título de ALUNA. Chrome mostró el código al navegar a otra ruta inexistente. | Se conserva el 404 estático. `RecoveryPage.astro` ofrece inicio y reintento de la misma URL. |
| Documento con estado 500 | Con el service worker activo, una ruta temporal respondió 500. Chrome mostró la tarjeta 500 y conservó la dirección fallida. Al restablecer el servidor de prueba, Reintentar mostró la portada en esa dirección. | `frontend/public/sw.js` usa la página pública de recuperación ante navegaciones 5xx del mismo origen y conserva el estado HTTP. Si falta la copia, entrega la respuesta original. |
| API con estado 500 | Se forzó el error en la primera lectura de profesionales. El aviso y Reintentar aparecieron dentro de Mis citas. La segunda consulta tuvo éxito. | Se conserva la vista y su contexto. Un fallo de API no sustituye el documento ni dispara otro POST. |
| Sin conexión | Se interrumpió la conexión del servidor de prueba durante una navegación a `/privacidad/`. Apareció la pantalla offline. Al recuperar la conexión, Intentar de nuevo abrió la política en la misma URL. | Se conserva el destino al recargar y se añade Volver al inicio en `pages/offline.astro`. El regreso requiere conectividad. |

**Límites.** La página 500 personalizada requiere que el navegador esté controlado por el worker y disponga de la copia pública. La primera visita depende del alojamiento. El 404 en producción depende del mapeo del sitio estático. La instalación del worker puede completarse aunque no se consiga guardar `/500.html`. No se añadió caché para respuestas de API, datos clínicos ni reservas. La cola de favoritos permanece independiente.

## 25 · Service Blueprint de reserva de citas

Las flechas describen responsabilidades y dependencias. Las consultas iniciales pueden solaparse. El sistema operativo presta servicios de red y temporización al navegador y a Node.js. No existe un proceso externo de reserva ni se presupone un correo de confirmación.

```mermaid
sequenceDiagram
    actor E as Estudiante
    participant UI as Astro y React
    participant SO as Navegador y SO
    participant API as Express en Node.js
    participant S as Servicio appointments
    participant DB as MySQL
    E->>UI: Abrir Mis citas
    UI->>SO: useLoad y fetch con credenciales
    SO->>API: GET /api/professionals y GET /api/slots
    SO->>API: GET /api/appointments con página y filtros
    API->>S: professionals(), slots(), list()
    S->>DB: appointment_1, appointment_2, appointment_5_count y appointment_5_page
    DB-->>S: Profesionales, horarios libres y citas visibles
    S-->>API: Datos para cada consulta
    API-->>SO: JSON con data o error
    SO-->>UI: Renderizar datos o permitir reintentar la lectura
    E->>UI: Elegir profesional, horario y motivo
    UI-->>E: Mostrar resumen y permitir volver
    E->>UI: Confirmar reserva
    UI->>UI: useAction bloquea el envío repetido y señala progreso
    UI->>SO: fetch y AbortController con límite de 90 s
    SO->>API: POST /api/appointments con slot_id y motive
    API->>API: Comprobar sesión y rol student
    API->>S: appointments.book(req.user, req.body)
    S->>S: Validar UUID y motivo recortado de 1 a 500 caracteres
    S->>DB: Iniciar transacción y bloquear usuario y horario con FOR UPDATE
    alt Horario inexistente o no elegible
        DB-->>S: Sin horario utilizable
        S->>DB: ROLLBACK
        S-->>API: Error 404
    else Horario elegible
        S->>DB: Buscar ocupación y solapamiento del estudiante
        alt Horario ocupado o cita propia superpuesta
            S->>DB: ROLLBACK
            S-->>API: Error 409
        else Disponible
            S->>DB: Crear cita, dos notificaciones y auditoría
            S->>DB: COMMIT
            DB-->>S: Transacción confirmada
            S-->>API: Cita creada
        end
    end
    API-->>SO: Respuesta HTTP
    SO-->>UI: Resolver solicitud o informar interrupción
    alt Éxito confirmado
        UI-->>E: Recibo con profesional, fecha, hora y modalidad
        UI->>SO: Actualizar citas y horarios sin bloquear el recibo
    else Conflicto 404 o 409
        UI->>SO: Volver a consultar GET /api/slots
        UI-->>E: Conservar motivo y solicitar otro horario
    else Respuesta incierta
        UI-->>E: Revisar Próximas citas antes de repetir
    end
```

### Trazabilidad y desajustes

| Punto | Evidencia anterior | Corrección y comprobación |
|---|---|---|
| Validación del motivo | El formulario exigía un valor, pero `appointments.book` recorta espacios antes de exigir al menos un carácter. | Un motivo de tres espacios mantuvo el foco en el campo con un mensaje. Se observaron cero POST. |
| Disponibilidad entre selección y envío | El 404 se convertía en un mensaje genérico. Tras 404 o 409 se mantenía un horario que ya no podía reservarse. | Se limpia fecha y horario, se vuelven a consultar las opciones y se conserva el motivo en React. Chrome verificó el retorno al segundo paso en ambos estados. |
| Confirmación y consultas posteriores | Tras aceptar el POST, `await refresh()` mantenía al estudiante esperando las lecturas de citas y horarios. | El refresco se inicia en segundo plano. Con una demora simulada de 3,3 s en la lista, el recibo ya era visible mientras la consulta seguía pendiente. |
| Doble envío | Ya existían el bloqueo síncrono de `useAction` y el estado deshabilitado del botón. | Se invocó el envío dos veces consecutivas en cada escenario 404, 409 y 200. Se contó un solo POST por escenario. No se añadieron bloqueos duplicados. |

**Fuentes del flujo.** En `frontend/src`, consultar `presentation/Appointments.tsx`, `application/hooks.ts`, `application/services.ts` e `infrastructure/http.ts`. En `backend/src`, consultar `app.js`, `presentation/routes.js`, `application/appointment-service.js`, `infrastructure/statements.js`, `infrastructure/database.js` e `infrastructure/repository.js`.

El prefijo Express es `/api` y el puerto local del backend es 3003. Las sentencias `appointment_6` y `appointment_7` bloquean usuario y horario. La segunda exige una fecha futura y un profesional elegible. `appointment_8` busca citas no canceladas para el horario y `appointment_9` busca citas confirmadas del estudiante que se solapen. La transacción crea una fila en `appointments`, dos en `notifications` y el evento `appointment.book` en `audit_log`. La API devuelve `data` después del commit. El recibo utiliza la selección enviada, sin repetir el motivo. El control en navegador no demuestra idempotencia entre dispositivos ni sustituye una prueba de concurrencia contra una base aislada.

### Alcance de las pruebas

TypeScript sin errores, cuatro pruebas PWA aprobadas y una compilación de Astro con seis páginas. No se enviaron correos ni se probó el vencimiento con códigos reales. La caducidad se revisó en el contador de la interfaz. No se ejecutaron pruebas de usuarios ni se verificó la infraestructura publicada.
