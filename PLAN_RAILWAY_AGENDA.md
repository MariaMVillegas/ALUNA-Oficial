# ALUNA · Despliegue y recuperación de la agenda

El despliegue y la migración están pendientes de autorización. El servicio antiguo identificado por el commit `86cd695` ignora los bloques retirados. No debe atender reservas tras activar la agenda recurrente.

## 1. Preparación

- Confirmar los commits activos de ambos servicios, sus directorios raíz y las reglas de despliegue automático de Railway. Pausar el despliegue automático o coordinar un único lanzamiento autorizado. Verificar que ningún comando de construcción o inicio ejecute SQL, semillas o generación masiva.
- Revisar el índice de Git por archivo. Excluir entornos, respaldos y exportaciones con datos. Revisar también los archivos ya versionados y el contexto de construcción de cada servicio. No publicar volcados históricos. No incluir secretos en variables públicas de Astro.
- Comprobar en una copia aislada los permisos, los horarios manuales y las reservas antes y después de la migración. Verificar en MySQL 8.4 las claves externas, InnoDB y la intercalación de los identificadores de usuarios y horarios (`utf8mb4_unicode_ci`). Extraer exclusivamente DDL para las pruebas con datos ficticios.
- Antes del cambio real, poner las escrituras en mantenimiento, verificar que no haya transacciones pendientes, renovar el respaldo cifrado y ensayar su restauración en una instancia privada. Registrar recuentos por tabla, citas por estado, conflictos preexistentes y versiones desplegadas. No publicar el respaldo ni sus claves.

## 2. Despliegue en dos fases

1. Conservar las 25 tablas. Desplegar preferentemente el backend primero y luego el frontend. Si Railway inicia ambos a la vez, la interfaz debe admitir la API anterior sin `/schedule` y la respuesta `available: false` de la API nueva. La agenda manual debe seguir visible. Comprobar el puerto 3003, `GET /api/health`, sesión de cada rol, notificaciones, cuestionarios y citas. Confirmar que todas las réplicas sirven el nuevo código. Conservar esta versión como punto de recuperación.
2. Detenerse para obtener autorización específica antes de aplicar DDL. Con las escrituras en pausa y los procesos de renovación detenidos, aplicar una sola vez `database/agenda-recurrente.sql`. MySQL confirma DDL de manera implícita. Verificar las dos columnas, el índice único, la tabla de reglas y su clave externa. Si el cambio es parcial, no continuar ni repetir el archivo a ciegas.
3. Reiniciar todas las instancias. La detección del esquema ocurre al arrancar. Evitar tráfico mixto con réplicas iniciadas antes de migrar. Confirmar que un profesional recibe `available: true`, que estudiante y administrador reciben 403 en la configuración y que los horarios manuales y las reservas históricas se conservan.
4. Con autorización para consultar el destino, ejecutar desde backend `node --env-file=.env scripts/schedule-evaluation.js` en modo simulación. Comparar los 45 perfiles ficticios por los tres identificadores y validar conflictos y recuentos actuales. Solicitar aprobación del resultado antes de usar `--apply-test-schedules`. El lote confirma por profesional. Si se interrumpe, repetir la simulación y revisar lo ya creado antes de autorizar la continuación.
5. Comprobar que no existan dos bloques publicados con igual profesional e inicio, ni intervalos que se crucen para un profesional o paciente. Para dos intervalos distintos hay cruce si cada inicio precede al fin del otro. Excluir cancelaciones de las reservas activas. Comparar con la línea base, verificar que la segunda simulación no añada bloques y comprobar la renovación al cambiar el día en Lima. Mantener al menos una instancia activa para la renovación automática.
6. Reabrir tráfico solo tras confirmar la versión de todas las réplicas y verificar los flujos de profesional y estudiante. Vigilar errores HTTP, bloqueos SQL, duplicados y fallos de renovación. Las pruebas que creen reservas deben usar datos aislados, salvo permiso expreso para escribir en producción.

## 3. Recuperación

| Incidente | Acción |
|---|---|
| Fallo de interfaz | Revertir solo el frontend a una versión validada. Mantener el backend compatible con el esquema activo. |
| Fallo antes de migrar | Detener el despliegue y restaurar la versión estable de cada servicio con las 25 tablas intactas. |
| DDL incompleto | Mantener el mantenimiento. Comprobar cada objeto y el índice. Corregir hacia delante en una copia y solicitar autorización para completar o revertir. |
| Fallo tras migrar o tras iniciar el lote | Cerrar escrituras y detener las réplicas que renuevan agendas. Conservar registros y obtener una copia del estado actual. Volver únicamente a un backend probado que respete `listed`. No borrar horarios ni anular reservas. |
| Pérdida o corrupción de datos | Restaurar en una instancia separada y reconciliar transacciones posteriores al respaldo. Validar integridad, recuentos e historial antes de autorizar el cambio de destino. Nunca sobrescribir directamente la base activa. |

Mantener el servicio en mantenimiento si no se dispone de una versión compatible. Un reinicio puede reanudar la renovación automáticamente.
